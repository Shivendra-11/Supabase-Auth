// routes/authRoutes.js

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// POST /api/auth/signup - Route for new user registration
router.post('/signup', authController.signup);

// POST /api/auth/login - Route for user sign-in
router.post('/login', authController.login);

module.exports = router;