import { useEffect, useRef } from 'react';

export default function MessageList({ messages, currentUser }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="message-list">
      {messages.map((msg, i) =>
        msg.system ? (
          <div key={i} className="system-message">{msg.text}</div>
        ) : (
          <div
            key={i}
            className={`message ${msg.username === currentUser ? 'own' : 'other'}`}
          >
            <span className="message-author">{msg.username}</span>
            <p className="message-text">{msg.text}</p>
            <span className="message-time">{msg.timestamp}</span>
          </div>
        )
      )}
      <div ref={bottomRef} />
    </div>
  );
}