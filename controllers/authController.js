const User = require('../models/User');

// Validation helper functions
const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

const validateUsername = (username) => {
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    return usernameRegex.test(username);
};

// Register a new user
const register = async (req, res) => {
    try {
        const { username, email, displayName } = req.body;

        // Validation
        const errors = {};

        if (!username || username.trim().length === 0) {
            errors.username = 'Username is required';
        } else if (!validateUsername(username.trim())) {
            errors.username = 'Username must be 3-20 characters long and contain only letters, numbers, and underscores';
        }

        if (!email || email.trim().length === 0) {
            errors.email = 'Email is required';
        } else if (!validateEmail(email.trim())) {
            errors.email = 'Please enter a valid email address';
        }

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({
            $or: [
                { email: email.trim().toLowerCase() },
                { username: username.trim().toLowerCase() }
            ]
        });

        if (existingUser) {
            if (existingUser.email === email.trim().toLowerCase()) {
                return res.status(400).json({
                    success: false,
                    message: 'Registration failed',
                    errors: { email: 'An account with this email already exists' }
                });
            } else {
                return res.status(400).json({
                    success: false,
                    message: 'Registration failed',
                    errors: { username: 'This username is already taken' }
                });
            }
        }

        // Create new user
        const newUser = new User({
            username: username.trim().toLowerCase(),
            email: email.trim().toLowerCase(),
            displayName: displayName?.trim() || username.trim(),
            isOnline: true,
            createdAt: new Date(),
            lastSeen: new Date()
        });

        await newUser.save();

        // Return user data (excluding sensitive info)
        res.status(201).json({
            success: true,
            message: 'Account created successfully! Welcome to Chat Pods!',
            user: {
                id: newUser._id,
                username: newUser.username,
                email: newUser.email,
                displayName: newUser.displayName,
                createdAt: newUser.createdAt
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during registration. Please try again.'
        });
    }
};

// Login user
const login = async (req, res) => {
    try {
        const { username, email } = req.body;

        // Validation
        if ((!username || username.trim().length === 0) && (!email || email.trim().length === 0)) {
            return res.status(400).json({
                success: false,
                message: 'Username or email is required',
                errors: {
                    username: 'Please enter your username',
                    email: 'Or enter your email address'
                }
            });
        }

        // Find user by username or email
        let query = {};
        if (email && email.trim().length > 0) {
            if (!validateEmail(email.trim())) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid email format',
                    errors: { email: 'Please enter a valid email address' }
                });
            }
            query.email = email.trim().toLowerCase();
        } else {
            query.username = username.trim().toLowerCase();
        }

        const user = await User.findOne(query);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Account not found',
                errors: {
                    general: 'No account found with these credentials. Please check your details or create a new account.'
                }
            });
        }

        // Update user status
        user.isOnline = true;
        user.lastSeen = new Date();
        await user.save();

        // Return user data
        res.json({
            success: true,
            message: `Welcome back, ${user.displayName}!`,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                displayName: user.displayName,
                joinedPods: user.joinedPods,
                lastSeen: user.lastSeen
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during login. Please try again.'
        });
    }
};

// Logout user
const logout = async (req, res) => {
    try {
        const { userId } = req.body;

        if (userId) {
            const user = await User.findById(userId);
            if (user) {
                user.isOnline = false;
                user.lastSeen = new Date();
                await user.save();
            }
        }

        res.json({
            success: true,
            message: 'Logged out successfully'
        });

    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during logout'
        });
    }
};

// Check if username is available
const checkUsername = async (req, res) => {
    try {
        const { username } = req.params;

        if (!username || !validateUsername(username)) {
            return res.json({
                available: false,
                message: 'Username must be 3-20 characters long and contain only letters, numbers, and underscores'
            });
        }

        const existingUser = await User.findOne({ 
            username: username.toLowerCase() 
        });

        res.json({
            available: !existingUser,
            message: existingUser ? 'Username is already taken' : 'Username is available'
        });

    } catch (error) {
        console.error('Username check error:', error);
        res.status(500).json({
            available: false,
            message: 'Error checking username availability'
        });
    }
};

// Check if email is available
const checkEmail = async (req, res) => {
    try {
        const { email } = req.params;

        if (!email || !validateEmail(email)) {
            return res.json({
                available: false,
                message: 'Please enter a valid email address'
            });
        }

        const existingUser = await User.findOne({ 
            email: email.toLowerCase() 
        });

        res.json({
            available: !existingUser,
            message: existingUser ? 'An account with this email already exists' : 'Email is available'
        });

    } catch (error) {
        console.error('Email check error:', error);
        res.status(500).json({
            available: false,
            message: 'Error checking email availability'
        });
    }
};

module.exports = {
    register,
    login,
    logout,
    checkUsername,
    checkEmail
};