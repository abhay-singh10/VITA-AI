const { resetIfNewDay } = require('../utils/resetUtils');
const { parseTime, getTimeWindow } = require('../utils/timeUtils');
const { scoreTask, sortTasks } = require('./scoringService');
const { applySubstitutions } = require('./substitutionService');

/**
 * Get recommendations with full logic
 */
function getRecommendations(state, timeString) {
  // 1. Reset if new day
  resetIfNewDay(state);
  
  // 2. Parse time
  const now = parseTime(timeString);
  const nowWindow = getTimeWindow(now);
  
  // 3. Build candidate set - tasks not completed today
  let candidates = state.tasks.filter(task => !task.completedToday);
  
  // 4. Apply substitutions
  candidates = applySubstitutions(candidates, state);
  
  // 5. Exclude recently dismissed
  candidates = candidates.filter(task => !state.recentlyDismissed.has(task.id));
  
  // 6. Score each candidate
  let scoredTasks = candidates.map(task => 
    scoreTask(task, state.metrics, nowWindow, false)
  );
  
  // 7. Sort by score
  scoredTasks = sortTasks(scoredTasks);
  
  // 8. Check if we need to relax time gating
  let recommendations = scoredTasks.slice(0, 4);
  
  if (recommendations.length < 4) {
    // Re-score with relaxed time gating
    scoredTasks = candidates.map(task => 
      scoreTask(task, state.metrics, nowWindow, true)
    );
    scoredTasks = sortTasks(scoredTasks);
    recommendations = scoredTasks.slice(0, 4);
  }
  
  // 9. Clear recently dismissed for next cycle
  state.recentlyDismissed.clear();
  
  return recommendations;
}

/**
 * Dismiss a task
 */
function dismissTask(state, taskId) {
  resetIfNewDay(state);
  
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) {
    throw new Error(`Task ${taskId} not found`);
  }
  
  task.ignores = (task.ignores || 0) + 1;
  state.recentlyDismissed.add(taskId);
  
  return { taskId, ignores: task.ignores };
}

/**
 * Complete a task
 */
function completeTask(state, taskId) {
  resetIfNewDay(state);
  
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) {
    throw new Error(`Task ${taskId} not found`);
  }
  
  task.completedToday = true;
  
  return { taskId };
}

module.exports = {
  getRecommendations,
  dismissTask,
  completeTask
};