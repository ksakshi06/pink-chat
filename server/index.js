const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./db');
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const socketAuth = require('./middleware/socketAuth');
const Message = require('./models/Message');
const Room = require('./models/Room');

connectDB();

const app = express();
app.use(cors());
app.use(express.json({limit:'5mb'}));

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});
app.set('io',io);

io.use(socketAuth);

// Track online users: { userId: { username, socketId } }
const onlineUsers = {};
app.set('onlineUsers', onlineUsers);

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.username} (${socket.id})`);

  onlineUsers[socket.userId] = { username: socket.username, socketId: socket.id };
  io.emit('online_users', Object.keys(onlineUsers));

  // Join a specific room (called when user opens a chat)
  socket.on('join_room', async (roomId) => {
    try {
      const room = await Room.findById(roomId);
      if (!room || !room.members.some(m => m.toString() === socket.userId)) {
        return socket.emit('error_message', 'Not authorized to join this room');
      }
      socket.join(roomId);
      console.log(`${socket.username} joined room ${roomId}`);
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('leave_room', (roomId) => {
    socket.leave(roomId);
  });

  // Send a message to a specific room
  socket.on('send_message', async ({ roomId, text }) => {
    try {
      const room = await Room.findById(roomId);
      if (!room || !room.members.some(m => m.toString() === socket.userId)) {
        return socket.emit('error_message', 'Not authorized to message this room');
      }

      const message = await Message.create({
        roomId,
        sender: socket.userId,
        text
      });

      const populatedMessage = await message.populate('sender', 'username');

      io.to(roomId).emit('receive_message', {
        _id: populatedMessage._id,
        roomId,
        text: populatedMessage.text,
        sender: populatedMessage.sender,
        createdAt: populatedMessage.createdAt
      });
    } catch (err) {
      console.error(err);
      socket.emit('error_message', 'Failed to send message');
    }
  });

  // Typing indicators (scoped to a room)
  socket.on('typing', (roomId) => {
    socket.to(roomId).emit('user_typing', { username: socket.username, roomId });
  });

  socket.on('stop_typing', (roomId) => {
    socket.to(roomId).emit('user_stop_typing', { roomId });
  });

  socket.on('disconnect', () => {
    delete onlineUsers[socket.userId];
    io.emit('online_users', Object.keys(onlineUsers));
    console.log(`User disconnected: ${socket.username}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});