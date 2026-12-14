// 404 - הדף (או הפריט) לא נמצא
import { Link } from "react-router-dom";

export default function NotFoundPage({ message = "הדף שחיפשת לא קיים" }) {
  return (
    <div className="error-page">
      <div className="error-code">404</div>
      <h2>לא נמצא</h2>
      <p>{message}</p>
      <Link className="btn" to="/">
        לדף הבית
      </Link>
    </div>
  );
}
