'use client';

/**
 * State for the Nexora AI panel.
 *
 * In a context rather than in the panel component because the trigger lives in
 * the topbar and the panel lives at the layout root: they are siblings, not
 * parent and child. It also means the panel keeps its conversation when the
 * user navigates between pages -- closing and reopening it mid-answer would be
 * the obvious way to make this feel broken.
 *
 * The conversation list is loaded lazily, on first open. Nobody should pay for
 * this feature on every page load if they never click the button.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import {
  archiveConversation,
  createConversation,
  getConversation,
  listConversations,
  renameConversation,
  respondToInteraction,
  streamMessage,
  uploadAttachment,
} from '@/utils/nexoraAiApi';

const NexoraAIContext = createContext(null);

const LAST_CONVERSATION_KEY = 'nexora_ai_last_conversation';
const INTRO_SEEN_KEY = 'nexora_ai_intro_seen';

export function NexoraAIProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasSeenIntro, setHasSeenIntro] = useState(true);

  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [isLoadingThread, setIsLoadingThread] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  // When the assistant will accept another message, as an epoch millisecond,
  // or null. Set from whichever ceiling refused us -- this service's own
  // per-person throttle, or the model provider's. The panel counts down from
  // it and the composer stays shut until it passes, because a send that is
  // certain to be refused is worse than a disabled button: it costs a
  // round trip and teaches the user the assistant is simply broken.
  const [retryAt, setRetryAt] = useState(null);

  const holdOff = useCallback((seconds) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    setRetryAt(Date.now() + seconds * 1000);
  }, []);

  const [pendingFiles, setPendingFiles] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  // Held in a ref, not state: the stop button must reach the *current*
  // controller, and a re-render is not wanted when it changes.
  const abortRef = useRef(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    try {
      setHasSeenIntro(window.localStorage.getItem(INTRO_SEEN_KEY) === '1');
    } catch {
      // Private browsing, or storage disabled. Showing the intro again is a
      // far better failure than crashing the panel.
    }
  }, []);

  const dismissIntro = useCallback(() => {
    setHasSeenIntro(true);
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
  }, []);

  const rememberConversation = useCallback((id) => {
    try {
      if (id) window.localStorage.setItem(LAST_CONVERSATION_KEY, id);
      else window.localStorage.removeItem(LAST_CONVERSATION_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const openThread = useCallback(async (id) => {
    setIsLoadingThread(true);
    setError(null);
    try {
      const thread = await getConversation(id);
      setConversationId(thread.id);
      setMessages(thread.messages || []);
      rememberConversation(thread.id);
      setShowHistory(false);
    } catch (err) {
      // A remembered conversation that has since been purged is not an error
      // worth showing; it just means starting fresh.
      if (err.status === 404) {
        rememberConversation(null);
        setConversationId(null);
        setMessages([]);
      } else {
        setError(err.message);
      }
    } finally {
      setIsLoadingThread(false);
    }
  }, [rememberConversation]);

  /** Load the sidebar and resume the last thread. Runs once per session. */
  const bootstrap = useCallback(async () => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    try {
      const page = await listConversations();
      const rows = page.results || [];
      setConversations(rows);

      let remembered = null;
      try {
        remembered = window.localStorage.getItem(LAST_CONVERSATION_KEY);
      } catch {
        /* ignore */
      }

      // Prefer the thread they were last in; otherwise the most recent one.
      // Only fall back to a blank panel when there is genuinely nothing.
      const resume = rows.find((row) => row.id === remembered) || rows[0];
      if (resume) await openThread(resume.id);
    } catch (err) {
      setError(err.message);
    }
  }, [openThread]);

  const open = useCallback(() => {
    setIsOpen(true);
    bootstrap();
  }, [bootstrap]);

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => (isOpen ? close() : open()), [isOpen, open, close]);

  const startNewConversation = useCallback(async () => {
    setError(null);
    try {
      const conversation = await createConversation();
      setConversations((current) => [conversation, ...current]);
      setConversationId(conversation.id);
      setMessages([]);
      setPendingFiles([]);
      rememberConversation(conversation.id);
      setShowHistory(false);
      return conversation.id;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, [rememberConversation]);

  const archive = useCallback(async (id) => {
    try {
      await archiveConversation(id);
      setConversations((current) => current.filter((row) => row.id !== id));
      if (id === conversationId) {
        setConversationId(null);
        setMessages([]);
        rememberConversation(null);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [conversationId, rememberConversation]);

  /**
   * Rename a thread.
   *
   * The row changes before the request goes out, because renaming something
   * you just typed a name for should not have a visible delay. If the server
   * refuses it, the old name comes back -- kept here rather than re-fetched,
   * so a failed rename does not also cost a round trip to undo.
   */
  const rename = useCallback(async (id, title) => {
    let previous = null;
    setConversations((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        previous = row;
        return { ...row, title, title_source: 'user' };
      }),
    );

    try {
      const updated = await renameConversation(id, title);
      setConversations((current) =>
        current.map((row) => (row.id === id ? { ...row, ...updated } : row)),
      );
    } catch (err) {
      if (previous) {
        setConversations((current) =>
          current.map((row) => (row.id === id ? previous : row)),
        );
      }
      setError(err.message);
    }
  }, []);

  const attachFiles = useCallback(async (files) => {
    let targetId = conversationId;
    if (!targetId) targetId = await startNewConversation();
    if (!targetId) return;

    for (const file of files) {
      // A placeholder appears immediately so a slow upload still looks like
      // something is happening.
      const placeholder = {
        localId: `${file.name}-${Date.now()}-${Math.random()}`,
        original_name: file.name,
        size_bytes: file.size,
        uploading: true,
      };
      setPendingFiles((current) => [...current, placeholder]);

      try {
        const uploaded = await uploadAttachment(targetId, file);
        setPendingFiles((current) =>
          current.map((entry) =>
            entry.localId === placeholder.localId ? { ...uploaded, localId: entry.localId } : entry,
          ),
        );
      } catch (err) {
        setPendingFiles((current) =>
          current.filter((entry) => entry.localId !== placeholder.localId),
        );
        setError(err.message);
      }
    }
  }, [conversationId, startNewConversation]);

  const removePendingFile = useCallback((localId) => {
    setPendingFiles((current) => current.filter((entry) => entry.localId !== localId));
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  /**
   * The SSE handler both streaming calls share.
   *
   * `send` and `respondToInteraction` produce the same kinds of frame -- an
   * assistant bubble that fills with text, and now cards and links alongside
   * it. Keeping one handler is what stops the two paths from slowly disagreeing
   * about what a message looks like.
   */
  const handleStreamEvent = useCallback((event, data, ctx) => {
    if (event === 'user_message') {
      setMessages((current) =>
        current.map((message) =>
          message.id === ctx.provisionalId ? { ...message, id: data.message_id } : message,
        ),
      );
      return;
    }

    if (event === 'start') {
      ctx.setAssistantId(data.message_id);
      setMessages((current) => [
        ...current,
        {
          id: data.message_id,
          role: 'assistant',
          content: '',
          status: 'streaming',
          interactions: [],
          blocks: null,
          created_at: new Date().toISOString(),
        },
      ]);
      return;
    }

    if (event === 'delta') {
      setMessages((current) =>
        current.map((message) =>
          message.id === ctx.assistantId()
            ? { ...message, content: message.content + data.text }
            : message,
        ),
      );
      return;
    }

    if (event === 'interaction') {
      // A card arrives once the sentence introducing it has finished
      // streaming -- the server holds it back for that, so the reader has the
      // question before the buttons. Attached to the assistant bubble rather
      // than kept separately, so it scrolls, wraps and reloads with the reply
      // it belongs to -- and so a reopened thread renders from the same shape.
      setMessages((current) =>
        current.map((message) =>
          message.id === ctx.assistantId()
            ? {
                ...message,
                interactions: [
                  ...(message.interactions || []).filter((card) => card.id !== data.id),
                  { id: data.id, kind: data.kind, payload: data, status: 'pending', is_open: true },
                ],
              }
            : message,
        ),
      );
      return;
    }

    if (event === 'interaction_resolved') {
      // Settle it wherever it is in the thread -- the card being answered
      // belongs to an *earlier* bubble than the one now being written.
      setMessages((current) =>
        current.map((message) => {
          const cards = message.interactions || [];
          if (!cards.some((card) => card.id === data.interaction_id)) return message;
          return {
            ...message,
            interactions: cards.map((card) =>
              card.id === data.interaction_id
                ? {
                    ...card,
                    status: data.status,
                    // Whether it actually happened. `status` says only that
                    // the card was answered, which a refused write is too.
                    outcome: data.outcome || card.outcome,
                    is_open: false,
                  }
                : card,
            ),
          };
        }),
      );
      return;
    }

    // The tool's own formatted answer, shown as data rather than relayed
    // through the model's sentence. Same merge as references below.
    if (event === 'findings') {
      setMessages((current) =>
        current.map((message) =>
          message.id === ctx.assistantId()
            ? { ...message, blocks: { ...(message.blocks || {}), findings: data.items } }
            : message,
        ),
      );
      return;
    }

    if (event === 'references') {
      setMessages((current) =>
        current.map((message) =>
          message.id === ctx.assistantId()
            ? { ...message, blocks: { ...(message.blocks || {}), references: data.items } }
            : message,
        ),
      );
      return;
    }

    if (event === 'done') {
      setMessages((current) =>
        current.map((message) =>
          message.id === ctx.assistantId() ? { ...message, status: 'complete' } : message,
        ),
      );
      return;
    }

    if (event === 'error') {
      // The banner is for a failure with nowhere else to go. When there is an
      // assistant turn to pin it to, the note under that turn says it once, in
      // the place it happened, and survives scrolling -- three renderings of
      // one error (empty bubble, note, banner) was the panel shouting.
      //
      // A wait is the exception: the countdown and the shut composer belong
      // together at the bottom of the panel, not halfway up the thread.
      if (!ctx.assistantId() || data.retry_after) setError(data.message);
      holdOff(data.retry_after);
      setMessages((current) =>
        current.map((message) =>
          message.id === ctx.assistantId()
            ? { ...message, status: 'failed', error: data.message }
            : message,
        ),
      );
    }
  }, []);

  const send = useCallback(async (text) => {
    const content = (text || '').trim();
    const ready = pendingFiles.filter((file) => !file.uploading && file.id);
    if (!content && !ready.length) return;
    if (isStreaming) return;
    // Still inside a window something already refused. Nothing is sent: the
    // banner is already telling them when they can.
    if (retryAt && Date.now() < retryAt) return;

    let targetId = conversationId;
    if (!targetId) targetId = await startNewConversation();
    if (!targetId) return;

    setError(null);
    setPendingFiles([]);
    setRetryAt(null);

    // The user's own bubble appears at once. Its id is provisional until the
    // server's `user_message` frame arrives with the real one.
    const provisionalId = `local-${Date.now()}`;
    setMessages((current) => [
      ...current,
      {
        id: provisionalId,
        role: 'user',
        content,
        status: 'complete',
        attachments: ready,
        created_at: new Date().toISOString(),
      },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    let assistantId = null;

    try {
      await streamMessage(targetId, {
        content,
        attachmentIds: ready.map((file) => file.id),
        signal: controller.signal,
        onEvent: (event, data) => handleStreamEvent(event, data, {
          provisionalId,
          assistantId: () => assistantId,
          setAssistantId: (id) => { assistantId = id; },
        }),
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        // Stop was pressed. The partial text stays on screen, and the server
        // has kept it too.
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId ? { ...message, status: 'cancelled' } : message,
          ),
        );
      } else {
        setError(err.message);
        // A refusal that never reached the model: our own per-person throttle,
        // or the provider's, answered before the stream began.
        holdOff(err.retryAfter);
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      // Refresh the sidebar so a newly titled thread shows its real name.
      listConversations()
        .then((page) => setConversations(page.results || []))
        .catch(() => {});
    }
  }, [conversationId, isStreaming, pendingFiles, retryAt, startNewConversation,
      handleStreamEvent, holdOff]);

  /**
   * Answer a card.
   *
   * Reads like `send`, and differs in one way that matters: the card is marked
   * closed *before* the request goes out. A confirmation button that stays live
   * while the write is in flight is a button somebody presses twice, and the
   * second press is a second approval.
   */
  const respondTo = useCallback(async (interactionId, optionId, values = {}) => {
    if (!conversationId || isStreaming) return;

    setError(null);
    setMessages((current) =>
      current.map((message) => {
        const cards = message.interactions || [];
        if (!cards.some((card) => card.id === interactionId)) return message;
        return {
          ...message,
          interactions: cards.map((card) =>
            card.id === interactionId ? { ...card, is_open: false, status: 'sending' } : card,
          ),
        };
      }),
    );

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    let assistantId = null;

    try {
      await respondToInteraction(conversationId, interactionId, {
        optionId,
        values,
        // Per click, not per card: a retry of this click replays, while a
        // genuine second click on a still-open card is a new request.
        idempotencyKey: `${interactionId}-${optionId}-${Date.now()}`,
        signal: controller.signal,
        onEvent: (event, data) => handleStreamEvent(event, data, {
          provisionalId: null,
          assistantId: () => assistantId,
          setAssistantId: (id) => { assistantId = id; },
        }),
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
        holdOff(err.retryAfter);
        // Reopened, because the request never landed -- the action did not
        // happen and the user should be able to try again. A card left closed
        // here would strand them with no way to finish what they started.
        setMessages((current) =>
          current.map((message) => {
            const cards = message.interactions || [];
            if (!cards.some((card) => card.id === interactionId)) return message;
            return {
              ...message,
              interactions: cards.map((card) =>
                card.id === interactionId
                  ? { ...card, is_open: true, status: 'pending' }
                  : card,
              ),
            };
          }),
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  }, [conversationId, isStreaming, handleStreamEvent]);

  const value = useMemo(() => ({
    isOpen, open, close, toggle,
    hasSeenIntro, dismissIntro,
    conversations, conversationId, messages,
    isLoadingThread, isStreaming, error, retryAt,
    pendingFiles, showHistory, setShowHistory,
    openThread, startNewConversation, archive, rename,
    attachFiles, removePendingFile,
    send, stop, respondTo,
    clearError: () => { setError(null); setRetryAt(null); },
  }), [
    isOpen, open, close, toggle, hasSeenIntro, dismissIntro,
    conversations, conversationId, messages, isLoadingThread, isStreaming,
    error, retryAt, pendingFiles, showHistory, openThread, startNewConversation,
    archive, rename, attachFiles, removePendingFile, send, stop, respondTo,
  ]);

  return <NexoraAIContext.Provider value={value}>{children}</NexoraAIContext.Provider>;
}

export function useNexoraAI() {
  const context = useContext(NexoraAIContext);
  if (!context) {
    throw new Error('useNexoraAI must be used inside a NexoraAIProvider');
  }
  return context;
}
