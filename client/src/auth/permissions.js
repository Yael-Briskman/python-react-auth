// הרשאות בצד הקליינט - משקפות בדיוק את הכללים שבשרת (main.py).
// המטרה: לא להציג למשתמש כפתורים לפעולות שאין לו הרשאה לבצע.
// חשוב: זו שכבת UI בלבד. השרת עדיין אוכף את ההרשאות בכל בקשה.
//
// admin     - גישה מלאה
// secretary - קריאה בלבד לכל הנתונים
// user      - קריאה וכתיבה לנתונים של עצמו בלבד

export const ROLES = {
  ADMIN: "admin",
  SECRETARY: "secretary",
  USER: "user",
};

export const ROLE_LABELS = {
  admin: "מנהל",
  secretary: "מזכיר/ה",
  user: "משתמש",
};

const isAdmin = (u) => u?.role === ROLES.ADMIN;
const isRegularUser = (u) => u?.role === ROLES.USER;
const isOwner = (u, item) => item?.user_id != null && item.user_id === u?.id;

export const can = {
  // משתמשים
  viewAllUsers: (u) => isAdmin(u) || u?.role === ROLES.SECRETARY,
  deleteUser: (u, target) => isAdmin(u) && target?.id !== u.id,

  // פרויקטים
  createProject: (u) => isAdmin(u),

  // משימות
  createTask: (u) => isAdmin(u) || isRegularUser(u),
  editTask: (u, task) => isAdmin(u) || (isRegularUser(u) && isOwner(u, task)),
  deleteTask: (u, task) => isAdmin(u) || (isRegularUser(u) && isOwner(u, task)),
  assignTaskToOthers: (u) => isAdmin(u),

  // הערות
  addComment: (u, task) => isAdmin(u) || (isRegularUser(u) && isOwner(u, task)),
  deleteComment: (u, comment) => isAdmin(u) || (isRegularUser(u) && isOwner(u, comment)),
};
