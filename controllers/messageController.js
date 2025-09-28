const Message = require('../models/Message');

// Get messages for a pod
const getMessages = async (req, res) => {
  try {
    const { podId } = req.params;
    const limit = parseInt(req.query.limit) || 100; // Default to 100 messages for initial load
    const before = req.query.before; // For pagination - get messages before this timestamp
    
    // Build query
    let query = { podId };
    
    // If 'before' timestamp is provided, get messages before that time (for pagination)
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    // Get messages in chronological order (oldest first)
    const messages = await Message.find(query)
      .populate('userId', 'username avatar')
      .populate('replyTo', 'content username')
      .sort({ createdAt: 1 }) // Chronological order (1 = ascending, oldest first)
      .limit(limit);

    const totalMessages = await Message.countDocuments({ podId });
    const hasMore = messages.length === limit;

    res.json({
      success: true,
      messages,
      pagination: {
        totalMessages,
        hasMore,
        oldest: messages.length > 0 ? messages[0].createdAt : null,
        newest: messages.length > 0 ? messages[messages.length - 1].createdAt : null,
        count: messages.length
      }
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching messages'
    });
  }
};

// Get latest messages for initial chat load
const getLatestMessages = async (req, res) => {
  try {
    const { podId } = req.params;
    const limit = parseInt(req.query.limit) || 50; // Limit for initial load
    
    // Get the most recent messages, then reverse to show chronologically
    const messages = await Message.find({ podId })
      .populate('userId', 'username avatar')
      .populate('replyTo', 'content username')
      .sort({ createdAt: -1 }) // Get newest first
      .limit(limit);
    
    // Reverse to show in chronological order (oldest first)
    messages.reverse();

    const totalMessages = await Message.countDocuments({ podId });
    const hasMore = totalMessages > limit;

    res.json({
      success: true,
      messages,
      pagination: {
        totalMessages,
        hasMore,
        isInitialLoad: true,
        count: messages.length
      }
    });

  } catch (error) {
    console.error('Get latest messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching latest messages'
    });
  }
};

// Send a message
const sendMessage = async (req, res) => {
  try {
    const { content, username, podId, replyTo, messageType = 'text', image } = req.body;

    // Basic required fields
    if (!username || !podId) {
      return res.status(400).json({
        success: false,
        message: 'username and podId are required'
      });
    }

    const payload = {
      username,
      podId,
      replyTo: replyTo || undefined,
      messageType
    };

    if (messageType === 'text') {
      if (!content || String(content).trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'content is required for text messages'
        });
      }
      payload.content = content;
    } else if (messageType === 'image') {
      if (!image || !image.url) {
        return res.status(400).json({
          success: false,
          message: 'image.url is required for image messages'
        });
      }
      payload.image = {
        url: image.url,
        thumbnailUrl: image.thumbnailUrl,
        originalName: image.originalName,
        mimeType: image.mimeType,
        size: image.size,
        width: image.width,
        height: image.height,
        alt: image.alt,
        gridFSId: image.gridFSId,
        storageType: image.storageType
      };
      // Optional caption for image messages
      if (content && String(content).trim().length > 0) {
        payload.content = content;
      }
    } else {
      // For other message types (file, system), only set content if provided
      if (content) payload.content = content;
    }

    const newMessage = new Message(payload);
    await newMessage.save();

    const populatedMessage = await Message.findById(newMessage._id)
      .populate('userId', 'username avatar')
      .populate('replyTo', 'content username');

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: populatedMessage
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error sending message'
    });
  }
};

// Edit a message
const editMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, username } = req.body;

    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user owns the message
    if (message.username !== username) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this message'
      });
    }

    message.content = content;
    message.edited = true;
    message.editedAt = new Date();
    await message.save();

    const populatedMessage = await Message.findById(id)
      .populate('userId', 'username avatar')
      .populate('replyTo', 'content username');

    res.json({
      success: true,
      message: 'Message updated successfully',
      data: populatedMessage
    });

  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error editing message'
    });
  }
};

// Delete a message
const deleteMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.body;

    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user owns the message
    if (message.username !== username) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this message'
      });
    }

    await Message.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting message'
    });
  }
};

// Add reaction to message
const addReaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { emoji, username } = req.body;

    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Find if reaction already exists
    const existingReaction = message.reactions.find(r => r.emoji === emoji);

    if (existingReaction) {
      // Toggle user's reaction
      const userIndex = existingReaction.users.indexOf(username);
      if (userIndex > -1) {
        existingReaction.users.splice(userIndex, 1);
        if (existingReaction.users.length === 0) {
          message.reactions = message.reactions.filter(r => r.emoji !== emoji);
        }
      } else {
        existingReaction.users.push(username);
      }
    } else {
      // Add new reaction
      message.reactions.push({
        emoji,
        users: [username]
      });
    }

    await message.save();

    res.json({
      success: true,
      message: 'Reaction updated successfully',
      reactions: message.reactions
    });

  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating reaction'
    });
  }
};

module.exports = {
  getMessages,
  getLatestMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  addReaction
};