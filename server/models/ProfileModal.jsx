import { useState, useEffect, useRef } from 'react';

const API_URL = 'http://localhost:3001/api/auth';

export default function ProfileModal({ token, user, onClose, onUpdated }) {
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        setBio(data.bio || '');
        setAvatar(data.avatar || '');
      });
  }, [token]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Please choose an image smaller than 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setAvatar(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ bio, avatar })
      });
      const updated = await res.json();

      // Keep localStorage user object in sync (username/email unaffected)
      const savedUser = JSON.parse(localStorage.getItem('user'));
      const mergedUser = { ...savedUser, bio: updated.bio, avatar: updated.avatar };
      localStorage.setItem('user', JSON.stringify(mergedUser));

      onUpdated(mergedUser);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Edit Profile</h3>

        <div className="avatar-preview-wrap">
          <div className="avatar-preview" onClick={() => fileInputRef.current.click()}>
            {avatar ? (
              <img src={avatar} alt="Avatar" />
            ) : (
              <span>{user.username[0].toUpperCase()}</span>
            )}
            <div className="avatar-overlay">Change</div>
          </div>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>

        <label className="modal-label">Bio</label>
        <textarea
          className="modal-textarea"
          placeholder="Tell people a bit about yourself..."
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={150}
          rows={3}
        />
        <p className="char-count">{bio.length}/150</p>

        <button className="modal-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
        <button className="modal-close" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}