// רשימת פרויקטים. יצירת פרויקט - למנהל בלבד.
import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { can } from "../auth/permissions";
import { getErrorMessage } from "../api/axiosClient";
import { createProject, getProjects } from "../api/services";
import { formatDate } from "../labels";

export default function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });

  useEffect(() => {
    getProjects()
      .then(setProjects)
      .catch((err) => setError(getErrorMessage(err, "טעינת הפרויקטים נכשלה")))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const p = await createProject({
        name: form.name.trim(),
        description: form.description.trim() || null,
      });
      setProjects((ps) => [...ps, p]);
      setForm({ name: "", description: "" });
      setShowForm(false);
    } catch (err) {
      setError(getErrorMessage(err, "יצירת הפרויקט נכשלה"));
    }
  };

  if (loading) return <p>טוען...</p>;

  return (
    <section>
      <div className="page-header">
        <h2>פרויקטים</h2>
        {can.createProject(user) && !showForm && (
          <button className="btn" onClick={() => setShowForm(true)}>
            + פרויקט חדש
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {showForm && (
        <form className="card form" onSubmit={handleCreate}>
          <h3>פרויקט חדש</h3>
          <label>
            שם *
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label>
            תיאור
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div className="actions">
            <button className="btn" type="submit">שמירה</button>
            <button className="btn btn-outline" type="button" onClick={() => setShowForm(false)}>
              ביטול
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <p className="muted">אין פרויקטים להצגה.</p>
      ) : (
        <div className="grid">
          {projects.map((p) => (
            <div className="card" key={p.id}>
              <h3>{p.name}</h3>
              <p>{p.description || <span className="muted">אין תיאור</span>}</p>
              <small className="muted">נוצר: {formatDate(p.created_at)}</small>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
