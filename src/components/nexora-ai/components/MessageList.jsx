'use client';

/**
 * The transcript.
 *
 * Auto-scrolls as tokens arrive, but only when the reader is already at the
 * bottom. Yanking the view down while someone is reading an earlier answer is
 * one of the most irritating things a chat UI can do, so scrolling up pins the
 * view until they come back down -- or until they send something themselves,
 * which brings the view to their new message and the reply to it.
 *
 * Two details that only show up on a phone:
 *
 * The follow-the-tokens scroll is **instant**, not smooth. The container is
 * `scroll-behavior: smooth` so that a jump the user asked for glides, but an
 * animation towards a bottom that moves again with every token never arrives
 * -- it just lags a line or two behind forever, which reads as the app being
 * slow rather than as the text being long.
 *
 * And the keyboard opening is a scroll event nobody dispatched. The visible
 * area halves, the bottom of the transcript goes with it, and the message
 * someone is replying to has to still be the one they can see.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

const AT_BOTTOM_SLACK_PX = 80;

const MessageList = ({ messages, isStreaming, onRespond, onAsk, scrollSignal = 0 }) => {
  const containerRef = useRef(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

  const scrollToBottom = useCallback((behavior) => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    if (!pinnedToBottom) return;
    scrollToBottom('instant');
  }, [messages, pinnedToBottom, scrollToBottom]);

  // The user just sent something or answered a card. That is them asking to
  // see what happens next, so the pin they set by scrolling up is released --
  // otherwise the reply to a question typed from halfway up the thread
  // arrives off-screen and the chat looks like it did nothing.
  useEffect(() => {
    if (!scrollSignal) return;
    setPinnedToBottom(true);
    scrollToBottom('instant');
  }, [scrollSignal, scrollToBottom]);

  // The on-screen keyboard. It resizes what is visible without touching the
  // document, so nothing else here would notice.
  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return undefined;

    const onViewportChange = () => {
      if (pinnedToBottom) scrollToBottom('instant');
    };

    viewport.addEventListener('resize', onViewportChange);
    return () => viewport.removeEventListener('resize', onViewportChange);
  }, [pinnedToBottom, scrollToBottom]);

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
        <MessageBubble
          key={message.id}
          message={message}
          onRespond={onRespond}
          onAsk={onAsk}
          busy={isStreaming}
        />
      ))}
      {awaitingFirstToken && <TypingIndicator />}
      <div className="nexora-ai-messages-end" />
    </div>
  );
};

export default MessageList;
