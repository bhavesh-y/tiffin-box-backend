// All dates are "YYYY-MM-DD" strings in IST to avoid timezone off-by-one bugs.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const today = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);

const isDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const addDays = (dateStr, n) => {
  if (!isDate(dateStr)) return dateStr;
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + (Number(n) || 0));
  return d.toISOString().slice(0, 10);
};

const isMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || "");
const currentMonth = () => today().slice(0, 7);

module.exports = { today, addDays, isDate, isMonth, currentMonth };
