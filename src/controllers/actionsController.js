const state = require('../data/state');
const { dismissTask, completeTask } = require('../services/taskService');

/**
 * Dismiss a task
 */
function dismiss(req, res) {
  try {
    const { taskId } = req.body;
    
    if (!taskId) {
      return res.status(400).json({ error: 'taskId is required' });
    }
    
    const result = dismissTask(state, taskId);
    
    res.json({ ok: true, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

/**
 * Complete a task
 */
function complete(req, res) {
  try {
    const { taskId } = req.body;
    
    if (!taskId) {
      return res.status(400).json({ error: 'taskId is required' });
    }
    
    const result = completeTask(state, taskId);
    
    res.json({ ok: true, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  dismiss,
  complete
};