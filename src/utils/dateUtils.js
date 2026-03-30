function normalizeDate(value) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function daysBetween(checkin, checkout) {
  const diff = normalizeDate(checkout) - normalizeDate(checkin);
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

module.exports = {
  normalizeDate,
  daysBetween
};
