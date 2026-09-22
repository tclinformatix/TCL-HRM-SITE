'use client';

/**
 * One turn in the transcript.
 *
 * The assistant's text is rendered as plain text inside a `white-space:
 * pre-wrap` block, not as HTML and not through a markdown renderer. That is
 * deliberate: a language model's output is untrusted input, and turning it
 * into markup is how a chat panel becomes an injection vector. Paragraphs and
 * line breaks survive, which is what the formatting is actually for.
 *
 * Cards and links sit *beside* the text rather than inside it, and that is the
 * same rule rather than an exception to it. Both are structured data the server
 * computed -- an `Interaction` payload, a list of `{label, href}` -- so
 * rendering them into real elements involves interpreting nothing the model
 * wrote. The assistant can point at a leave request without ever having been
 * able to write a URL, which is the only version of that feature that is safe.
 */
import Image from 'next/image';

import logoSm from '@/assets/images/logo-sm.png';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

import FindingsPanel from './FindingsPanel';
import InteractionCard from './InteractionCard';
import ReferenceChips from './ReferenceChips';

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const MessageBubble = ({ message, onRespond, busy }) => {
  const isUser = message.role === 'user';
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
        {/* No bubble at all when there is nothing in it. A turn that failed
            before producing a word used to render an empty rounded box above
            the explanation of why -- which reads as the assistant having
            replied with silence, rather than as the request having failed.
            A turn that has not produced its first token yet is the same shape,
            and the dots in `TypingIndicator` are already saying so. */}
        {(message.content || !!message.attachments?.length) && (
        <div className={`nexora-ai-bubble ${failed ? 'is-failed' : ''}`}>
          {/* One waiting animation, not two. There used to be a blinking caret
              here as well as the dots below the transcript, and before the
              first token both ran at once -- a cursor pulsing inside an empty
              bubble directly above three pulsing dots. The dots won because
              they sit outside the bubble, so nothing has to be drawn for a
              turn that has said nothing yet. */}
          {!!message.content && (
            <div className="nexora-ai-bubble-text">{message.content}</div>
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
        )}

        {/* Before the cards and the links: this is the answer, and those are
            what to do about it. */}
        {!!message.blocks?.findings?.length && (
          <FindingsPanel items={message.blocks.findings} />
        )}

        {!!message.interactions?.length && (
          <div className="nexora-ai-cards">
            {message.interactions.map((card) => (
              <InteractionCard
                key={card.id}
                card={card}
                disabled={busy}
                onRespond={onRespond}
              />
            ))}
          </div>
        )}

        {!!message.blocks?.references?.length && (
          <ReferenceChips items={message.blocks.references} />
        )}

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
