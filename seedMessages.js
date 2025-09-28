// Message seeder for testing message fetching functionality
const mongoose = require('mongoose');
require('dotenv').config();

const Pod = require('./models/Pod');
const Message = require('./models/Message');

const sampleMessages = [
    "Hey developers! Welcome to the pod! �",
    "Excited to discuss some cutting-edge tech with everyone!",
    "Just finished a React project, anyone else working with hooks lately?",
    "Has anyone tried the new JavaScript ES2024 features?",
    "Looking for feedback on my latest GitHub repository",
    "What's your favorite VS Code extension for productivity?",
    "Currently debugging a complex async/await issue, any tips?",
    "Just deployed my app to AWS, the cloud is amazing! ☁️",
    "TypeScript or vanilla JavaScript? What do you prefer?",
    "Working on a machine learning project with Python and TensorFlow",
    "Docker containers have revolutionized my development workflow",
    "Anyone here experienced with Kubernetes orchestration?",
    "Just passed my AWS certification exam! 🎉",
    "Microservices vs monolithic architecture - thoughts?",
    "Redis caching improved my API response time by 80%!",
    "GraphQL is making my frontend-backend communication so much cleaner",
    "Been exploring Rust lately - the performance is incredible",
    "MongoDB or PostgreSQL for this use case?",
    "CI/CD pipelines save so much time in deployment",
    "WebAssembly is going to change web development forever",
    "Just refactored legacy code - feels like a new app!",
    "Pair programming session anyone? I'm free this evening",
    "The new Next.js features are game-changing for React developers",
    "Security vulnerability found in a popular npm package - stay updated!",
    "gRPC vs REST APIs - which do you choose for microservices?",
    "Serverless functions are perfect for this project scope",
    "Code review culture is so important for team growth",
    "TDD approach helped me catch bugs early in development",
    "Anyone working with WebRTC for real-time communication?",
    "The performance optimization I made reduced load time by 60%",
    "Machine learning model deployment strategies - any recommendations?",
    "Open source contribution feels so rewarding! 💻",
    "Blockchain development is more complex than I initially thought",
    "Mobile-first design approach is essential these days",
    "API rate limiting saved my server from getting overwhelmed",
    "Clean code principles make maintenance so much easier! ✨"
];

async function seedMessages() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chatapp');
        console.log('Connected to MongoDB');

        // Get all pods
        const pods = await Pod.find().limit(3); // Seed messages for first 3 pods
        
        if (pods.length === 0) {
            console.log('No pods found. Please run the main seeder first: npm run seed');
            process.exit(1);
        }

        // Check if messages already exist
        const existingMessages = await Message.countDocuments();
        
        if (existingMessages > 0) {
            console.log(`${existingMessages} messages already exist. Skipping message seeding.`);
            process.exit(0);
        }

        console.log(`Seeding messages for ${pods.length} pods...`);
        
        let totalMessages = 0;
        
        for (const pod of pods) {
            console.log(`\nSeeding messages for pod: ${pod.name}`);
            
            // Create messages with different timestamps (spread over last 7 days)
            const messagesForPod = sampleMessages.slice(0, 12 + Math.floor(Math.random() * 10)); // 12-22 messages per pod
            const baseTime = new Date();
            baseTime.setDate(baseTime.getDate() - 7); // Start 7 days ago
            
            for (let i = 0; i < messagesForPod.length; i++) {
                // Distribute messages over time with some randomness
                const messageTime = new Date(baseTime.getTime() + (i * 2 * 60 * 60 * 1000) + (Math.random() * 60 * 60 * 1000));
                
                const message = new Message({
                    content: messagesForPod[i],
                    username: `user${Math.floor(Math.random() * 5) + 1}`, // user1 through user5
                    podId: pod._id,
                    createdAt: messageTime,
                    updatedAt: messageTime
                });
                
                await message.save();
                totalMessages++;
            }
            
            console.log(`✓ Added ${messagesForPod.length} messages to ${pod.name}`);
        }

        console.log(`\n✅ Message seeding completed!`);
        console.log(`Total messages created: ${totalMessages}`);
        console.log('\nYou can now:');
        console.log('1. Start the server: npm run dev');
        console.log('2. Join a pod to see message history');
        console.log('3. Test the "Load earlier messages" functionality');
        console.log('4. See chronological message ordering');

    } catch (error) {
        console.error('Error seeding messages:', error);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

// Only run if called directly
if (require.main === module) {
    seedMessages();
}

module.exports = { seedMessages };