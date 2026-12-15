const IST_TZ = "Asia/Kolkata";

const istFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayIST(): string {
  return istFormatter.format(new Date());
}

export function currentYearMonthIST(): { year: number; month: number } {
  const [y, m] = todayIST().split("-").map(Number);
  return { year: y, month: m };
}

export function currentAcademicYearIST(): string {
  const [y, m] = todayIST().split("-").map(Number);
  const startYear = m >= 6 ? y : y - 1;
  return `${startYear}-${startYear + 1}`;
}

export function formatISTDate(
  dateKey: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }
): string {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey || "";
  return new Date(`${dateKey}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    timeZone: IST_TZ,
    ...options,
  });
}

export function formatShortISTDate(dateKey: string): string {
  return formatISTDate(dateKey, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function greetingIST(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: IST_TZ,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export const WEEKDAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAY_NAMES_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
