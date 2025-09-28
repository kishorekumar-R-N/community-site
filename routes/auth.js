const express = require('express');
const router = express.Router();
const { register, login, logout, checkUsername, checkEmail } = require('../controllers/authController');

// Auth routes
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);

// Validation routes
router.get('/check-username/:username', checkUsername);
router.get('/check-email/:email', checkEmail);

module.exports = router;