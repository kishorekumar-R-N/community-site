# Real-time Chat Application

A modern real-time chat application built with HTML, CSS, Vanilla JavaScript (Frontend), Node.js/Express, Socket.io (Backend), and MongoDB (Database).

## Features

- **Real-time messaging** with Socket.io
- **Chat Pods** - Create and join different chat rooms
- **User management** - Simple login system
- **Online users** - See who's currently active
- **Typing indicators** - Know when someone is typing
- **Responsive design** - Works on desktop and mobile
- **Modern UI** - Clean and intuitive interface

## Tech Stack

### Frontend
- HTML5
- CSS3 (with modern features like Grid, Flexbox, animations)
- Vanilla JavaScript (ES6+)
- Socket.io Client

### Backend
- Node.js
- Express.js
- Socket.io
- Mongoose (MongoDB ODM)

### Database
- MongoDB (local or MongoDB Atlas)

## Project Structure

```
realtime-chat-app/
├── public/                 # Frontend files
│   ├── css/
│   │   └── styles.css     # Application styles
│   ├── js/
│   │   └── app.js         # Frontend JavaScript
│   └── index.html         # Main HTML file
├── models/                # Database schemas
│   ├── User.js
│   ├── Pod.js
│   └── Message.js
├── routes/                # API routes
│   ├── users.js
│   ├── pods.js
│   └── messages.js
├── controllers/           # Route handlers
│   ├── userController.js
│   ├── podController.js
│   └── messageController.js
├── .env                   # Environment variables
├── server.js              # Main server file
└── package.json
```

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)
- A code editor (VS Code recommended)

### Installation

1. **Clone/Download the project**
   ```bash
   cd realtime-chat-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **MongoDB Setup**
   
   **Option A: Local MongoDB**
   - Install MongoDB on your system
   - Start MongoDB service
   - The app will connect to `mongodb://localhost:27017/chatapp`

   **Option B: MongoDB Atlas (Cloud)**
   - Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Create a new cluster
   - Get your connection string
   - Update the `.env` file with your connection string:
     ```
     MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/chatapp?retryWrites=true&w=majority
     ```

4. **Environment Configuration**
   - Check the `.env` file and update if needed
   - Default configuration should work for local MongoDB

5. **Run the application**
   ```bash
   # Development mode (with nodemon for auto-restart)
   npm run dev
   
   # Or production mode
   npm start
   ```

6. **Open in browser**
   - Navigate to `http://localhost:3000`
   - You should see the login screen

## Using MongoDB Compass

MongoDB Compass is a GUI tool for MongoDB that helps visualize and manage your data:

1. **Install MongoDB Compass**
   - Download from [MongoDB Compass](https://www.mongodb.com/products/compass)

2. **Connect to your database**
   - Local: `mongodb://localhost:27017`
   - Atlas: Use your Atlas connection string

3. **Explore the data**
   - Database: `chatapp`
   - Collections: `users`, `pods`, `messages`

## How to Use

1. **Login**
   - Enter a username (no password required for simplicity)
   - Click "Enter Chat"

2. **Create a Pod**
   - Click the "+" button next to "Chat Pods"
   - Fill in pod details
   - Click "Create Pod"

3. **Join a Pod**
   - Click on any pod in the sidebar
   - Start chatting immediately

4. **Send Messages**
   - Type in the message input at the bottom
   - Press Enter or click the send button

## API Endpoints

### Users
- `POST /api/users/login` - Login user
- `GET /api/users/profile/:username` - Get user profile
- `GET /api/users/online` - Get online users

### Pods
- `GET /api/pods` - Get all public pods
- `POST /api/pods` - Create a new pod
- `GET /api/pods/:id` - Get pod by ID
- `POST /api/pods/:id/join` - Join a pod
- `POST /api/pods/:id/leave` - Leave a pod

### Messages
- `GET /api/messages/:podId` - Get messages for a pod
- `POST /api/messages` - Send a message

## Socket.io Events

### Client to Server
- `join` - Join a pod
- `sendMessage` - Send a message
- `typing` - Typing indicator

### Server to Client
- `newMessage` - New message received
- `userJoined` - User joined pod
- `userLeft` - User left pod
- `userTyping` - User typing indicator

## Development

### Running in Development Mode
```bash
npm run dev
```
This uses nodemon to automatically restart the server when files change.

### Adding New Features
1. Update the appropriate model in `models/`
2. Add API endpoints in `routes/` and `controllers/`
3. Update the frontend in `public/`
4. Test with MongoDB Compass

## Troubleshooting

### Connection Issues
- Make sure MongoDB is running
- Check your connection string in `.env`
- Verify firewall settings

### Port Already in Use
- Change the port in `.env`: `PORT=3001`
- Or kill the process using port 3000

### Database Connection Failed
- For local MongoDB: Ensure MongoDB service is running
- For Atlas: Check your connection string and network access settings

## Future Enhancements

- User authentication with passwords
- File and image sharing
- Message reactions and replies
- Private messaging
- Admin features for pod management
- Message persistence and history
- Push notifications
- Video/voice calling integration

## License

This project is licensed under the ISC License.