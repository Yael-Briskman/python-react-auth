// תרגום ערכי ה-enum מהשרת לתצוגה בעברית
export const STATUS_LABELS = {
  todo: "לביצוע",
  in_progress: "בתהליך",
  done: "הושלם",
};

export const PRIORITY_LABELS = {
  low: "נמוכה",
  medium: "בינונית",
  high: "גבוהה",
};

export function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("he-IL");
}
