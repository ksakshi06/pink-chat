const jwt = require('jsonwebtoken');

function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error('Authentication required'));
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return next(new Error('Invalid or expired token'));
    }
    socket.userId = decoded.userId;
    socket.username = decoded.username;
    next();
  });
}

module.exports = socketAuth;