const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chatapp');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

// Connect to database
connectDB();

// Import models
const User = require('./models/User');
const Pod = require('./models/Pod');
const Message = require('./models/Message');

// Import controllers
const podController = require('./controllers/podController');

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/pods', require('./routes/pods'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/images', require('./routes/images'));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Socket.io connection handling
const connectedUsers = new Map();
const podUsers = new Map(); // Track users in each pod

// Pass Socket.io instance to controllers
podController.setSocketIO(io);

io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Handle joining a pod (Step 2 specification)
  socket.on('joinPod', (podId) => {
    console.log(`Client ${socket.id} joining pod: ${podId}`);
    
    // Leave previous pod if any
    const userData = connectedUsers.get(socket.id);
    if (userData && userData.currentPod && userData.currentPod !== podId) {
      socket.leave(userData.currentPod);
      // Remove from previous pod's user list
      const prevPodUsers = podUsers.get(userData.currentPod) || new Set();
      prevPodUsers.delete(userData.username);
      if (prevPodUsers.size === 0) {
        podUsers.delete(userData.currentPod);
      } else {
        podUsers.set(userData.currentPod, prevPodUsers);
      }
      // Notify others in previous pod
      socket.to(userData.currentPod).emit('userLeft', {
        username: userData.username,
        message: `${userData.username} left the chat`,
        timestamp: new Date()
      });
      socket.to(userData.currentPod).emit('updateOnlineUsers', Array.from(prevPodUsers));
    }
    
    socket.join(podId); // Subscribe client to specific Socket.io room
    
    // Update user's current pod
    if (userData) {
      userData.currentPod = podId;
      connectedUsers.set(socket.id, userData);
      
      // Add to pod's user list
      const currentPodUsers = podUsers.get(podId) || new Set();
      currentPodUsers.add(userData.username);
      podUsers.set(podId, currentPodUsers);
      
      // Notify others in the pod
      socket.to(podId).emit('userJoined', {
        username: userData.username,
        message: `${userData.username} joined the chat`,
        timestamp: new Date()
      });
      
      // Broadcast updated online users list to all users in the pod
      io.to(podId).emit('updateOnlineUsers', Array.from(currentPodUsers));
    }
  });

  // Handle user joining with username (existing functionality)
  socket.on('join', async (userData) => {
    try {
      const { username, podId } = userData;
      
      // Store user info
      connectedUsers.set(socket.id, { username, podId, currentPod: podId });
      
      // Join the pod room
      socket.join(podId);
      
      // Notify others in the pod
      socket.to(podId).emit('userJoined', {
        username,
        message: `${username} joined the chat`,
        timestamp: new Date()
      });

      console.log(`${username} joined pod ${podId}`);
    } catch (error) {
      console.error('Join error:', error);
    }
  });

  // Handle sending messages (Step 2 specification)
  socket.on('sendMessage', async (data) => {
    try {
      const { content, podId, userId, username, messageType, image } = data;
      
      console.log(`Message sent in pod ${podId} by ${username}, type: ${messageType || 'text'}`);

      // Create message object based on type
      const messageData = {
        content: content || '',
        username: username || 'Anonymous',
        userId: userId || undefined,
        podId,
        messageType: messageType || 'text',
        timestamp: new Date()
      };

      // Add image data if it's an image message
      if (messageType === 'image' && image) {
        messageData.image = image;
      }

      // 1. Save to MongoDB
      const message = new Message(messageData);
      
      const savedMessage = await message.save();
      console.log(`${messageType || 'text'} message saved to MongoDB with ID: ${savedMessage._id}`);

      // 2. Populate user data for the response
      const populatedMessage = await Message.findById(savedMessage._id)
        .populate('userId', 'username displayName');

      // 3. Broadcast to room (Real-Time Chat)
      const broadcastData = {
        _id: savedMessage._id,
        content: savedMessage.content,
        messageType: savedMessage.messageType,
        image: savedMessage.image,
        user: populatedMessage.userId ? {
          _id: populatedMessage.userId._id,
          username: populatedMessage.userId.username,
          displayName: populatedMessage.userId.displayName
        } : {
          _id: userId,
          username: username,
          displayName: username
        },
        username: savedMessage.username,
        podId: savedMessage.podId,
        timestamp: savedMessage.createdAt || savedMessage.timestamp,
        createdAt: savedMessage.createdAt || savedMessage.timestamp
      };

      io.to(podId).emit('newMessage', broadcastData);

      // 4. Send confirmation back to sender
      socket.emit('messageConfirmed', {
        messageId: savedMessage._id,
        timestamp: savedMessage.createdAt || savedMessage.timestamp
      });

      console.log(`Message broadcasted to pod ${podId} and stored in MongoDB`);
      
    } catch (error) {
      console.error('Send message error:', error);
      socket.emit('messageError', { 
        error: 'Failed to send message. Please try again.',
        details: error.message 
      });
    }
  });

  // Handle typing indicators
  socket.on('typing', (data) => {
    socket.to(data.podId).emit('userTyping', {
      username: data.username,
      isTyping: data.isTyping
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const user = connectedUsers.get(socket.id);
    if (user) {
      // Remove from pod users list
      if (user.currentPod) {
        const podUsersList = podUsers.get(user.currentPod) || new Set();
        podUsersList.delete(user.username);
        if (podUsersList.size === 0) {
          podUsers.delete(user.currentPod);
        } else {
          podUsers.set(user.currentPod, podUsersList);
        }
        
        // Notify others in the pod
        socket.to(user.currentPod).emit('userLeft', {
          username: user.username,
          message: `${user.username} left the chat`,
          timestamp: new Date()
        });
        
        // Update online users list for the pod
        socket.to(user.currentPod).emit('updateOnlineUsers', Array.from(podUsersList));
      }
      
      connectedUsers.delete(socket.id);
      console.log(`${user.username} disconnected`);
    }
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});