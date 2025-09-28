const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  content: {
    type: String,
    required: function() {
      // Content is required only for text messages
      return this.messageType === 'text';
    },
    trim: true,
    maxlength: 1000
  },
  username: {
    type: String,
    required: true,
    trim: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  podId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pod',
    required: true
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  // Image payload for image messages
  image: {
    url: { type: String, trim: true },
    thumbnailUrl: { type: String, trim: true },
    originalName: { type: String, trim: true },
    mimeType: { type: String, trim: true },
    size: { type: Number }, // bytes
    width: { type: Number },
    height: { type: Number },
    alt: { type: String, trim: true, maxlength: 200 },
    gridFSId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false
    },
    storageType: {
      type: String,
      enum: ['file', 'gridfs', 'url'],
      default: 'file'
    }
  },
  edited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date
  },
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  reactions: [{
    emoji: {
      type: String,
      required: true
    },
    users: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  }],
  attachments: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String,
    gridFSId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false
    },
    storageType: {
      type: String,
      enum: ['file', 'gridfs', 'url'],
      default: 'file'
    }
  }]
}, {
  timestamps: true
});

// Index for faster queries
messageSchema.index({ podId: 1, createdAt: -1 });
messageSchema.index({ username: 1 });
messageSchema.index({ userId: 1 });

// Validation to ensure correct payload based on messageType
messageSchema.pre('validate', function(next) {
  try {
    if (this.messageType === 'text') {
      if (!this.content || String(this.content).trim().length === 0) {
        return next(new Error('Content is required for text messages'));
      }
    }

    if (this.messageType === 'image') {
      if (!this.image || !this.image.url) {
        return next(new Error('Image url is required for image messages'));
      }
      // For image messages, content is optional
    }

    next();
  } catch (err) {
    next(err);
  }
});

// Virtual for formatted timestamp
messageSchema.virtual('formattedTime').get(function() {
  return this.createdAt.toLocaleTimeString();
});

module.exports = mongoose.model('Message', messageSchema);