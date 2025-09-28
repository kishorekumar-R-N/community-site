const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20,
    lowercase: true,
    match: [/^[a-zA-Z0-9_]{3,20}$/, 'Username must contain only letters, numbers, and underscores']
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address']
  },
  displayName: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 30
  },
  avatar: {
    type: String,
    default: ''
  },
  isOnline: {
    type: Boolean,
    default: false
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  joinedPods: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pod'
  }]
}, {
  timestamps: true
});

// Indexes are automatically created for unique fields

module.exports = mongoose.model('User', userSchema);