
export default function RoomList({
  rooms, activeRoom, onSelectRoom, currentUserId,
  onNewDM, onNewGroup, user, onOpenProfile, onLogout
}) {
  const getRoomName = (room) => {
    if (room.type === 'group') return room.name;
    const other = room.members.find((m) => m._id !== currentUserId);
    return other ? other.username : 'Unknown';
  };

  return (
    <div className="room-list">
      <div className="room-list-header">
        <h3>Chats</h3>
        <div className="room-list-actions">
          <button onClick={onNewDM} title="New Direct Message">💬+</button>
          <button onClick={onNewGroup} title="New Group">👥+</button>
        </div>
      </div>

      <ul className="room-list-items">
        {rooms.map((room) => (
          <li
            key={room._id}
            className={activeRoom?._id === room._id ? 'active' : ''}
            onClick={() => onSelectRoom(room)}
          >
            <span className="room-icon">{room.type === 'group' ? '👥' : '👤'}</span>
            <span className="room-name">{getRoomName(room)}</span>
          </li>
        ))}
        {rooms.length === 0 && <p className="no-rooms">No chats yet — start one!</p>}
      </ul>

      {/* Bottom profile + logout bar */}
      <div className="sidebar-footer" onClick={onOpenProfile}>
        <div className="sidebar-avatar">
          {user.avatar ? (
            <img src={user.avatar} alt="avatar" />
          ) : (
            <span>{user.username[0].toUpperCase()}</span>
          )}
        </div>
        <span className="sidebar-username">{user.username}</span>
        <button
          className="sidebar-logout-btn"
          onClick={(e) => {
            e.stopPropagation();
            onLogout();
          }}
          title="Logout"
        >
          ⎋
        </button>
      </div>
    </div>
  );
}