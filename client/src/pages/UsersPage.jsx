// רשימת משתמשים - נגישה למנהל ולמזכיר/ה בלבד (מוגן ב-ProtectedRoute).
// כפתור מחיקה מוצג רק למנהל.
import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { can, ROLE_LABELS } from "../auth/permissions";
import { getErrorMessage } from "../api/axiosClient";
import { deleteUser, getUsers } from "../api/services";
import { formatDate } from "../labels";

export default function UsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getUsers()
      .then((us) => setUsers(us.sort((a, b) => a.id - b.id)))
      .catch((err) => setError(getErrorMessage(err, "טעינת המשתמשים נכשלה")))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (target) => {
    if (!window.confirm(`למחוק את המשתמש "${target.name}"?`)) return;
    setError("");
    try {
      await deleteUser(target.id);
      setUsers((us) => us.filter((u) => u.id !== target.id));
    } catch (err) {
      setError(getErrorMessage(err, "המחיקה נכשלה (ייתכן שיש למשתמש משימות או הערות)"));
    }
  };

  if (loading) return <p>טוען...</p>;

  return (
    <section>
      <div className="page-header">
        <h2>משתמשים</h2>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <table className="table">
        <thead>
          <tr>
            <th>#</th>
            <th>שם</th>
            <th>אימייל</th>
            <th>תפקיד</th>
            <th>פעיל</th>
            <th>נוצר</th>
            {can.deleteUser(user, {}) && <th>פעולות</th>}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>
                <span className={`badge role-${u.role}`}>{ROLE_LABELS[u.role] || u.role}</span>
              </td>
              <td>{u.is_active ? "✔" : "✖"}</td>
              <td>{formatDate(u.created_at)}</td>
              {can.deleteUser(user, {}) && (
                <td>
                  {can.deleteUser(user, u) && (
                    <button className="btn btn-small btn-danger" onClick={() => handleDelete(u)}>
                      מחיקה
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
