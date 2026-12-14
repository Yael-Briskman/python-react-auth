// מופע axios מרכזי שכל הבקשות לשרת עוברות דרכו.
// 1. מצרף לכל בקשה את ה-JWT בכותרת Authorization: Bearer <token>
// 2. כשהשרת מחזיר 401 - מנסה פעם אחת לחדש את הטוקן בעזרת ה-refresh token
//    ושולח שוב את הבקשה המקורית. אם החידוש נכשל - יציאה ומעבר לדף 401.
// 3. כשהשרת מחזיר 403 - מעבר לדף 403 (אלא אם הבקשה ביקשה לטפל בשגיאה בעצמה).

import axios from "axios";
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from "./tokenStorage";

export const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const api = axios.create({ baseURL: API_URL });

// ניווט מחוץ לקומפוננטות React - נקבע ב-App בעזרת useNavigate
let navigateFn = (path) => window.location.assign(path);
export function setNavigator(fn) {
  navigateFn = fn;
}

// ---------- Request: צירוף JWT ----------
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---------- Refresh ----------
// אם כמה בקשות נכשלות ב-401 בו-זמנית, שולחים בקשת refresh אחת בלבד וכולן ממתינות לה.
let refreshPromise = null;

export function refreshAccessToken() {
  if (!refreshPromise) {
    const refresh_token = getRefreshToken();
    refreshPromise = (
      refresh_token
        ? axios.post(`${API_URL}/refresh`, { refresh_token }) // axios "נקי" - בלי interceptors
        : Promise.reject(new Error("no refresh token"))
    )
      .then((res) => {
        setTokens(res.data);
        return res.data.access_token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// ---------- Response: טיפול ב-401 / 403 ----------
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry) {
      original._retry = true;
      try {
        const newToken = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original); // שליחה חוזרת של הבקשה המקורית עם הטוקן החדש
      } catch {
        clearTokens();
        navigateFn("/401");
        return Promise.reject(error);
      }
    }

    if (status === 401) {
      clearTokens();
      navigateFn("/401");
    } else if (status === 403 && !original?.skipForbiddenRedirect) {
      navigateFn("/403");
    }
    return Promise.reject(error);
  }
);

/** חילוץ הודעת שגיאה קריאה מתשובת FastAPI */
export function getErrorMessage(error, fallback = "אירעה שגיאה") {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(", ");
  if (!error?.response) return "לא ניתן להתחבר לשרת";
  return fallback;
}

export default api;
