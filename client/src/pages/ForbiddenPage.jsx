// 403 - המשתמש מחובר אבל אין לו הרשאה לפעולה / לדף
import { Link, useNavigate } from "react-router-dom";

export default function ForbiddenPage() {
  const navigate = useNavigate();
  return (
    <div className="error-page">
      <div className="error-code">403</div>
      <h2>אין הרשאה</h2>
      <p>אין לך הרשאה לצפות בדף זה או לבצע את הפעולה המבוקשת.</p>
      <div className="actions center">
        <button className="btn btn-outline" onClick={() => navigate(-1)}>
          חזרה
        </button>
        <Link className="btn" to="/">
          לדף הבית
        </Link>
      </div>
    </div>
  );
}
