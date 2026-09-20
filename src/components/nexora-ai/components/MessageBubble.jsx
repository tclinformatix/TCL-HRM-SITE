'use client';

/**
 * One turn in the transcript.
 *
 * The assistant's text is rendered as plain text inside a `white-space:
 * pre-wrap` block, not as HTML and not through a markdown renderer. That is
 * deliberate: a language model's output is untrusted input, and turning it
 * into markup is how a chat panel becomes an injection vector. Paragraphs and
 * line breaks survive, which is what the formatting is actually for.
 */
import Image from 'next/image';

import logoSm from '@/assets/images/logo-sm.png';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const MessageBubble = ({ message }) => {
  const isUser = message.role === 'user';
  const isStreaming = message.status === 'streaming';
  const failed = message.status === 'failed';
  const cancelled = message.status === 'cancelled';

  return (
    <div className={`nexora-ai-turn ${isUser ? 'is-user' : 'is-assistant'}`}>
      {!isUser && (
        <div className="nexora-ai-avatar" aria-hidden="true">
          <Image src={logoSm} alt="" width={20} height={20} />
        </div>
      )}

      <div className="nexora-ai-bubble-wrap">
        <div className={`nexora-ai-bubble ${failed ? 'is-failed' : ''}`}>
          {message.content ? (
            <div className="nexora-ai-bubble-text">
              {message.content}
              {/* The caret is part of the text flow so it sits after the last
                  character rather than floating at the end of the line. */}
              {isStreaming && <span className="nexora-ai-caret" aria-hidden="true" />}
            </div>
          ) : (
            isStreaming && <span className="nexora-ai-caret" aria-hidden="true" />
          )}

          {!!message.attachments?.length && (
            <div className="nexora-ai-bubble-files">
              {message.attachments.map((file) => (
                <span key={file.id || file.localId} className="nexora-ai-file-chip is-sent">
                  <IconifyIcon icon="ri:attachment-2" className="fs-14" />
                  <span className="nexora-ai-file-name">{file.original_name}</span>
                  <span className="nexora-ai-file-size">{formatSize(file.size_bytes)}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {failed && (
          <div className="nexora-ai-turn-note is-error">
            <IconifyIcon icon="ri:error-warning-line" className="fs-14" />
            {message.error || 'This answer could not be completed.'}
          </div>
        )}
        {cancelled && (
          <div className="nexora-ai-turn-note">
            <IconifyIcon icon="ri:stop-circle-line" className="fs-14" />
            Stopped
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
