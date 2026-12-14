// הרשמה: יוצר משתמש חדש (תמיד בתפקיד user) ומעביר לדף הכניסה
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerRequest } from "../api/services";
import { getErrorMessage } from "../api/axiosClient";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await registerRequest({ ...form, name: form.name.trim(), email: form.email.trim() });
      navigate("/login", { state: { message: "ההרשמה הצליחה! אפשר להתחבר" } });
    } catch (err) {
      setError(getErrorMessage(err, "ההרשמה נכשלה"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card form auth-card" onSubmit={handleSubmit}>
        <h2>הרשמה</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <label>
          שם משתמש
          <input value={form.name} onChange={update("name")} required />
        </label>
        <label>
          אימייל
          <input type="email" value={form.email} onChange={update("email")} required />
        </label>
        <label>
          סיסמה
          <input type="password" value={form.password} onChange={update("password")} required minLength={4} />
        </label>
        <button className="btn btn-block" type="submit" disabled={loading}>
          {loading ? "נרשם..." : "הרשמה"}
        </button>
        <p className="muted center">
          כבר רשום/ה? <Link to="/login">לכניסה</Link>
        </p>
      </form>
    </div>
  );
}
