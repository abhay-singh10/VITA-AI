const state = require('../data/state');
const seedTasksData = require('../data/seedTasks.json');
const { resetIfNewDay } = require('../utils/resetUtils');

/**
 * Seed the database with initial tasks
 */
function seedTasks(req, res) {
  try {
    // Deep clone seed tasks and reset fields
    state.tasks = seedTasksData.map(task => ({
      ...task,
      ignores: 0,
      completedToday: false
    }));
    
    res.json({ ok: true, count: state.tasks.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

/**
 * Set metrics for testing
 */
function setMetrics(req, res) {
  try {
    const { metrics } = req.body;
    
    if (!metrics) {
      return res.status(400).json({ error: 'Metrics object required' });
    }
    
    state.metrics = { ...state.metrics, ...metrics };
    
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

/**
 * Get current state (dev convenience)
 */
function getState(req, res) {
  try {
    resetIfNewDay(state);
    
    // Convert Set to Array for JSON serialization
    const stateForJson = {
      ...state,
      recentlyDismissed: Array.from(state.recentlyDismissed)
    };
    
    res.json(stateForJson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  seedTasks,
  setMetrics,
  getState
};