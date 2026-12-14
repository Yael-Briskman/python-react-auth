// טופס יצירה / עריכה של משימה.
// שדה "משתמש אחראי" מוצג רק למנהל - משתמש רגיל יכול ליצור משימות רק לעצמו.
import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { can } from "../auth/permissions";
import { STATUS_LABELS, PRIORITY_LABELS } from "../labels";

const EMPTY = {
  title: "",
  description: "",
  status: "todo",
  priority: "low",
  due_date: "",
  estimated_hours: 1,
  user_id: "",
  project_id: "",
};

export default function TaskForm({ initial, users, projects, onSubmit, onCancel }) {
  const { user } = useAuth();
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...(initial || {}),
    description: initial?.description ?? "",
    user_id: initial?.user_id ?? "",
    project_id: initial?.project_id ?? "",
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const data = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      status: form.status,
      priority: form.priority,
      due_date: form.due_date,
      estimated_hours: Number(form.estimated_hours),
      project_id: form.project_id === "" ? null : Number(form.project_id),
    };
    // רק מנהל שולח user_id; עבור משתמש רגיל השרת משייך אוטומטית לפי הטוקן
    if (can.assignTaskToOthers(user)) {
      data.user_id = form.user_id === "" ? null : Number(form.user_id);
    }
    setSaving(true);
    try {
      await onSubmit(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h3>{initial ? "עריכת משימה" : "משימה חדשה"}</h3>
      {error && <div className="alert alert-error">{error}</div>}

      <label>
        כותרת *
        <input value={form.title} onChange={update("title")} required />
      </label>
      <label>
        תיאור
        <textarea value={form.description} onChange={update("description")} rows={3} />
      </label>

      <div className="form-row">
        <label>
          סטטוס
          <select value={form.status} onChange={update("status")}>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          עדיפות
          <select value={form.priority} onChange={update("priority")}>
            {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-row">
        <label>
          תאריך יעד *
          <input type="date" value={form.due_date} onChange={update("due_date")} required />
        </label>
        <label>
          שעות מוערכות *
          <input
            type="number"
            min="0"
            value={form.estimated_hours}
            onChange={update("estimated_hours")}
            required
          />
        </label>
      </div>

      <div className="form-row">
        <label>
          פרויקט
          <select value={form.project_id} onChange={update("project_id")}>
            <option value="">ללא פרויקט</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        {can.assignTaskToOthers(user) && (
          <label>
            משתמש אחראי
            <select value={form.user_id} onChange={update("user_id")}>
              <option value="">לא משויך</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="actions">
        <button className="btn" type="submit" disabled={saving}>
          {saving ? "שומר..." : "שמירה"}
        </button>
        <button className="btn btn-outline" type="button" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </form>
  );
}
