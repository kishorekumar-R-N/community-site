const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { GridFSBucket } = require('mongodb');
const mongoose = require('mongoose');
const Message = require('../models/Message');

const router = express.Router();

// Setup multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/images');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'img-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Check if file is an image
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// GridFS setup for storing images directly in MongoDB
let gfsBucket;
mongoose.connection.once('open', () => {
  gfsBucket = new GridFSBucket(mongoose.connection.db, {
    bucketName: 'images'
  });
});

// Route to upload image (file system approach)
router.post('/upload-image-file', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const { podId, username, userId } = req.body;

    // Create message with image attachment
    const message = new Message({
      content: `[Image: ${req.file.originalname}]`,
      username: username,
      userId: userId,
      podId: podId,
      messageType: 'image',
      attachments: [{
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        url: `/uploads/images/${req.file.filename}`
      }]
    });

    const savedMessage = await message.save();

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      messageId: savedMessage._id,
      imageUrl: `/uploads/images/${req.file.filename}`,
      fileInfo: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype
      }
    });

  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading image'
    });
  }
});

// Route to upload image directly to MongoDB (GridFS)
router.post('/upload-image-db', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const { podId, username, userId } = req.body;

    // Validate required fields
    if (!podId || !username) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: podId and username'
      });
    }

    // Create upload stream to GridFS
    const uploadStream = gfsBucket.openUploadStream(req.file.originalname, {
      metadata: {
        originalName: req.file.originalname,
        uploadedBy: username,
        userId: userId || null,
        podId: podId,
        uploadDate: new Date(),
        mimeType: req.file.mimetype,
        size: req.file.size
      }
    });

    // Read file and write to GridFS
    const fileStream = fs.createReadStream(req.file.path);
    fileStream.pipe(uploadStream);

    uploadStream.on('finish', async () => {
      // Delete temporary file
      fs.unlinkSync(req.file.path);

      // Create message with GridFS reference
      const message = new Message({
        content: `📸 Image: ${req.file.originalname}`,
        username: username,
        userId: userId || undefined, // Use undefined instead of null for optional ObjectId
        podId: podId,
        messageType: 'image',
        image: {
          url: `/api/images/gridfs/${uploadStream.id}`,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          gridFSId: uploadStream.id,
          storageType: 'gridfs'
        }
      });

      const savedMessage = await message.save();

      res.json({
        success: true,
        message: 'Image uploaded to MongoDB successfully',
        messageId: savedMessage._id,
        imageUrl: `/api/images/gridfs/${uploadStream.id}`,
        gridFSId: uploadStream.id,
        fileInfo: {
          filename: uploadStream.filename,
          originalName: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype
        }
      });
    });

    uploadStream.on('error', (error) => {
      console.error('GridFS upload error:', error);
      // Delete temporary file on error
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({
        success: false,
        message: 'Error uploading image to database'
      });
    });

  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading image'
    });
  }
});

// Route to serve images from GridFS
router.get('/gridfs/:id', (req, res) => {
  try {
    const fileId = new mongoose.Types.ObjectId(req.params.id);
    
    // Create download stream from GridFS
    const downloadStream = gfsBucket.openDownloadStream(fileId);
    
    downloadStream.on('file', (file) => {
      // Set appropriate headers
      res.set({
        'Content-Type': file.metadata?.mimetype || 'image/jpeg',
        'Content-Length': file.length
      });
    });
    
    downloadStream.on('error', (error) => {
      console.error('GridFS download error:', error);
      res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    });
    
    downloadStream.pipe(res);
    
  } catch (error) {
    console.error('GridFS serve error:', error);
    res.status(500).json({
      success: false,
      message: 'Error serving image'
    });
  }
});

// Route to get image info from GridFS
router.get('/gridfs/:id/info', async (req, res) => {
  try {
    const fileId = new mongoose.Types.ObjectId(req.params.id);
    
    const files = await gfsBucket.find({ _id: fileId }).toArray();
    
    if (files.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }
    
    const file = files[0];
    res.json({
      success: true,
      file: {
        id: file._id,
        filename: file.filename,
        length: file.length,
        uploadDate: file.uploadDate,
        metadata: file.metadata
      }
    });
    
  } catch (error) {
    console.error('GridFS info error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting image info'
    });
  }
});

// Route to list all images in a pod
router.get('/pod/:podId/images', async (req, res) => {
  try {
    const { podId } = req.params;
    
    const imageMessages = await Message.find({
      podId: podId,
      messageType: 'image'
    }).populate('userId', 'username displayName').sort({ createdAt: -1 });
    
    res.json({
      success: true,
      images: imageMessages.map(msg => ({
        messageId: msg._id,
        user: msg.userId || { username: msg.username },
        uploadDate: msg.createdAt,
        attachments: msg.attachments
      }))
    });
    
  } catch (error) {
    console.error('Get pod images error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching images'
    });
  }
});

module.exports = router;