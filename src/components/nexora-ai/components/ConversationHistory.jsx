'use client';

/**
 * Past sessions, so a conversation can be picked up where it was left.
 *
 * Overlays the panel rather than sitting beside it: the panel is already
 * narrow, and a permanent second column would cost the transcript more width
 * than a list of titles is worth.
 */
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const relativeDay = (iso) => {
  if (!iso) return '';
  const then = new Date(iso);
  const days = Math.floor((Date.now() - then.getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return then.toLocaleDateString();
};

const ConversationHistory = ({ conversations, activeId, onOpen, onArchive, onClose }) => (
  <div className="nexora-ai-history">
    <div className="nexora-ai-history-head">
      <span className="nexora-ai-history-title">Your conversations</span>
      <button
        type="button"
        className="nexora-ai-icon-button"
        onClick={onClose}
        aria-label="Close history"
      >
        <IconifyIcon icon="ri:close-line" className="fs-18" />
      </button>
    </div>

    <div className="nexora-ai-history-list">
      {conversations.length === 0 && (
        <p className="nexora-ai-history-empty">No conversations yet.</p>
      )}

      {conversations.map((conversation) => (
        <div
          key={conversation.id}
          className={`nexora-ai-history-item ${conversation.id === activeId ? 'is-active' : ''}`}
        >
          <button
            type="button"
            className="nexora-ai-history-open"
            onClick={() => onOpen(conversation.id)}
          >
            <span className="nexora-ai-history-item-title">
              {conversation.title || 'Untitled conversation'}
            </span>
            <span className="nexora-ai-history-item-meta">
              {relativeDay(conversation.last_message_at)}
              {conversation.message_count > 0 && ` · ${conversation.message_count} messages`}
            </span>
          </button>

          {/* Destructive, so it sits away from the primary action. */}
          <button
            type="button"
            className="nexora-ai-history-archive"
            onClick={() => onArchive(conversation.id)}
            title="Remove from this list"
            aria-label={`Archive ${conversation.title || 'conversation'}`}
          >
            <IconifyIcon icon="ri:archive-line" className="fs-16" />
          </button>
        </div>
      ))}
    </div>
  </div>
);

export default ConversationHistory;
