const express = require('express');
const router = express.Router();
const podController = require('../controllers/podController');

// @route   POST /api/pods
// @desc    Create a new pod
router.post('/', podController.createPod);

// @route   GET /api/pods
// @desc    Get all public pods
router.get('/', podController.getAllPods);

// @route   GET /api/pods/:id
// @desc    Get pod by ID
router.get('/:id', podController.getPodById);

// @route   POST /api/pods/:id/join
// @desc    Join a pod
router.post('/:id/join', podController.joinPod);

// @route   POST /api/pods/:id/leave
// @desc    Leave a pod
router.post('/:id/leave', podController.leavePod);

// @route   PUT /api/pods/:id
// @desc    Update pod
router.put('/:id', podController.updatePod);

// @route   DELETE /api/pods/:id
// @desc    Delete pod
router.delete('/:id', podController.deletePod);

module.exports = router;