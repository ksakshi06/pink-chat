import { useState, useEffect } from 'react';

const API_URL = 'http://localhost:3001/api/rooms';

export default function NewDMModal({ token, onClose, onCreated }) {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetch(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then(setUsers);
  }, [token]);

  const startDM = async (targetUserId) => {
    const res = await fetch(`${API_URL}/direct`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ targetUserId })
    });
    const room = await res.json();
    onCreated(room);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Start a Direct Message</h3>
        <ul className="user-select-list">
          {users.map((u) => (
            <li key={u._id} onClick={() => startDM(u._id)}>
              {u.username}
            </li>
          ))}
          {users.length === 0 && <p>No other users found.</p>}
        </ul>
        <button className="modal-close" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}