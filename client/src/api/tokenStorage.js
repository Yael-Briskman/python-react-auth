// ניהול הטוקנים ב-localStorage + פענוח ה-JWT בצד הקליינט.
// הערה: הקליינט רק *קורא* את ה-payload של הטוקן (לצורך תצוגה והרשאות UI).
// האימות האמיתי (חתימה) נעשה תמיד בשרת.

const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";
const TOKENS_CHANGED_EVENT = "tokens-changed";

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens({ access_token, refresh_token }) {
  localStorage.setItem(ACCESS_KEY, access_token);
  if (refresh_token) localStorage.setItem(REFRESH_KEY, refresh_token);
  window.dispatchEvent(new Event(TOKENS_CHANGED_EVENT));
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  window.dispatchEvent(new Event(TOKENS_CHANGED_EVENT));
}

/** הרשמה לשינויי טוקנים (בלשונית הנוכחית ובלשוניות אחרות) */
export function onTokensChanged(callback) {
  const storageHandler = (e) => {
    if (e.key === ACCESS_KEY || e.key === REFRESH_KEY || e.key === null) callback();
  };
  window.addEventListener(TOKENS_CHANGED_EVENT, callback);
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener(TOKENS_CHANGED_EVENT, callback);
    window.removeEventListener("storage", storageHandler);
  };
}

/** פענוח ה-payload של JWT (base64url) ללא אימות חתימה */
export function decodeJwt(token) {
  if (!token) return null;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** האם הטוקן פג תוקף (exp בשניות) */
export function isTokenExpired(token) {
  const payload = decodeJwt(token);
  if (!payload?.exp) return true;
  return payload.exp * 1000 <= Date.now();
}
