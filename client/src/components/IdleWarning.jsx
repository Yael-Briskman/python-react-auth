// חלון אזהרה שמופיע דקה לפני יציאה אוטומטית עקב חוסר פעילות
import { useAuth } from "../auth/AuthContext";

export default function IdleWarning() {
  const { idle, logout } = useAuth();
  if (idle.secondsLeft == null) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3>עדיין כאן?</h3>
        <p>
          בשל חוסר פעילות תנותק/י מהמערכת בעוד <strong>{idle.secondsLeft}</strong> שניות.
        </p>
        <div className="actions">
          <button className="btn" onClick={idle.stayLoggedIn}>
            הישאר/י מחובר/ת
          </button>
          <button className="btn btn-outline" onClick={() => logout()}>
            יציאה
          </button>
        </div>
      </div>
    </div>
  );
}
