'use client';

/**
 * The input.
 *
 * Enter sends, Shift+Enter adds a line -- the convention every chat app shares,
 * and the one users will try first. The textarea grows with its content up to
 * a ceiling, past which it scrolls, so a long message does not eat the
 * transcript.
 *
 * That ceiling is not a constant on a phone. With a keyboard open there can be
 * barely 300px of page left, and a box allowed to grow to 140px of it would
 * leave the conversation it is a reply to almost entirely off screen -- so it
 * is also capped at a share of whatever is actually visible.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';

const MAX_TEXTAREA_HEIGHT = 140;

// Never more than this much of the visible height, keyboard included.
const MAX_TEXTAREA_VIEWPORT_SHARE = 0.3;
const MIN_TEXTAREA_HEIGHT = 38;

const textareaCeiling = () => {
  const visible = typeof window === 'undefined'
    ? null
    : (window.visualViewport?.height ?? window.innerHeight);
  if (!visible) return MAX_TEXTAREA_HEIGHT;
  return Math.max(
    MIN_TEXTAREA_HEIGHT,
    Math.min(MAX_TEXTAREA_HEIGHT, visible * MAX_TEXTAREA_VIEWPORT_SHARE),
  );
};

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const Composer = ({ value, onChange, onSend, onStop, onAttach, onRemoveFile, files, isStreaming, waiting }) => {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const resize = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    // Reset first: without it the scrollHeight only ever grows, and the box
    // never shrinks back after the text is deleted.
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, textareaCeiling())}px`;
  }, []);

  useEffect(resize, [value, resize]);

  // The keyboard opening changes the ceiling, and a box measured before it
  // appeared would keep its old height over a screen half the size.
  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return undefined;
    viewport.addEventListener('resize', resize);
    return () => viewport.removeEventListener('resize', resize);
  }, [resize]);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSend();
    }
  };

  const handleFiles = (fileList) => {
    const picked = Array.from(fileList || []);
    if (picked.length) onAttach(picked);
  };

  const uploading = files.some((file) => file.uploading);
  // `waiting` is a ceiling that has already refused us -- this person's send
  // rate, or the provider's quota -- and it holds until the countdown in the
  // banner runs out. Shutting the button is the honest thing: the request
  // would be refused, and a user who sees it fail twice concludes the
  // assistant is broken rather than busy.
  const canSend = !isStreaming && !waiting && !uploading
    && (value.trim() || files.some((f) => f.id));

  return (
    <div
      className={`nexora-ai-composer ${isDragging ? 'is-dragging' : ''}`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        handleFiles(event.dataTransfer.files);
      }}
    >
      {!!files.length && (
        <div className="nexora-ai-composer-files">
          {files.map((file) => (
            <span
              key={file.localId}
              className={`nexora-ai-file-chip ${file.uploading ? 'is-uploading' : ''}`}
            >
              <IconifyIcon
                icon={file.uploading ? 'ri:loader-4-line' : 'ri:file-text-line'}
                className={`fs-14 ${file.uploading ? 'nexora-ai-spin' : ''}`}
              />
              <span className="nexora-ai-file-name">{file.original_name}</span>
              {!file.uploading && (
                <span className="nexora-ai-file-size">{formatSize(file.size_bytes)}</span>
              )}
              <button
                type="button"
                className="nexora-ai-file-remove"
                onClick={() => onRemoveFile(file.localId)}
                aria-label={`Remove ${file.original_name}`}
              >
                <IconifyIcon icon="ri:close-line" className="fs-14" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="nexora-ai-composer-row">
        <button
          type="button"
          className="nexora-ai-composer-action"
          onClick={() => fileInputRef.current?.click()}
          title="Attach a file"
          aria-label="Attach a file"
        >
          <IconifyIcon icon="ri:attachment-2" className="fs-18" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="d-none"
          onChange={(event) => {
            handleFiles(event.target.files);
            // Cleared so selecting the same file twice in a row still fires.
            event.target.value = '';
          }}
          // No `accept`: any document can be picked, and the server decides
          // from the bytes what it will take -- see `conversations/uploads.py`.
          // A list here would only be a second, weaker opinion.
        />

        <textarea
          ref={textareaRef}
          className="nexora-ai-textarea"
          rows={1}
          value={value}
          placeholder={waiting ? 'Waiting for the assistant to free up…' : 'Ask Nexora AI anything…'}
          // So a touch keyboard's return key says "send" rather than
          // "return" -- it is what this one does, and on a phone that label
          // is the only hint there is.
          enterKeyHint="send"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />

        {/* Rightmost: send is the forward action, and becomes stop only while
            something is actually running. */}
        {isStreaming ? (
          <button
            type="button"
            className="nexora-ai-send is-stop"
            onClick={onStop}
            title="Stop"
            aria-label="Stop generating"
          >
            <IconifyIcon icon="ri:stop-fill" className="fs-18" />
          </button>
        ) : (
          <button
            type="button"
            className="nexora-ai-send"
            onClick={onSend}
            disabled={!canSend}
            title="Send"
            aria-label="Send message"
          >
            <IconifyIcon icon="ri:send-plane-2-fill" className="fs-18" />
          </button>
        )}
      </div>

      <p className="nexora-ai-composer-hint">
        <kbd>Enter</kbd> to send &middot; <kbd>Shift</kbd>+<kbd>Enter</kbd> for a new line
      </p>
    </div>
  );
};

export default Composer;
