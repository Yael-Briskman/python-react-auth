// Context גלובלי למצב ההתחברות.
// המשתמש (id, name, role) נגזר מה-payload של ה-access token,
// ולכן כל שינוי טוקן (login / refresh / logout) מעדכן אוטומטית את ההרשאות ב-UI.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginRequest } from "../api/services";
import { refreshAccessToken } from "../api/axiosClient";
import {
  clearTokens,
  decodeJwt,
  getAccessToken,
  getRefreshToken,
  isTokenExpired,
  onTokensChanged,
  setTokens,
} from "../api/tokenStorage";
import useIdleLogout, { markActivity } from "./useIdleLogout";

const AuthContext = createContext(null);

const IDLE_MINUTES = Number(import.meta.env.VITE_IDLE_TIMEOUT_MINUTES) || 15;

function readUserFromStorage() {
  const refresh = getRefreshToken();
  // אם אין refresh token בתוקף - המשתמש לא מחובר (גם אם יש access token ישן)
  if (!refresh || isTokenExpired(refresh)) return null;
  const payload = decodeJwt(getAccessToken());
  if (!payload) return null;
  return { id: Number(payload.sub), name: payload.name, role: payload.role };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUserFromStorage);
  const navigate = useNavigate();

  // סנכרון עם שינויי טוקנים (כולל refresh שנעשה ב-interceptor וכולל לשוניות אחרות)
  useEffect(() => onTokensChanged(() => setUser(readUserFromStorage())), []);

  // בטעינת האפליקציה: אם ה-access פג אבל ה-refresh בתוקף - מחדשים מראש
  useEffect(() => {
    const refresh = getRefreshToken();
    if (refresh && isTokenExpired(refresh)) clearTokens();
    else if (refresh && isTokenExpired(getAccessToken())) {
      refreshAccessToken().catch(() => clearTokens());
    }
  }, []);

  const login = useCallback(async (username, password) => {
    const tokens = await loginRequest(username, password);
    markActivity();
    setTokens(tokens);
  }, []);

  const logout = useCallback(
    (message) => {
      clearTokens();
      navigate("/login", { replace: true, state: message ? { message } : undefined });
    },
    [navigate]
  );

  // יציאה אוטומטית אחרי X דקות ללא פעילות
  const idle = useIdleLogout({
    enabled: !!user,
    timeoutMs: IDLE_MINUTES * 60 * 1000,
    warningMs: 60 * 1000,
    onIdle: () => logout(`נותקת אוטומטית לאחר ${IDLE_MINUTES} דקות ללא פעילות`),
  });

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, logout, idle }),
    [user, login, logout, idle]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
