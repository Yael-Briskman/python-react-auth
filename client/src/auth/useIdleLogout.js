// Hook ליציאה אוטומטית לאחר זמן ללא פעילות (עכבר / מקלדת / גלילה / מגע).
// זמן הפעילות האחרון נשמר ב-localStorage כדי שכמה לשוניות פתוחות יחלקו אותו:
// פעילות בלשונית אחת מאריכה את החיבור גם בשאר הלשוניות.
// דקה לפני הניתוק מוצגת אזהרה עם אפשרות "להישאר מחובר".

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const LAST_ACTIVITY_KEY = "last_activity";
const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel"];

export function markActivity() {
  localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

function getLastActivity() {
  return Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || Date.now();
}

export default function useIdleLogout({ enabled, timeoutMs, warningMs, onIdle }) {
  const [secondsLeft, setSecondsLeft] = useState(null); // null = אין אזהרה
  // שמירת onIdle ב-ref כדי שה-effect לא יתחיל מחדש בכל רינדור
  const onIdleRef = useRef(onIdle);
  useEffect(() => {
    onIdleRef.current = onIdle;
  }, [onIdle]);

  useEffect(() => {
    if (!enabled) {
      setSecondsLeft(null);
      return;
    }
    if (!localStorage.getItem(LAST_ACTIVITY_KEY)) markActivity();

    // עדכון זמן פעילות - לכל היותר פעם בשנייה כדי לא להעמיס
    let lastWrite = 0;
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastWrite > 1000) {
        lastWrite = now;
        markActivity();
      }
    };
    ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, handleActivity, { passive: true }));

    // בדיקה כל שנייה כמה זמן עבר מאז הפעילות האחרונה
    const interval = setInterval(() => {
      const remaining = timeoutMs - (Date.now() - getLastActivity());
      if (remaining <= 0) {
        clearInterval(interval);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        setSecondsLeft(null);
        onIdleRef.current();
      } else if (remaining <= warningMs) {
        setSecondsLeft(Math.ceil(remaining / 1000));
      } else {
        setSecondsLeft(null);
      }
    }, 1000);

    return () => {
      ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, handleActivity));
      clearInterval(interval);
    };
  }, [enabled, timeoutMs, warningMs]);

  const stayLoggedIn = useCallback(() => {
    markActivity();
    setSecondsLeft(null);
  }, []);

  return useMemo(() => ({ secondsLeft, stayLoggedIn }), [secondsLeft, stayLoggedIn]);
}
