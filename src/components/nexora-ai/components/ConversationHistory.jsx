'use client';

/**
 * Past sessions, so a conversation can be picked up where it was left.
 *
 * Overlays the panel rather than sitting beside it: the panel is already
 * narrow, and a permanent second column would cost the transcript more width
 * than a list of titles is worth.
 *
 * Threads name themselves from their opening question, which is right most of
 * the time and wrong in exactly the cases a person cares about -- the thread
 * they keep coming back to. So a title can be edited in place, here, where they
 * are already looking for it. Editing happens on the row rather than in a
 * dialog because the row *is* the thing being renamed, and a modal asking
 * "rename conversation?" over the top of it would be a second place to look at
 * the same text.
 */
import { useEffect, useRef, useState } from 'react';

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

/**
 * One row, in one of two states.
 *
 * The editor is a form so that Enter submits without a keydown handler, and so
 * that a screen reader announces it as an edit rather than as a stray input in
 * a list. Escape cancels; blurring saves, because a click elsewhere in a narrow
 * panel is far more likely to mean "done" than "discard what I typed".
 */
const ConversationRow = ({ conversation, isActive, onOpen, onRename, onArchive }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(conversation.title || '');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isEditing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [isEditing]);

  const startEditing = () => {
    setDraft(conversation.title || '');
    setIsEditing(true);
  };

  const commit = () => {
    if (!isEditing) return;
    setIsEditing(false);
    const next = draft.trim();
    // Nothing changed -- including the case where they cleared a name that was
    // already empty. Not worth a request.
    if (next === (conversation.title || '')) return;
    onRename(conversation.id, next);
  };

  if (isEditing) {
    return (
      <div className="nexora-ai-history-item is-editing">
        <form
          className="nexora-ai-history-rename"
          onSubmit={(event) => {
            event.preventDefault();
            commit();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            className="nexora-ai-history-rename-input"
            value={draft}
            maxLength={160}
            aria-label="Conversation name"
            placeholder="Name this conversation"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                setIsEditing(false);
              }
            }}
          />
          <span className="nexora-ai-history-rename-hint">
            Enter to save · empty to let Nexora name it
          </span>
        </form>
      </div>
    );
  }

  return (
    <div className={`nexora-ai-history-item ${isActive ? 'is-active' : ''}`}>
      <button
        type="button"
        className="nexora-ai-history-open"
        onClick={() => onOpen(conversation.id)}
        onDoubleClick={startEditing}
      >
        <span className="nexora-ai-history-item-title">
          {conversation.title || 'Untitled conversation'}
        </span>
        <span className="nexora-ai-history-item-meta">
          {relativeDay(conversation.last_message_at)}
          {conversation.message_count > 0 && ` · ${conversation.message_count} messages`}
        </span>
      </button>

      <button
        type="button"
        className="nexora-ai-history-action"
        onClick={startEditing}
        title="Rename"
        aria-label={`Rename ${conversation.title || 'conversation'}`}
      >
        <IconifyIcon icon="ri:pencil-line" className="fs-16" />
      </button>

      {/* Destructive, so it sits away from the primary action. */}
      <button
        type="button"
        className="nexora-ai-history-action nexora-ai-history-archive"
        onClick={() => onArchive(conversation.id)}
        title="Remove from this list"
        aria-label={`Archive ${conversation.title || 'conversation'}`}
      >
        <IconifyIcon icon="ri:archive-line" className="fs-16" />
      </button>
    </div>
  );
};

const ConversationHistory = ({
  conversations, activeId, onOpen, onRename, onArchive, onClose,
}) => (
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
        <ConversationRow
          key={conversation.id}
          conversation={conversation}
          isActive={conversation.id === activeId}
          onOpen={onOpen}
          onRename={onRename}
          onArchive={onArchive}
        />
      ))}
    </div>
  </div>
);

export default ConversationHistory;
