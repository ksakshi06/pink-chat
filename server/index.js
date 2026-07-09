const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();
const connectDB=require('./db')

connectDB();

const app = express();
app.use(cors());
app.use(express.json());
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173', // Vite's default dev port
    methods: ['GET', 'POST']
  }
});

// Keep track of connected users (simple in-memory store)
const users = {};

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // When a user joins with a username
  socket.on('user_join', (username) => {
    users[socket.id] = username;
    io.emit('user_list', Object.values(users));
    socket.broadcast.emit('system_message', `${username} joined the chat`);
  });

  // When a message is sent
  socket.on('send_message', (data) => {
    // data = { username, text, timestamp }
    io.emit('receive_message', data);
  });

  // Typing indicator
  socket.on('typing', (username) => {
    socket.broadcast.emit('user_typing', username);
  });

  socket.on('stop_typing', () => {
    socket.broadcast.emit('user_stop_typing');
  });

  // When a user disconnects
  socket.on('disconnect', () => {
    const username = users[socket.id];
    delete users[socket.id];
    io.emit('user_list', Object.values(users));
    if (username) {
      socket.broadcast.emit('system_message', `${username} left the chat`);
    }
    console.log(`User disconnected: ${socket.id}`);
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});