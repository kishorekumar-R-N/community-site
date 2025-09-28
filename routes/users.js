const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// @route   POST /api/users/register
// @desc    Register a new user
router.post('/register', userController.registerUser);

// @route   POST /api/users/login  
// @desc    Login user
router.post('/login', userController.loginUser);

// @route   GET /api/users/profile/:username
// @desc    Get user profile
router.get('/profile/:username', userController.getUserProfile);

// @route   PUT /api/users/profile
// @desc    Update user profile
router.put('/profile', userController.updateUserProfile);

// @route   GET /api/users/online
// @desc    Get online users
router.get('/online', userController.getOnlineUsers);

module.exports = router;