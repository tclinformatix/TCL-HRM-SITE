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

import BoqIngestBlock from './BoqIngestBlock';
import FactsPanel from './FactsPanel';
import FindingsPanel from './FindingsPanel';
import InteractionCard from './InteractionCard';
import ReferenceChips from './ReferenceChips';

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const MessageBubble = ({ message, onRespond, onAsk, busy }) => {
  const isUser = message.role === 'user';
  const failed = message.status === 'failed';
  const cancelled = message.status === 'cancelled';

  // A turn carrying a table or a form is not prose and should not keep prose's
  // 82% measure — see `.nexora-ai-bubble-wrap.has-panel`. The reply text above
  // it still does, so the conversation still reads as one.
  const hasPanel = Boolean(
    message.blocks?.boq_ingest
    || message.blocks?.findings?.length
    || message.blocks?.facts?.length
    || message.interactions?.length,
  );

  return (
    <div className={`nexora-ai-turn ${isUser ? 'is-user' : 'is-assistant'}`}>
      {!isUser && (
        <div className="nexora-ai-avatar" aria-hidden="true">
          <Image src={logoSm} alt="" width={20} height={20} />
        </div>
      )}

      <div className={`nexora-ai-bubble-wrap ${hasPanel ? 'has-panel' : ''}`}>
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

        {/* The turn's own figures, server-computed from evidence -- see
            FactsPanel's own docstring for why this is data, not the model's
            retelling of it. */}
        {!!message.blocks?.facts?.length && (
          <FactsPanel items={message.blocks.facts} />
        )}

        {/* Reading a document sits between the findings and the cards for the
            same reason the findings do: it is the answer taking shape, and the
            card below it is what to do about the answer. */}
        {!!message.blocks?.boq_ingest && (
          <BoqIngestBlock
            extractionId={message.blocks.boq_ingest.extraction_id}
            companyId={message.blocks.boq_ingest.company_id}
            onAskForWork={onAsk}
          />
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

        {/* The fields the interpreter assumed rather than asked about --
            server-computed field names, never the model's own wording. See
            `agent.intent.policy.Decision.assumed` (AI repo) for what sets
            this. */}
        {!!message.blocks?.assumed?.length && (
          <div className="nexora-ai-turn-note">
            <IconifyIcon icon="ri:information-line" className="fs-14" />
            Assumed: {message.blocks.assumed.join(', ')}
          </div>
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
