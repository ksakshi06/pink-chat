import { useEffect, useState } from 'react';
import socket from '../socket';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import UserList from './UserList';

export default function ChatRoom({ user, token, onLogout }) {
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [typingUser, setTypingUser] = useState(null);

  useEffect(() => {
    // Pass the token so the server can authenticate the socket connection
    socket.auth = { token };
    socket.connect();
    socket.emit('user_join', user.username);

    socket.on('receive_message', (data) => {
      setMessages((prev) => [...prev, data]);
    });

    socket.on('system_message', (text) => {
      setMessages((prev) => [...prev, { system: true, text }]);
    });

    socket.on('user_list', (list) => setUsers(list));

    socket.on('user_typing', (name) => setTypingUser(name));
    socket.on('user_stop_typing', () => setTypingUser(null));

    return () => {
      socket.disconnect();
      socket.off('receive_message');
      socket.off('system_message');
      socket.off('user_list');
      socket.off('user_typing');
      socket.off('user_stop_typing');
    };
  }, [user, token]);

  const sendMessage = (text) => {
    const data = {
      username: user.username,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    socket.emit('send_message', data);
  };

  return (
    <div className="chat-room">
      <UserList users={users} typingUser={typingUser} />
      <div className="chat-main">
        <div className="chat-header">
          <span>Welcome, {user.username}</span>
          <button className="logout-btn" onClick={onLogout}>Logout</button>
        </div>
        <MessageList messages={messages} currentUser={user.username} />
        <MessageInput
          onSend={sendMessage}
          onTyping={() => socket.emit('typing', user.username)}
          onStopTyping={() => socket.emit('stop_typing')}
        />
      </div>
    </div>
  );
}
