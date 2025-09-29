const express = require('express');
const { dismiss, complete } = require('../controllers/actionsController');

const router = express.Router();

router.post('/dismiss', dismiss);
router.post('/complete', complete);

module.exports = router;