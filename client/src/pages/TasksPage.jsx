// רשימת משימות. כפתורי "משימה חדשה" / "עריכה" / "מחיקה" מוצגים רק למי שיש לו הרשאה.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { can } from "../auth/permissions";
import { getErrorMessage } from "../api/axiosClient";
import { createTask, deleteTask, getProjects, getTasks, getUsers, updateTask } from "../api/services";
import { PRIORITY_LABELS, STATUS_LABELS, formatDate } from "../labels";
import TaskForm from "../components/TaskForm";

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null = סגור, "new" = חדש, אובייקט = עריכה

  const load = useCallback(async () => {
    setError("");
    try {
      const [t, u, p] = await Promise.all([getTasks(), getUsers(), getProjects()]);
      setTasks(t.sort((a, b) => a.id - b.id));
      setUsers(u);
      setProjects(p);
    } catch (err) {
      setError(getErrorMessage(err, "טעינת המשימות נכשלה"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const userName = (id) => users.find((u) => u.id === id)?.name ?? (id ? `#${id}` : "-");
  const projectName = (id) => projects.find((p) => p.id === id)?.name ?? (id ? `#${id}` : "-");

  const handleSave = async (data) => {
    try {
      if (editing === "new") await createTask(data);
      else await updateTask(editing.id, data);
      setEditing(null);
      await load();
    } catch (err) {
      throw new Error(getErrorMessage(err, "השמירה נכשלה"));
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`למחוק את המשימה "${task.title}"?`)) return;
    try {
      await deleteTask(task.id);
      setTasks((ts) => ts.filter((t) => t.id !== task.id));
    } catch (err) {
      setError(getErrorMessage(err, "המחיקה נכשלה"));
    }
  };

  if (loading) return <p>טוען...</p>;

  return (
    <section>
      <div className="page-header">
        <h2>משימות</h2>
        {can.createTask(user) && !editing && (
          <button className="btn" onClick={() => setEditing("new")}>
            + משימה חדשה
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {editing && (
        <TaskForm
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? null : editing}
          users={users}
          projects={projects}
          onSubmit={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}

      {tasks.length === 0 ? (
        <p className="muted">אין משימות להצגה.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>כותרת</th>
              <th>סטטוס</th>
              <th>עדיפות</th>
              <th>תאריך יעד</th>
              <th>שעות</th>
              <th>אחראי</th>
              <th>פרויקט</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id}>
                <td>{task.id}</td>
                <td>
                  <Link to={`/tasks/${task.id}`}>{task.title}</Link>
                </td>
                <td>
                  <span className={`badge status-${task.status}`}>{STATUS_LABELS[task.status] ?? task.status}</span>
                </td>
                <td>
                  <span className={`badge priority-${task.priority}`}>
                    {PRIORITY_LABELS[task.priority] ?? task.priority}
                  </span>
                </td>
                <td>{formatDate(task.due_date)}</td>
                <td>{task.estimated_hours ?? "-"}</td>
                <td>{userName(task.user_id)}</td>
                <td>{projectName(task.project_id)}</td>
                <td className="row-actions">
                  {/* כפתורי עריכה/מחיקה מוצגים רק למשתמש מורשה */}
                  {can.editTask(user, task) && (
                    <button className="btn btn-small" onClick={() => setEditing(task)}>
                      עריכה
                    </button>
                  )}
                  {can.deleteTask(user, task) && (
                    <button className="btn btn-small btn-danger" onClick={() => handleDelete(task)}>
                      מחיקה
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
