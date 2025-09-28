// Sample data seeder for testing
const mongoose = require('mongoose');
require('dotenv').config();

const Pod = require('./models/Pod');
const User = require('./models/User');

const samplePods = [
    {
        name: "JavaScript Developers",
        description: "Discuss JavaScript, Node.js, React, Vue, and modern web development",
        tags: ["javascript", "programming", "web-development"],
        isPrivate: false,
        maxMembers: 50
    },
    {
        name: "Python & AI",
        description: "Python programming, machine learning, AI, and data science discussions",
        tags: ["python", "ai", "machine-learning", "data-science"],
        isPrivate: false,
        maxMembers: 100
    },
    {
        name: "Cloud & DevOps",
        description: "AWS, Azure, Docker, Kubernetes, CI/CD, and infrastructure automation",
        tags: ["cloud", "devops", "aws", "kubernetes"],
        isPrivate: false,
        maxMembers: 75
    },
    {
        name: "Mobile Development",
        description: "iOS, Android, React Native, Flutter, and cross-platform app development",
        tags: ["mobile", "ios", "android", "react-native"],
        isPrivate: false,
        maxMembers: 60
    },
    {
        name: "Backend Engineering",
        description: "Server architecture, databases, APIs, microservices, and system design",
        tags: ["backend", "databases", "apis", "architecture"],
        isPrivate: false,
        maxMembers: 80
    },
    {
        name: "Cybersecurity Hub",
        description: "Security best practices, ethical hacking, penetration testing, and InfoSec",
        tags: ["security", "cybersecurity", "infosec", "ethical-hacking"],
        isPrivate: false,
        maxMembers: 45
    },
    {
        name: "Open Source Projects",
        description: "Collaborate on open source, share projects, and discuss contribution strategies",
        tags: ["opensource", "github", "collaboration"],
        isPrivate: false,
        maxMembers: 90
    },
    {
        name: "Tech Career & Interview Prep",
        description: "Job interviews, career advice, coding challenges, and professional development",
        tags: ["career", "interviews", "coding-challenges"],
        isPrivate: false,
        maxMembers: 120
    }
];

async function seedData() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chatapp');
        console.log('Connected to MongoDB');

        // Create or find a default user to be the creator
        let defaultUser = await User.findOne({ username: 'admin' });
        
        if (!defaultUser) {
            defaultUser = new User({
                username: 'admin',
                email: 'admin@chatpods.com',
                displayName: 'System Admin',
                isOnline: false
            });
            await defaultUser.save();
            console.log('Created default admin user');
        }

        // Check if pods already exist
        const existingPods = await Pod.countDocuments();
        
        if (existingPods > 0) {
            console.log(`${existingPods} pods already exist. Skipping seeding.`);
            process.exit(0);
        }

        // Create sample pods
        const pods = [];
        
        for (const podData of samplePods) {
            const pod = new Pod({
                ...podData,
                creator: defaultUser._id,
                members: [{
                    user: defaultUser._id,
                    role: 'admin'
                }]
            });
            
            await pod.save();
            pods.push(pod);
            console.log(`Created pod: ${pod.name}`);
        }

        // Update the admin user's joinedPods
        defaultUser.joinedPods = pods.map(pod => pod._id);
        await defaultUser.save();

        console.log('\n✅ Sample data seeded successfully!');
        console.log(`Created ${pods.length} pods with the following names:`);
        pods.forEach(pod => console.log(`- ${pod.name}`));
        
        console.log('\nYou can now:');
        console.log('1. Start the server: npm run dev');
        console.log('2. Open http://localhost:3000');
        console.log('3. Login with any username to see the sample communities');

    } catch (error) {
        console.error('Error seeding data:', error);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

// Only run if called directly
if (require.main === module) {
    seedData();
}

module.exports = { seedData };