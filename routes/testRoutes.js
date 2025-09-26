// routes/testRoutes.js

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const testController = require('../controllers/testController');

// All requests to this route must pass through the 'protect' middleware first
router.get('/protected', protect, testController.accessProtectedData);

module.exports = router;