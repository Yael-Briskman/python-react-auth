// 401 - לא מאומת (טוקן חסר / פג תוקף ולא ניתן לחדש אותו).
// מוביל אוטומטית לדף הכניסה אחרי כמה שניות.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const REDIRECT_SECONDS = 5;

export default function UnauthorizedPage() {
  const navigate = useNavigate();
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    if (seconds <= 0) {
      navigate("/login", { replace: true });
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, navigate]);

  return (
    <div className="error-page">
      <div className="error-code">401</div>
      <h2>נדרשת התחברות</h2>
      <p>פג תוקף החיבור שלך או שאינך מחובר/ת.</p>
      <p className="muted">מעבר לדף הכניסה בעוד {seconds} שניות...</p>
      <Link className="btn" to="/login" replace>
        לכניסה עכשיו
      </Link>
    </div>
  );
}
