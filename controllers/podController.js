const Pod = require('../models/Pod');
const User = require('../models/User');

// Get Socket.io instance (we'll pass this from server.js)
let io;

const setSocketIO = (socketInstance) => {
  io = socketInstance;
};

// Create a new pod
const createPod = async (req, res) => {
  try {
    const { name, description, isPrivate, maxMembers, tags, creatorUsername } = req.body;

    // Find creator
    const creator = await User.findOne({ username: creatorUsername });
    if (!creator) {
      return res.status(404).json({
        success: false,
        message: 'Creator not found'
      });
    }

    // Check if pod name already exists
    const existingPod = await Pod.findOne({ name });
    if (existingPod) {
      return res.status(400).json({
        success: false,
        message: 'Pod name already exists'
      });
    }

    const newPod = new Pod({
      name,
      description,
      creator: creator._id,
      isPrivate: isPrivate || false,
      maxMembers: maxMembers || 100,
      tags: tags || [],
      members: [{
        user: creator._id,
        role: 'admin'
      }]
    });

    await newPod.save();

    // Add pod to user's joinedPods
    creator.joinedPods.push(newPod._id);
    await creator.save();

    const populatedPod = await Pod.findById(newPod._id)
      .populate('creator', 'username displayName')
      .populate('members.user', 'username displayName');

    // Broadcast new pod creation to all connected clients (if it's public)
    if (io && !isPrivate) {
      io.emit('newPodCreated', {
        success: true,
        pod: populatedPod,
        message: `New pod "${name}" created by ${creator.username}`
      });
    }

    res.status(201).json({
      success: true,
      message: 'Pod created successfully',
      pod: populatedPod
    });

  } catch (error) {
    console.error('Create pod error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating pod'
    });
  }
};

// Get all public pods
const getAllPods = async (req, res) => {
  try {
    const pods = await Pod.find({ isPrivate: false })
      .populate('creator', 'username')
      .populate('members.user', 'username')
      .sort({ lastActivity: -1 })
      .limit(50);

    res.json({
      success: true,
      pods
    });

  } catch (error) {
    console.error('Get pods error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching pods'
    });
  }
};

// Get pod by ID
const getPodById = async (req, res) => {
  try {
    const { id } = req.params;

    const pod = await Pod.findById(id)
      .populate('creator', 'username')
      .populate('members.user', 'username');

    if (!pod) {
      return res.status(404).json({
        success: false,
        message: 'Pod not found'
      });
    }

    res.json({
      success: true,
      pod
    });

  } catch (error) {
    console.error('Get pod error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching pod'
    });
  }
};

// Join a pod
const joinPod = async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.body;

    console.log(`Join request for pod ${id} by user: ${username}`);

    if (!username) {
      console.log('Join failed: No username provided');
      return res.status(400).json({
        success: false,
        message: 'Username is required'
      });
    }

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      console.log(`Join failed: User not found: ${username}`);
      return res.status(404).json({
        success: false,
        message: 'User not found. Please login first.'
      });
    }

    const pod = await Pod.findById(id);
    if (!pod) {
      console.log(`Join failed: Pod not found: ${id}`);
      return res.status(404).json({
        success: false,
        message: 'Community not found'
      });
    }

    // Check if user is already a member
    const isMember = pod.members.some(member => 
      member.user.toString() === user._id.toString()
    );

    if (isMember) {
      console.log(`Join failed: User ${username} already member of pod ${pod.name}`);
      return res.status(400).json({
        success: false,
        message: `You are already a member of ${pod.name}`
      });
    }

    // Check if pod is full
    if (pod.members.length >= pod.maxMembers) {
      console.log(`Join failed: Pod ${pod.name} is full (${pod.members.length}/${pod.maxMembers})`);
      return res.status(400).json({
        success: false,
        message: `${pod.name} is full (${pod.maxMembers} members max)`
      });
    }

    // Add user to pod
    pod.members.push({
      user: user._id,
      role: 'member',
      joinedAt: new Date()
    });
    pod.lastActivity = new Date();
    await pod.save();

    // Add pod to user's joinedPods
    if (!user.joinedPods.includes(pod._id)) {
      user.joinedPods.push(pod._id);
      await user.save();
    }

    const updatedPod = await Pod.findById(id)
      .populate('creator', 'username displayName')
      .populate('members.user', 'username displayName');

    console.log(`✅ User ${username} successfully joined pod ${pod.name}`);

    res.json({
      success: true,
      message: `Successfully joined ${pod.name}`,
      pod: updatedPod
    });

  } catch (error) {
    console.error('❌ Join pod error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error joining community. Please try again.'
    });
  }
};

// Leave a pod
const leavePod = async (req, res) => {
  try {
    const { id } = req.params;
    const { username } = req.body;

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const pod = await Pod.findById(id);
    if (!pod) {
      return res.status(404).json({
        success: false,
        message: 'Pod not found'
      });
    }

    // Remove user from pod
    pod.members = pod.members.filter(member => 
      member.user.toString() !== user._id.toString()
    );
    await pod.save();

    // Remove pod from user's joinedPods
    user.joinedPods = user.joinedPods.filter(podId => 
      podId.toString() !== pod._id.toString()
    );
    await user.save();

    res.json({
      success: true,
      message: 'Successfully left pod'
    });

  } catch (error) {
    console.error('Leave pod error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error leaving pod'
    });
  }
};

// Update pod
const updatePod = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, maxMembers, tags } = req.body;

    const pod = await Pod.findByIdAndUpdate(
      id,
      { name, description, maxMembers, tags },
      { new: true }
    ).populate('creator', 'username').populate('members.user', 'username');

    if (!pod) {
      return res.status(404).json({
        success: false,
        message: 'Pod not found'
      });
    }

    res.json({
      success: true,
      message: 'Pod updated successfully',
      pod
    });

  } catch (error) {
    console.error('Update pod error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating pod'
    });
  }
};

// Delete pod
const deletePod = async (req, res) => {
  try {
    const { id } = req.params;

    const pod = await Pod.findByIdAndDelete(id);
    if (!pod) {
      return res.status(404).json({
        success: false,
        message: 'Pod not found'
      });
    }

    // Remove pod from all users' joinedPods
    await User.updateMany(
      { joinedPods: id },
      { $pull: { joinedPods: id } }
    );

    res.json({
      success: true,
      message: 'Pod deleted successfully'
    });

  } catch (error) {
    console.error('Delete pod error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting pod'
    });
  }
};

module.exports = {
  setSocketIO,
  createPod,
  getAllPods,
  getPodById,
  joinPod,
  leavePod,
  updatePod,
  deletePod
};