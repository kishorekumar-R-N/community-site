const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');

// @route   GET /api/messages/:podId
// @desc    Get messages for a pod (chronological order, paginated)
router.get('/:podId', messageController.getMessages);

// @route   GET /api/messages/:podId/latest
// @desc    Get the latest messages for a pod (for initial load)
router.get('/:podId/latest', messageController.getLatestMessages);

// @route   POST /api/messages
// @desc    Send a message
router.post('/', messageController.sendMessage);

// @route   PUT /api/messages/:id
// @desc    Edit a message
router.put('/:id', messageController.editMessage);

// @route   DELETE /api/messages/:id
// @desc    Delete a message
router.delete('/:id', messageController.deleteMessage);

// @route   POST /api/messages/:id/react
// @desc    Add reaction to message
router.post('/:id/react', messageController.addReaction);

module.exports = router;