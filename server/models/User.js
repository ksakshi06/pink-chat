const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  bio: {
    type: String,
    default: '',
    maxlength: 150
  },
  avatar: {
    type: String, // will store a base64 data URL
    default: ''
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);