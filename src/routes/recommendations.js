const express = require('express');
const { getTaskRecommendations } = require('../controllers/recommendationsController');

const router = express.Router();

router.get('/', getTaskRecommendations);

module.exports = router;