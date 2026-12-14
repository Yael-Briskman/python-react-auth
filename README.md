# Task Manager – FastAPI + React

מערכת לניהול משימות, פרויקטים, משתמשים והערות.
הריפוזיטורי מחולק לשתי תיקיות:

| תיקייה | תוכן |
|--------|------|
| [`server/`](server/) | צד שרת – FastAPI, SQLAlchemy, PostgreSQL, Alembic, JWT |
| [`client/`](client/) | צד לקוח – React (Vite), React Router, Axios |

---

## הרצה מהירה

### 1. שרת
```bash
cd server
python -m venv .venv
.venv\Scripts\activate            # ב-Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # ולמלא DATABASE_URL ו-SECRET_KEY
alembic upgrade head
python -m uvicorn main:app --reload
```
השרת רץ בכתובת http://127.0.0.1:8000 (תיעוד: http://127.0.0.1:8000/docs).

### 2. קליינט
```bash
cd client
npm install
copy .env.example .env            # ברירת המחדל מתאימה לשרת מקומי
npm run dev
```
הקליינט רץ בכתובת http://localhost:5173.

---

## איך הקליינט והשרת מתחברים

```
 React (localhost:5173)                         FastAPI (127.0.0.1:8000)
 ──────────────────────                         ────────────────────────
 LoginPage ── POST /login (form) ────────────►  בדיקת סיסמה
           ◄── { access_token, refresh_token } ─ יצירת 2 טוקנים
 localStorage שומר את שני הטוקנים

 כל בקשה ── Authorization: Bearer <access> ──►  get_current_user מאמת את הטוקן
           ◄── 200 / 403 / 404 ───────────────

 access פג ── השרת מחזיר 401
 interceptor ── POST /refresh {refresh_token} ►  מאמת refresh, קורא role מה-DB
           ◄── זוג טוקנים חדש ─────────────────
 interceptor שולח שוב את הבקשה המקורית (שקוף למשתמש)

 refresh פג / לא תקין ── 401 ── מחיקת טוקנים ── דף 401 ── דף כניסה
```

### שינויים שנעשו בשרת לצורך החיבור
1. **CORS** (`main.py`) – הדפדפן חוסם בקשות מ-`localhost:5173` ל-`127.0.0.1:8000` אם השרת לא מאשר את המקור. הכתובות המורשות מוגדרות ב-`CLIENT_ORIGINS`.
2. **Refresh Token** (`security.py`) – `/login` מחזיר עכשיו גם `refresh_token` (תוקף 7 ימים), ונוסף נתיב `POST /refresh` שמחזיר זוג טוקנים חדש (rotation).
   לכל טוקן יש שדה `type` (`access`/`refresh`) כדי שאי אפשר יהיה להשתמש ב-refresh כטוקן גישה.
3. **role בתוך הטוקן** – ה-access token מכיל `sub`, `name`, `role`, כדי שהקליינט יידע אילו כפתורים להציג בלי בקשה נוספת.
4. **`GET /me`** – מחזיר את המשתמש המחובר.

---

## דרישות התרגיל ואיפה הן ממומשות

| דרישה | מימוש |
|-------|-------|
| מסך כניסה | [`LoginPage.jsx`](client/src/pages/LoginPage.jsx) – שולח `username`+`password` כ-form-urlencoded (כפי ש-`OAuth2PasswordRequestForm` מצפה) |
| כפתור יציאה | [`Layout.jsx`](client/src/components/Layout.jsx) – בסרגל העליון, מוחק טוקנים ומעביר לכניסה |
| שליחת JWT | [`axiosClient.js`](client/src/api/axiosClient.js) – request interceptor מוסיף `Authorization: Bearer` לכל בקשה |
| הרשאות בקליינט לפי הטוקן | [`permissions.js`](client/src/auth/permissions.js) – פונקציות `can.*`; התפקיד נקרא מה-payload של הטוקן ב-[`AuthContext.jsx`](client/src/auth/AuthContext.jsx). לדוגמה: למזכיר/ה אין כפתורי עריכה/מחיקה/יצירה, למשתמש רגיל יש עריכה רק במשימות שלו, ודף "משתמשים" מוגן ב-[`ProtectedRoute`](client/src/components/ProtectedRoute.jsx) |
| יציאה אוטומטית (15 דק') | [`useIdleLogout.js`](client/src/auth/useIdleLogout.js) – אחרי 15 דקות בלי עכבר/מקלדת/גלילה. דקה לפני מוצגת אזהרה. הזמן משותף לכל הלשוניות (localStorage). ניתן לשנות ב-`VITE_IDLE_TIMEOUT_MINUTES` |
| Refresh Token | response interceptor ב-[`axiosClient.js`](client/src/api/axiosClient.js) – ב-401 מבצע `/refresh` פעם אחת (גם אם כמה בקשות נכשלו יחד) ושולח שוב את הבקשה |
| דף 404 | [`NotFoundPage.jsx`](client/src/pages/NotFoundPage.jsx) – כל נתיב לא קיים, וגם משימה שלא נמצאה |
| דף 401 | [`UnauthorizedPage.jsx`](client/src/pages/UnauthorizedPage.jsx) – כשהחיבור פג ואי אפשר לחדש; מעבר אוטומטי לכניסה אחרי 5 שניות |
| דף 403 | [`ForbiddenPage.jsx`](client/src/pages/ForbiddenPage.jsx) – כשהשרת מחזיר 403 או כשנכנסים לנתיב שהתפקיד לא מורשה אליו |

### טבלת הרשאות (זהה לשרת)

| פעולה | admin | secretary | user |
|-------|:-----:|:---------:|:----:|
| צפייה בכל המשימות/פרויקטים/הערות | ✔ | ✔ | רק שלו |
| דף משתמשים | ✔ | ✔ | ✖ |
| מחיקת משתמש | ✔ | ✖ | ✖ |
| יצירת פרויקט | ✔ | ✖ | ✖ |
| יצירה / עריכה / מחיקה של משימה | ✔ (כולן) | ✖ | רק שלו |
| שיוך משימה למשתמש אחר | ✔ | ✖ | ✖ |
| הוספת הערה | ✔ | ✖ | למשימה שלו |

> **חשוב:** ההרשאות בקליינט הן לנוחות המשתמש בלבד (הסתרת כפתורים).
> האבטחה האמיתית היא בשרת – גם אם מישהו ישנה את הקוד בדפדפן, השרת יחזיר 403.

---

## מבנה הקליינט

```
client/src/
├── api/
│   ├── axiosClient.js     # מופע axios + interceptors (JWT, refresh, 401/403)
│   ├── tokenStorage.js    # שמירת טוקנים ב-localStorage + פענוח JWT
│   └── services.js        # פונקציה לכל endpoint בשרת
├── auth/
│   ├── AuthContext.jsx    # מצב התחברות גלובלי (user, login, logout)
│   ├── permissions.js     # כללי הרשאות לפי role
│   └── useIdleLogout.js   # יציאה אוטומטית אחרי חוסר פעילות
├── components/
│   ├── Layout.jsx         # סרגל עליון + כפתור יציאה
│   ├── ProtectedRoute.jsx # שומר נתיבים (התחברות + תפקיד)
│   ├── IdleWarning.jsx    # חלון אזהרה לפני ניתוק
│   └── TaskForm.jsx       # טופס יצירה/עריכה של משימה
├── pages/                 # Login, Register, Tasks, TaskDetails, Projects, Users, 401, 403, 404
├── labels.js              # תרגום סטטוס/עדיפות לעברית
├── App.jsx                # הגדרת נתיבים
└── main.jsx               # נקודת כניסה
```
