const state = require('../data/state');
const { getRecommendations } = require('../services/taskService');

/**
 * Get task recommendations
 */
function getTaskRecommendations(req, res) {
  try {
    const { time } = req.query;
    
    const recommendations = getRecommendations(state, time);
    
    res.json({ recommendations });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  getTaskRecommendations
};