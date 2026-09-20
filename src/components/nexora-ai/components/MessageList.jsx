'use client';

/**
 * The transcript.
 *
 * Auto-scrolls as tokens arrive, but only when the reader is already at the
 * bottom. Yanking the view down while someone is reading an earlier answer is
 * one of the most irritating things a chat UI can do, so scrolling up pins the
 * view until they come back down.
 */
import { useEffect, useRef, useState } from 'react';

import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

const AT_BOTTOM_SLACK_PX = 80;

const MessageList = ({ messages, isStreaming }) => {
  const containerRef = useRef(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

  useEffect(() => {
    if (!pinnedToBottom) return;
    const container = containerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages, pinnedToBottom]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setPinnedToBottom(distanceFromBottom < AT_BOTTOM_SLACK_PX);
  };

  // The gap between sending and the first token, which on a self-hosted model
  // can run to seconds.
  const awaitingFirstToken =
    isStreaming && !messages.some((message) => message.status === 'streaming' && message.content);

  return (
    <div className="nexora-ai-messages" ref={containerRef} onScroll={handleScroll}>
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
      {awaitingFirstToken && <TypingIndicator />}
      <div className="nexora-ai-messages-end" />
    </div>
  );
};

export default MessageList;
