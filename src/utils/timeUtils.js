/**
 * Get time window based on hour
 * morning: 05:00 — 11:59
 * day: 12:00 — 17:59
 * evening: 18:00 — 23:59
 * For 00:00—04:59 treat as evening
 */
function getTimeWindow(date) {
  const hour = date.getHours();
  
  if (hour >= 5 && hour < 12) {
    return 'morning';
  } else if (hour >= 12 && hour < 18) {
    return 'day';
  } else {
    return 'evening';
  }
}

/**
 * Parse time string or return current time
 */
function parseTime(timeString) {
  if (!timeString) {
    return new Date();
  }
  return new Date(timeString);
}

module.exports = {
  getTimeWindow,
  parseTime
};