// שומר נתיב: מאפשר גישה רק למשתמש מחובר, ואופציונלית רק לתפקידים מסוימים.
// לא מחובר  -> דף כניסה (וחזרה לדף המבוקש אחרי ההתחברות)
// אין הרשאה -> דף 403
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function ProtectedRoute({ roles }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }
  return <Outlet />;
}
