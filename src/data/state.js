module.exports = {
  tasks: [], // seeded tasks
  metrics: {
    water_ml: 900,
    steps: 4000,
    sleep_hours: 6,
    screen_time_min: 150,
    mood_1to5: 2
  },
  recentlyDismissed: new Set(),
  lastResetDate: new Date().toDateString()
};