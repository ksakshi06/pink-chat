import { useEffect, useState, useRef } from 'react';
import socket from '../socket';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import RoomList from './RoomList';
import NewDMModal from './NewDMModal';
import NewGroupModal from './NewGroupModal';

const API_URL = 'http://localhost:3001/api/rooms';

export default function ChatRoom({ user, token, onLogout }) {
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUser, setTypingUser] = useState(null);
  const [showNewDM, setShowNewDM] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const activeRoomRef = useRef(null);
  const [showProfile, setShowProfile] = useState(false);
  const [currentUser, setCurrentUser] = useState(user);
  const activeRoomRef =useRef(null);

  // Connect socket once
  useEffect(() => {
    socket.auth = { token };
    socket.connect();

    socket.on('receive_message', (msg) => {
      if (activeRoomRef.current && msg.roomId === activeRoomRef.current._id) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    socket.on('user_typing', ({ username, roomId }) => {
      if (activeRoomRef.current && roomId === activeRoomRef.current._id) {
        setTypingUser(username);
      }
    });

    socket.on('user_stop_typing', ({ roomId }) => {
      if (activeRoomRef.current && roomId === activeRoomRef.current._id) {
        setTypingUser(null);
      }
    });

    socket.on('new_room', (room) => {
  setRooms((prev) => {
    const exists = prev.some((r) => r._id === room._id);
    return exists ? prev : [room, ...prev];
  });
});

    socket.on('error_message', (msg) => console.error('Socket error:', msg));

    return () => {
      socket.disconnect();
      socket.off('receive_message');
      socket.off('user_typing');
      socket.off('user_stop_typing');
      socket.off('error_message');
    };
  }, [token]);

  // Fetch the user's rooms on load
  useEffect(() => {
    fetch(API_URL, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then(setRooms);
  }, [token]);

  // When switching rooms: leave old, join new, load history
  const selectRoom = async (room) => {
    if (activeRoom) {
      socket.emit('leave_room', activeRoom._id);
    }
    setActiveRoom(room);
    activeRoomRef.current = room;
    setMessages([]);
    setTypingUser(null);

    socket.emit('join_room', room._id);

    const res = await fetch(`${API_URL}/${room._id}/messages`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const history = await res.json();
    setMessages(history.map((m) => ({ ...m, roomId: room._id })));
  };

  const handleRoomCreated = (room) => {
    setRooms((prev) => {
      const exists = prev.some((r) => r._id === room._id);
      return exists ? prev : [room, ...prev];
    });
    selectRoom(room);
  };
  const handleProfileUpdated = (updatedUser) => {
  setCurrentUser(updatedUser);
};

  const sendMessage = (text) => {
    if (!activeRoom) return;
    socket.emit('send_message', { roomId: activeRoom._id, text });
  };

  const getRoomDisplayName = (room) => {
    if (!room) return '';
    if (room.type === 'group') return room.name;
    const other = room.members.find((m) => m._id !== user.id);
    return other ? other.username : 'Unknown';
  };

  return (
    <div className="chat-room">
      <RoomList
        rooms={rooms}
        activeRoom={activeRoom}
        onSelectRoom={selectRoom}
        currentUserId={user.id}
        onNewDM={() => setShowNewDM(true)}
        onNewGroup={() => setShowNewGroup(true)}
      />

      <div className="chat-main">
        <div className="chat-header">
          <span>{activeRoom ? getRoomDisplayName(activeRoom) : `Welcome, ${user.username}`}</span>
          <button className="logout-btn" onClick={onLogout}>Logout</button>
        </div>

        {activeRoom ? (
          <>
            <MessageList
              messages={messages.map((m) => ({
                username: m.sender?.username,
                text: m.text,
                timestamp: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }))}
              currentUser={user.username}
            />
            {typingUser && <p className="typing-indicator-bar">{typingUser} is typing...</p>}
            <MessageInput
              onSend={sendMessage}
              onTyping={() => socket.emit('typing', activeRoom._id)}
              onStopTyping={() => socket.emit('stop_typing', activeRoom._id)}
            />
          </>
        ) : (
          <div className="no-room-selected">
            <p>Select a chat or start a new one 💌</p>
          </div>
        )}
      </div>

      {showNewDM && (
        <NewDMModal token={token} onClose={() => setShowNewDM(false)} onCreated={handleRoomCreated} />
      )}
      {showNewGroup && (
        <NewGroupModal token={token} onClose={() => setShowNewGroup(false)} onCreated={handleRoomCreated} />
      )}
      {showProfile && (
      <ProfileModal
    token={token}
    user={currentUser}
    onClose={() => setShowProfile(false)}
    onUpdated={handleProfileUpdated}
  />
)}
    </div>
  );
}