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
 *
 * On a phone it is the whole screen, which makes the visible viewport the
 * thing that matters: see `useVisualViewportBounds` for why `100vh` puts the
 * composer under the keyboard and what is used instead.
 *
 * On a wide screen it *docks*: the `nexora-ai-docked` class on <body> makes the
 * topbar and page content give up a column, and the assistant sits beside the
 * app rather than over it. Nothing is blocked and nothing is dimmed -- the user
 * keeps navigating with it open. Below the breakpoint, where shrinking the app
 * would leave an unusable sliver, the same markup falls back to an overlay with
 * a scrim. Which of the two applies is decided entirely in CSS, so there is no
 * resize listener here and no width for JavaScript to get out of step with.
 */
import { useEffect, useRef, useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useNexoraAI } from '@/context/NexoraAIContext';
import { useNexoraAIAccess } from '@/hooks/useNexoraAIAccess';
import { useNexoraAiWidth } from '@/hooks/useNexoraAiWidth';
import { useVisualViewportBounds } from '@/hooks/useVisualViewportBounds';

import Composer from './components/Composer';
import ConversationHistory from './components/ConversationHistory';
import IntroSplash from './components/IntroSplash';
import MessageList from './components/MessageList';

/**
 * "You can try again in 24s", ticking down.
 *
 * The number is the point. Both ceilings in front of the assistant -- this
 * person's own send rate, and the model provider's quota -- refuse with a
 * concrete wait, and the two are wildly different lengths: seconds for the
 * first, sometimes most of a day for the second. Collapsing both into "try
 * again later" leaves somebody either giving up on a wait they could have sat
 * through, or refreshing for hours at something that will not clear today.
 *
 * Renders nothing once the wait is over, so the banner stops contradicting a
 * composer that has just come back to life.
 */
const RetryCountdown = ({ until }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!until) return undefined;
    // A second is the resolution the text is written at; anything finer
    // re-renders for no visible change.
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [until]);

  if (!until) return null;
  const left = Math.ceil((until - now) / 1000);
  if (left <= 0) return null;

  return (
    <span className="nexora-ai-error-wait">
      {' '}You can try again in {formatWait(left)}.
    </span>
  );
};

/** Seconds as something worth reading: `45s`, `3m 05s`, `2h 10m`. */
function formatWait(seconds) {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
  }
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

const NexoraAIPanel = () => {
  const {
    isOpen, close,
    hasSeenIntro, dismissIntro,
    conversations, conversationId, messages,
    isLoadingThread, isStreaming, error, retryAt, clearError,
    pendingFiles, showHistory, setShowHistory,
    openThread, startNewConversation, archive, rename,
    attachFiles, removePendingFile,
    send, stop, respondTo, scrollSignal,
  } = useNexoraAI();

  const { canUseNexoraAI } = useNexoraAIAccess();

  const [draft, setDraft] = useState('');
  const panelRef = useRef(null);

  // On a phone the panel is the whole screen, and `100vh` is not the height of
  // a phone screen -- least of all with a keyboard open over it. This measures
  // what is actually visible and hands it to the stylesheet; see the hook for
  // why `dvh` alone is not enough on iOS.
  useVisualViewportBounds(panelRef, isOpen);

  // Drag the left edge to make it wider, and the app narrows to match. The
  // cards in the transcript are tables; 320px is the right default and the
  // wrong ceiling. See the hook for what sets the limits.
  //
  // Off on phones, where the panel is the whole screen and there is nothing to
  // drag it away from — the media query at 575.98px in `_nexora-ai.scss` pins
  // it to 100% regardless, so a handle there would be a control that does
  // nothing.
  const [resizable, setResizable] = useState(false);
  useEffect(() => {
    const check = () => setResizable(window.innerWidth >= 576);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  const size = useNexoraAiWidth(resizable && isOpen);

  // While dragging, the panel must track the pointer rather than easing
  // towards it — and so must the page content, which animates its own
  // margin. One class on <body>, because they are siblings.
  useEffect(() => {
    document.body.classList.toggle('nexora-ai-resizing', size.dragging);
    return () => document.body.classList.remove('nexora-ai-resizing');
  }, [size.dragging]);

  // Drives the docking rules in _nexora-ai.scss. Set on <body> rather than on
  // a wrapper because the topbar and the page content are siblings, and both
  // have to move together.
  //
  // `nexora-ai-open` is the same signal without the claim about docking: below
  // the dock breakpoint the panel covers the app rather than sitting beside
  // it, and that is where the page behind has to stop scrolling under it.
  useEffect(() => {
    const { body } = document;
    body.classList.toggle('nexora-ai-docked', isOpen);
    body.classList.toggle('nexora-ai-open', isOpen);
    // Removed on unmount too: a class left behind on a route change would keep
    // the app permanently narrowed with nothing in the gap.
    return () => {
      body.classList.remove('nexora-ai-docked');
      body.classList.remove('nexora-ai-open');
    };
  }, [isOpen]);

  // Escape closes the panel, with two exceptions. Not mid-answer, where it
  // would read as "cancel" and throw away a reply the user is waiting for --
  // the stop button is the way to do that. And not while they are typing in
  // the composer, where Escape means "clear this field", and closing the panel
  // out from under a half-written question is the last thing anyone wants.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || isStreaming) return;
      const active = document.activeElement;
      if (active && active.closest?.('.nexora-ai-composer')) return;
      close();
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

  // After the hooks, never before: returning early above them would change the
  // hook order between renders the moment the permission map arrives.
  if (!canUseNexoraAI) return null;

  return (
    <>
      {/* Click-away, for overlay mode only -- CSS hides it once the panel
          docks, since a docked panel covers nothing. Rendered only while open
          so it never intercepts a click on the page behind it. */}
      {isOpen && (
        <div
          className="nexora-ai-scrim"
          onClick={() => !isStreaming && close()}
          aria-hidden="true"
        />
      )}

      <aside
        ref={panelRef}
        className={`nexora-ai-panel ${isOpen ? 'is-open' : ''}`}
        aria-hidden={!isOpen}
        aria-label="Nexora AI"
      >
        {/* A `separator`, not decoration: it is operable, so it is announced
            and it takes arrow keys (Home resets). Double-click also resets,
            which is what a split pane does everywhere else. */}
        {resizable && (
          <div
            className={`nexora-ai-resizer ${size.dragging ? 'is-dragging' : ''}`}
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize the assistant panel"
            tabIndex={0}
            onPointerDown={size.onPointerDown}
            onKeyDown={size.onKeyDown}
            onDoubleClick={size.reset}
            title="Drag to resize · double-click to reset"
          />
        )}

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
              onRename={rename}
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
                <MessageList
                  messages={messages}
                  isStreaming={isStreaming}
                  onRespond={respondTo}
                  scrollSignal={scrollSignal}
                  // A panel affordance that needs the assistant to act sends
                  // the sentence a person would have typed, so the reply is
                  // an ordinary turn with an ordinary confirmation card —
                  // the browser never names a tool.
                  onAsk={send}
                />
              )}
            </>
          )}

          {error && (
            <div className="nexora-ai-error" role="alert">
              <IconifyIcon icon="ri:error-warning-line" className="fs-16" />
              <span>
                {error}
                <RetryCountdown until={retryAt} />
              </span>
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
          waiting={!!retryAt && retryAt > Date.now()}
        />
      </aside>
    </>
  );
};

export default NexoraAIPanel;
