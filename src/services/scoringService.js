const { getTimeWindow } = require('../utils/timeUtils');

// Constants (as specified in requirements)
const W_URGENCY = 0.5;
const W_IMPACT = 0.3;
const W_EFFORT = 0.15;
const W_TOD = 0.15;
const W_PENALTY = 0.2;

/**
 * Calculate urgency contribution based on task category
 */
function urgencyContribution(task, metrics) {
  const category = task.category;
  
  switch (category) {
    case 'hydration':
      if (metrics.water_ml >= 2000) return 0;
      return Math.max(0, Math.min(1, (2000 - metrics.water_ml) / 2000));
      
    case 'movement':
      if (metrics.steps >= 8000) return 0;
      return Math.max(0, Math.min(1, (8000 - metrics.steps) / 8000));
      
    case 'sleep':
      if (metrics.sleep_hours >= 7) return 0;
      return Math.max(0, Math.min(1, (7 - metrics.sleep_hours) / 7));
      
    case 'screen':
      if (metrics.screen_time_min >= 120) return 1;
      return Math.max(0, Math.min(1, metrics.screen_time_min / 120));
      
    case 'mood':
      if (metrics.mood_1to5 <= 2) return 1;
      return 0.3;
      
    default:
      return 0;
  }
}

/**
 * Calculate inverse effort factor
 */
function inverseEffort(effort_min) {
  const minsSafe = Math.max(1, effort_min);
  return 1 / Math.log2(minsSafe + 2);
}

/**
 * Calculate time of day factor
 */
function timeOfDayFactor(task, nowWindow, relaxTimeGating = false) {
  if (!task.time_gate) return 1;
  if (relaxTimeGating) return 1;
  if (task.time_gate === nowWindow) return 1;
  return 0.2;
}

/**
 * Score a single task
 */
function scoreTask(task, metrics, nowWindow, relaxTimeGating = false) {
  const urgency = urgencyContribution(task, metrics);
  const impactNormalized = task.impact_weight / 5; // Max impact is 5
  const effort = inverseEffort(task.effort_min);
  const timeFactor = timeOfDayFactor(task, nowWindow, relaxTimeGating);
  const penalty = task.ignores || 0;
  
  const score = 
    W_URGENCY * urgency +
    W_IMPACT * impactNormalized +
    W_EFFORT * effort +
    W_TOD * timeFactor -
    W_PENALTY * penalty;
  
  const scoreRounded = Number(score.toFixed(4));
  
  // Build rationale string - show individual contributions
  const urgencyContrib = W_URGENCY * urgency;
  const impactContrib = W_IMPACT * impactNormalized;
  const effortContrib = W_EFFORT * effort;
  const timeContrib = W_TOD * timeFactor;
  const penaltyContrib = W_PENALTY * penalty;
  
  const rationale = `${task.category}: ${getMetricValue(task.category, metrics)}/${getMetricGoal(task.category)} -> urgency ${urgency.toFixed(4)}; impact ${task.impact_weight} -> ${impactNormalized.toFixed(4)}; inverseEffort(${task.effort_min}) -> ${effort.toFixed(4)}; timeFactor ${timeFactor} -> ${timeContrib.toFixed(4)}; ignores ${penalty} -> penalty ${penaltyContrib.toFixed(4)}; score = ${scoreRounded}`;
  
  return {
    ...task,
    score: scoreRounded,
    rationale
  };
}

/**
 * Helper to get current metric value for rationale
 */
function getMetricValue(category, metrics) {
  switch (category) {
    case 'hydration': return metrics.water_ml;
    case 'movement': return metrics.steps;
    case 'sleep': return metrics.sleep_hours;
    case 'screen': return metrics.screen_time_min;
    case 'mood': return metrics.mood_1to5;
    default: return 0;
  }
}

/**
 * Helper to get metric goal for rationale
 */
function getMetricGoal(category) {
  switch (category) {
    case 'hydration': return 2000;
    case 'movement': return 8000;
    case 'sleep': return 7;
    case 'screen': return 120;
    case 'mood': return 3;
    default: return 1;
  }
}

/**
 * Sort tasks deterministically
 */
function sortTasks(tasks) {
  return tasks.sort((a, b) => {
    // 1. Score descending
    if (b.score !== a.score) return b.score - a.score;
    // 2. Impact weight descending
    if (b.impact_weight !== a.impact_weight) return b.impact_weight - a.impact_weight;
    // 3. Effort ascending
    if (a.effort_min !== b.effort_min) return a.effort_min - b.effort_min;
    // 4. ID ascending
    return a.id.localeCompare(b.id);
  });
}

module.exports = {
  urgencyContribution,
  inverseEffort,
  timeOfDayFactor,
  scoreTask,
  sortTasks
};