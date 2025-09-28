const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function createTestUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chatapp');
    console.log('Connected to MongoDB');

    // Create test users for multi-user testing
    const testUsers = [
      {
        username: 'testuser1',
        email: 'test1@example.com',
        displayName: 'Test User 1'
      },
      {
        username: 'testuser2', 
        email: 'test2@example.com',
        displayName: 'Test User 2'
      },
      {
        username: 'alice',
        email: 'alice@example.com',
        displayName: 'Alice Smith'
      },
      {
        username: 'bob',
        email: 'bob@example.com',
        displayName: 'Bob Johnson'
      }
    ];

    console.log('\n🔧 Creating test users for multi-user chat testing...\n');

    for (const userData of testUsers) {
      // Check if user already exists
      const existingUser = await User.findOne({ 
        $or: [
          { username: userData.username },
          { email: userData.email }
        ]
      });

      if (existingUser) {
        console.log(`✅ User ${userData.username} already exists`);
      } else {
        const newUser = new User({
          username: userData.username.toLowerCase(),
          email: userData.email.toLowerCase(),
          displayName: userData.displayName,
          isOnline: false,
          createdAt: new Date(),
          lastSeen: new Date()
        });

        await newUser.save();
        console.log(`✨ Created user: ${userData.username} (${userData.displayName})`);
      }
    }

    console.log('\n🎉 Test users ready!\n');
    console.log('📋 Instructions for testing multi-user chat:');
    console.log('1. Open http://localhost:3001 in multiple browser tabs/windows');
    console.log('2. Login with different test accounts:');
    console.log('   • Username: testuser1, Email: test1@example.com');
    console.log('   • Username: testuser2, Email: test2@example.com');  
    console.log('   • Username: alice, Email: alice@example.com');
    console.log('   • Username: bob, Email: bob@example.com');
    console.log('3. Have each user join the same pod');
    console.log('4. Start chatting - messages will appear in real-time for all users!');
    console.log('5. Try creating new pods and see real-time notifications');

  } catch (error) {
    console.error('Error creating test users:', error);
  } finally {
    await mongoose.connection.close();
  }
}

createTestUsers();