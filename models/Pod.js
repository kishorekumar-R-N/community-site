const mongoose = require('mongoose');

const podSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 50
  },
  description: {
    type: String,
    maxlength: 200,
    default: ''
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['admin', 'moderator', 'member'],
      default: 'member'
    }
  }],
  isPrivate: {
    type: Boolean,
    default: false
  },
  maxMembers: {
    type: Number,
    default: 100,
    min: 2,
    max: 1000
  },
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
podSchema.index({ name: 1 });
podSchema.index({ creator: 1 });
podSchema.index({ 'members.user': 1 });
podSchema.index({ isPrivate: 1 });

// Virtual for member count
podSchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Update lastActivity when accessed
podSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

module.exports = mongoose.model('Pod', podSchema);