const TIMEZONE = "Asia/Kolkata";

const istDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function isValidDateKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function toDateKey(value) {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return isValidDateKey(trimmed) ? trimmed : null;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    return istDateFormatter.format(parsed);
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return istDateFormatter.format(value);
  }

  return null;
}

function todayIST() {
  return istDateFormatter.format(new Date());
}

function toUtcMidnight(value) {
  const key = toDateKey(value);
  if (!key) return null;
  return new Date(`${key}T00:00:00.000Z`);
}

function addDays(dateKey, days) {
  const key = toDateKey(dateKey);
  if (!key) return null;
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + Number(days || 0)));
  return dt.toISOString().slice(0, 10);
}

function weekdayOf(dateKey) {
  const key = toDateKey(dateKey);
  if (!key) return null;
  return new Date(`${key}T00:00:00.000Z`).getUTCDay();
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
}

function monthDateKeys(year, month) {
  const y = Number(year);
  const m = Number(month);
  const count = daysInMonth(y, m);
  const mm = String(m).padStart(2, "0");
  const result = [];
  for (let day = 1; day <= count; day++) {
    result.push(`${y}-${mm}-${String(day).padStart(2, "0")}`);
  }
  return result;
}

function diffDays(fromKey, toKey) {
  const a = toUtcMidnight(fromKey);
  const b = toUtcMidnight(toKey);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function currentAcademicYear(dateKey = todayIST()) {
  const key = toDateKey(dateKey) || todayIST();
  const [y, m] = key.split("-").map(Number);
  const startYear = m >= 6 ? y : y - 1;
  return `${startYear}-${startYear + 1}`;
}

function parseAcademicYearRange(academicYear) {
  const match = String(academicYear || "").trim().match(/^(\d{4})\s*[-–]\s*(\d{2,4})$/);
  if (match) {
    const startYear = Number(match[1]);
    let endYear = Number(match[2]);
    if (match[2].length === 2) {
      endYear = Math.floor(startYear / 100) * 100 + endYear;
    }
    if (endYear >= startYear) {
      return {
        startKey: `${startYear}-06-01`,
        endKey: `${endYear}-05-31`,
      };
    }
  }
  const nowKey = todayIST();
  const [y] = nowKey.split("-").map(Number);
  return {
    startKey: `${y}-01-01`,
    endKey: `${y + 1}-12-31`,
  };
}

module.exports = {
  TIMEZONE,
  isValidDateKey,
  toDateKey,
  todayIST,
  toUtcMidnight,
  addDays,
  weekdayOf,
  daysInMonth,
  monthDateKeys,
  diffDays,
  currentAcademicYear,
  parseAcademicYearRange,
};
