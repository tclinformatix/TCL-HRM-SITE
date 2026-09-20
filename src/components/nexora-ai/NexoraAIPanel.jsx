'use client';

/**
 * The chat panel.
 *
 * Mounted once at the layout root, outside the page content, so it keeps its
 * conversation across navigation -- losing an in-flight answer because someone
 * clicked a menu item would be the most obvious way to make this feel fragile.
 *
 * It slides rather than appearing, and the transcript stays mounted while
 * closed, so reopening resumes instantly instead of re-fetching.
 */
import { useEffect, useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useNexoraAI } from '@/context/NexoraAIContext';

import Composer from './components/Composer';
import ConversationHistory from './components/ConversationHistory';
import IntroSplash from './components/IntroSplash';
import MessageList from './components/MessageList';

const NexoraAIPanel = () => {
  const {
    isOpen, close,
    hasSeenIntro, dismissIntro,
    conversations, conversationId, messages,
    isLoadingThread, isStreaming, error, clearError,
    pendingFiles, showHistory, setShowHistory,
    openThread, startNewConversation, archive,
    attachFiles, removePendingFile,
    send, stop,
  } = useNexoraAI();

  const [draft, setDraft] = useState('');

  // Escape closes the panel -- but never mid-answer, where it would read as
  // "cancel" and throw away a reply the user is waiting for. The stop button
  // is the way to do that.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !isStreaming) close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isStreaming, close]);

  const handleSend = () => {
    const text = draft;
    setDraft('');
    send(text);
  };

  const showIntro = !hasSeenIntro && messages.length === 0;

  return (
    <>
      {/* Click-away. Rendered only while open so it never intercepts a click
          on the page behind it. */}
      {isOpen && (
        <div
          className="nexora-ai-scrim"
          onClick={() => !isStreaming && close()}
          aria-hidden="true"
        />
      )}

      <aside
        className={`nexora-ai-panel ${isOpen ? 'is-open' : ''}`}
        aria-hidden={!isOpen}
        aria-label="Nexora AI"
      >
        <header className="nexora-ai-header">
          <div className="nexora-ai-header-identity">
            <span className="nexora-ai-header-mark" aria-hidden="true">
              <IconifyIcon icon="ri:sparkling-2-fill" className="fs-16" />
            </span>
            <div>
              <span className="nexora-ai-header-title">Nexora AI</span>
              <span className="nexora-ai-header-subtitle">
                {isStreaming ? 'Thinking…' : 'Ready'}
              </span>
            </div>
          </div>

          <div className="nexora-ai-header-actions">
            <button
              type="button"
              className="nexora-ai-icon-button"
              onClick={() => setShowHistory(!showHistory)}
              title="Conversations"
              aria-label="Conversations"
            >
              <IconifyIcon icon="ri:history-line" className="fs-18" />
            </button>
            <button
              type="button"
              className="nexora-ai-icon-button"
              onClick={startNewConversation}
              title="New conversation"
              aria-label="New conversation"
              disabled={isStreaming}
            >
              <IconifyIcon icon="ri:add-line" className="fs-18" />
            </button>
            <button
              type="button"
              className="nexora-ai-icon-button"
              onClick={close}
              title="Close"
              aria-label="Close Nexora AI"
            >
              <IconifyIcon icon="ri:close-line" className="fs-18" />
            </button>
          </div>
        </header>

        <div className="nexora-ai-body">
          {showHistory && (
            <ConversationHistory
              conversations={conversations}
              activeId={conversationId}
              onOpen={openThread}
              onArchive={archive}
              onClose={() => setShowHistory(false)}
            />
          )}

          {showIntro ? (
            <IntroSplash
              onDismiss={dismissIntro}
              onSuggestion={(text) => {
                setDraft(text);
                dismissIntro();
              }}
            />
          ) : (
            <>
              {isLoadingThread ? (
                <div className="nexora-ai-loading">
                  <IconifyIcon icon="ri:loader-4-line" className="fs-24 nexora-ai-spin" />
                </div>
              ) : (
                <MessageList messages={messages} isStreaming={isStreaming} />
              )}
            </>
          )}

          {error && (
            <div className="nexora-ai-error" role="alert">
              <IconifyIcon icon="ri:error-warning-line" className="fs-16" />
              <span>{error}</span>
              <button
                type="button"
                className="nexora-ai-icon-button"
                onClick={clearError}
                aria-label="Dismiss"
              >
                <IconifyIcon icon="ri:close-line" className="fs-14" />
              </button>
            </div>
          )}
        </div>

        <Composer
          value={draft}
          onChange={setDraft}
          onSend={handleSend}
          onStop={stop}
          onAttach={attachFiles}
          onRemoveFile={removePendingFile}
          files={pendingFiles}
          isStreaming={isStreaming}
        />
      </aside>
    </>
  );
};

export default NexoraAIPanel;
