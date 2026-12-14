// פרטי משימה + הערות. הוספה/מחיקה של הערות ועריכת המשימה - רק עם הרשאה.
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { can } from "../auth/permissions";
import { getErrorMessage } from "../api/axiosClient";
import {
  createComment,
  deleteComment,
  getComments,
  getProjects,
  getTask,
  getUsers,
  updateTask,
} from "../api/services";
import { PRIORITY_LABELS, STATUS_LABELS, formatDate } from "../labels";
import TaskForm from "../components/TaskForm";
import NotFoundPage from "./NotFoundPage";

export default function TaskDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [newComment, setNewComment] = useState("");

  const load = useCallback(async () => {
    try {
      const [t, c, u, p] = await Promise.all([getTask(id), getComments(), getUsers(), getProjects()]);
      setTask(t);
      setComments(c.filter((x) => x.task_id === t.id));
      setUsers(u);
      setProjects(p);
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 422) setNotFound(true);
      else setError(getErrorMessage(err, "טעינת המשימה נכשלה"));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (notFound) return <NotFoundPage message="המשימה המבוקשת לא נמצאה" />;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!task) return <p>טוען...</p>;

  const userName = (uid) => users.find((u) => u.id === uid)?.name ?? (uid ? `#${uid}` : "-");
  const projectName = (pid) => projects.find((p) => p.id === pid)?.name ?? (pid ? `#${pid}` : "-");

  const handleSave = async (data) => {
    try {
      setTask(await updateTask(task.id, data));
      setEditing(false);
    } catch (err) {
      throw new Error(getErrorMessage(err, "השמירה נכשלה"));
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const c = await createComment({ content: newComment.trim(), task_id: task.id });
      setComments((cs) => [...cs, c]);
      setNewComment("");
    } catch (err) {
      setError(getErrorMessage(err, "הוספת ההערה נכשלה"));
    }
  };

  const handleDeleteComment = async (comment) => {
    if (!window.confirm("למחוק את ההערה?")) return;
    try {
      await deleteComment(comment.id);
      setComments((cs) => cs.filter((c) => c.id !== comment.id));
    } catch (err) {
      setError(getErrorMessage(err, "מחיקת ההערה נכשלה"));
    }
  };

  return (
    <section>
      <p>
        <Link to="/tasks">→ חזרה למשימות</Link>
      </p>

      {editing ? (
        <TaskForm
          initial={task}
          users={users}
          projects={projects}
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="card">
          <div className="page-header">
            <h2>{task.title}</h2>
            {can.editTask(user, task) && (
              <button className="btn" onClick={() => setEditing(true)}>
                עריכה
              </button>
            )}
          </div>
          <p>{task.description || <span className="muted">אין תיאור</span>}</p>
          <dl className="details">
            <dt>סטטוס</dt>
            <dd>{STATUS_LABELS[task.status] ?? task.status}</dd>
            <dt>עדיפות</dt>
            <dd>{PRIORITY_LABELS[task.priority] ?? task.priority}</dd>
            <dt>תאריך יעד</dt>
            <dd>{formatDate(task.due_date)}</dd>
            <dt>שעות מוערכות</dt>
            <dd>{task.estimated_hours ?? "-"}</dd>
            <dt>אחראי</dt>
            <dd>{userName(task.user_id)}</dd>
            <dt>פרויקט</dt>
            <dd>{projectName(task.project_id)}</dd>
            <dt>נוצרה</dt>
            <dd>{formatDate(task.created_at)}</dd>
          </dl>
        </div>
      )}

      <div className="card">
        <h3>הערות</h3>
        {comments.length === 0 && <p className="muted">אין הערות.</p>}
        <ul className="comments">
          {comments.map((c) => (
            <li key={c.id}>
              <div>
                <strong>{userName(c.user_id)}</strong> <span className="muted">· {formatDate(c.created_at)}</span>
                <p>{c.content}</p>
              </div>
              {can.deleteComment(user, c) && (
                <button className="btn btn-small btn-danger" onClick={() => handleDeleteComment(c)}>
                  מחיקה
                </button>
              )}
            </li>
          ))}
        </ul>

        {can.addComment(user, task) && (
          <form className="comment-form" onSubmit={handleAddComment}>
            <input
              placeholder="כתיבת הערה..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <button className="btn" type="submit">
              הוספה
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
