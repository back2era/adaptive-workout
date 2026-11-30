import type { Weekday } from "./types";

export function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function localWeekday(date = new Date()): Weekday {
  return (date.getDay() || 7) as Weekday;
}

export function daysUntil(day: Weekday, from: Weekday) {
  return (day - from + 7) % 7;
}
