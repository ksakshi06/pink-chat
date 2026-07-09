export default function UserList({ users, typingUser }) {
  return (
    <div className="user-list">
      <h3>Online — {users.length}</h3>
      <ul>
        {users.map((u, i) => (
          <li key={i}>{u}</li>
        ))}
      </ul>
      {typingUser && <p className="typing-indicator">{typingUser} is typing...</p>}
    </div>
  );
}