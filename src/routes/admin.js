const express = require('express');
const { seedTasks, setMetrics, getState } = require('../controllers/adminController');

const router = express.Router();

router.post('/seed', seedTasks);
router.post('/setMetrics', setMetrics);
router.get('/state', getState);

module.exports = router;