// הגדרת הנתיבים (Routes) של האפליקציה
import { useEffect } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ROLES } from "./auth/permissions";
import { setNavigator } from "./api/axiosClient";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import TasksPage from "./pages/TasksPage";
import TaskDetailsPage from "./pages/TaskDetailsPage";
import ProjectsPage from "./pages/ProjectsPage";
import UsersPage from "./pages/UsersPage";
import NotFoundPage from "./pages/NotFoundPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import ForbiddenPage from "./pages/ForbiddenPage";

// מחבר את ה-interceptor של axios לניווט של React Router (מעבר ל-401/403 בלי רענון דף)
function NavigatorBridge() {
  const navigate = useNavigate();
  useEffect(() => setNavigator((path) => navigate(path, { replace: true })), [navigate]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <NavigatorBridge />
      <Routes>
        {/* דפים פתוחים */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/401" element={<UnauthorizedPage />} />
        <Route path="/403" element={<ForbiddenPage />} />

        {/* דפים שדורשים התחברות */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/tasks" replace />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/tasks/:id" element={<TaskDetailsPage />} />
            <Route path="/projects" element={<ProjectsPage />} />

            {/* דף משתמשים - רק למנהל ולמזכיר/ה */}
            <Route element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.SECRETARY]} />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
          </Route>
        </Route>

        {/* כל נתיב אחר - 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
