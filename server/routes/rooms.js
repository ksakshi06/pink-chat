const express = require('express');
const Room = require('../models/Room');
const Message = require('../models/Message');
const User = require('../models/User');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken); // all room routes require login

// GET all rooms the logged-in user belongs to
router.get('/', async (req, res) => {
  try {
    const rooms = await Room.find({ members: req.user.userId })
      .populate('members', 'username email')
      .sort({ updatedAt: -1 });
    res.json(rooms);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

// GET all users (for starting a new DM or picking group members)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user.userId } }).select('username email');
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST create a direct message room (or return existing one)
router.post('/direct', async (req, res) => {
  try {
    const { targetUserId } = req.body;
    if (!targetUserId) return res.status(400).json({ error: 'targetUserId required' });

    // Check if a direct room between these two users already exists
    let room = await Room.findOne({
      type: 'direct',
      members: { $all: [req.user.userId, targetUserId], $size: 2 }
    }).populate('members', 'username email');

    let isNew = false;

    if (!room) {
      room = await Room.create({
        type: 'direct',
        members: [req.user.userId, targetUserId],
        createdBy: req.user.userId
      });
      room = await room.populate('members', 'username email');
      isNew = true;
    }

    // Notify the other member in real time if this room is brand new
    if (isNew) {
      const io = req.app.get('io');
      const onlineUsers = req.app.get('onlineUsers');
      if (onlineUsers?.[targetUserId]) {
        io.to(onlineUsers[targetUserId].socketId).emit('new_room', room);
      }
    }

    res.json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create direct room' });
  
  }
});

// POST create a group room
router.post('/group', async (req, res) => {
  try {
    const { name, memberIds } = req.body;
    if (!name || !memberIds || memberIds.length === 0) {
      return res.status(400).json({ error: 'Group name and members are required' });
    }

    const allMembers = [...new Set([...memberIds, req.user.userId])];

    const room = await Room.create({
      name,
      type: 'group',
      members: allMembers,
      createdBy: req.user.userId
    });

    const populatedRoom = await room.populate('members', 'username email');

    // Notify all other members in real time
    const io = req.app.get('io');
    const onlineUsers = req.app.get('onlineUsers');
    allMembers.forEach((memberId) => {
      if (memberId !== req.user.userId && onlineUsers?.[memberId]) {
        io.to(onlineUsers[memberId].socketId).emit('new_room', populatedRoom);
      }
    });

    res.status(201).json(populatedRoom);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create group' });
  
  }
});

// GET message history for a room
router.get('/:roomId/messages', async (req, res) => {
  try {
    const room = await Room.findById(req.params.roomId);
    if (!room || !room.members.some(m => m.toString() === req.user.userId)) {
      return res.status(403).json({ error: 'Not a member of this room' });
    }

    const messages = await Message.find({ roomId: req.params.roomId })
      .populate('sender', 'username')
      .sort({ createdAt: 1 })
      .limit(100);

    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

module.exports = router;