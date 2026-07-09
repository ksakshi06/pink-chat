import { useState, useEffect } from 'react';

const API_URL = 'http://localhost:3001/api/rooms';

export default function NewGroupModal({ token, onClose, onCreated }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [groupName, setGroupName] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then(setUsers);
  }, [token]);

  const toggleUser = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((u) => u !== id) : [...prev, id]
    );
  };

  const createGroup = async () => {
    if (!groupName.trim() || selected.length === 0) return;
    const res = await fetch(`${API_URL}/group`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ name: groupName.trim(), memberIds: selected })
    });
    const room = await res.json();
    onCreated(room);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Create a Group</h3>
        <input
          type="text"
          placeholder="Group name"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          className="modal-input"
        />
        <ul className="user-select-list">
          {users.map((u) => (
            <li
              key={u._id}
              className={selected.includes(u._id) ? 'selected' : ''}
              onClick={() => toggleUser(u._id)}
            >
              {u.username}
            </li>
          ))}
        </ul>
        <button
          className="modal-primary"
          onClick={createGroup}
          disabled={!groupName.trim() || selected.length === 0}
        >
          Create Group
        </button>
        <button className="modal-close" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}