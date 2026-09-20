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

  const send = useCallback(async (text) => {
    const content = (text || '').trim();
    const ready = pendingFiles.filter((file) => !file.uploading && file.id);
    if (!content && !ready.length) return;
    if (isStreaming) return;

    let targetId = conversationId;
    if (!targetId) targetId = await startNewConversation();
    if (!targetId) return;

    setError(null);
    setPendingFiles([]);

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
        onEvent: (event, data) => {
          if (event === 'user_message') {
            setMessages((current) =>
              current.map((message) =>
                message.id === provisionalId ? { ...message, id: data.message_id } : message,
              ),
            );
            return;
          }

          if (event === 'start') {
            assistantId = data.message_id;
            setMessages((current) => [
              ...current,
              {
                id: data.message_id,
                role: 'assistant',
                content: '',
                status: 'streaming',
                created_at: new Date().toISOString(),
              },
            ]);
            return;
          }

          if (event === 'delta') {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? { ...message, content: message.content + data.text }
                  : message,
              ),
            );
            return;
          }

          if (event === 'done') {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId ? { ...message, status: 'complete' } : message,
              ),
            );
            return;
          }

          if (event === 'error') {
            setError(data.message);
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? { ...message, status: 'failed', error: data.message }
                  : message,
              ),
            );
          }
        },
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
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      // Refresh the sidebar so a newly titled thread shows its real name.
      listConversations()
        .then((page) => setConversations(page.results || []))
        .catch(() => {});
    }
  }, [conversationId, isStreaming, pendingFiles, startNewConversation]);

  const value = useMemo(() => ({
    isOpen, open, close, toggle,
    hasSeenIntro, dismissIntro,
    conversations, conversationId, messages,
    isLoadingThread, isStreaming, error,
    pendingFiles, showHistory, setShowHistory,
    openThread, startNewConversation, archive, rename,
    attachFiles, removePendingFile,
    send, stop,
    clearError: () => setError(null),
  }), [
    isOpen, open, close, toggle, hasSeenIntro, dismissIntro,
    conversations, conversationId, messages, isLoadingThread, isStreaming,
    error, pendingFiles, showHistory, openThread, startNewConversation,
    archive, rename, attachFiles, removePendingFile, send, stop,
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
