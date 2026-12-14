// מבנה הדפים הפנימיים: סרגל עליון (ניווט, פרטי משתמש, כפתור יציאה) + תוכן הדף
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { can, ROLE_LABELS } from "../auth/permissions";
import IdleWarning from "./IdleWarning";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="navbar">
        <div className="navbar-brand">📋 ניהול משימות</div>
        <nav className="navbar-links">
          <NavLink to="/tasks">משימות</NavLink>
          <NavLink to="/projects">פרויקטים</NavLink>
          {can.viewAllUsers(user) && <NavLink to="/users">משתמשים</NavLink>}
        </nav>
        <div className="navbar-user">
          <span>
            שלום, <strong>{user.name}</strong>
          </span>
          <span className={`badge role-${user.role}`}>{ROLE_LABELS[user.role] || user.role}</span>
          <button className="btn btn-outline" onClick={() => logout()}>
            יציאה
          </button>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
      <IdleWarning />
    </>
  );
}
