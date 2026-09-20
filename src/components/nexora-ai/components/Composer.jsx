'use client';

/**
 * The input.
 *
 * Enter sends, Shift+Enter adds a line -- the convention every chat app shares,
 * and the one users will try first. The textarea grows with its content up to
 * a ceiling, past which it scrolls, so a long message does not eat the
 * transcript.
 */
import { useEffect, useRef, useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';

const MAX_TEXTAREA_HEIGHT = 140;

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const Composer = ({ value, onChange, onSend, onStop, onAttach, onRemoveFile, files, isStreaming }) => {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    // Reset first: without it the scrollHeight only ever grows, and the box
    // never shrinks back after the text is deleted.
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [value]);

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
  const canSend = !isStreaming && !uploading && (value.trim() || files.some((f) => f.id));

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
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp"
        />

        <textarea
          ref={textareaRef}
          className="nexora-ai-textarea"
          rows={1}
          value={value}
          placeholder="Ask Nexora AI anything…"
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
