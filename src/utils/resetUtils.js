/**
 * Reset daily counters if it's a new day
 */
function resetIfNewDay(state) {
  const today = new Date().toDateString();
  
  if (today !== state.lastResetDate) {
    // Reset all tasks
    state.tasks.forEach(task => {
      task.ignores = 0;
      task.completedToday = false;
    });
    
    state.lastResetDate = today;
  }
}

module.exports = {
  resetIfNewDay
};