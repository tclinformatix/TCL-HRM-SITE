/**
 * Client for the Nexora AI service.
 *
 * Its own base URL because Nexora AI is a separate microservice, deployed and
 * scaled independently of HRM and ERP -- resolved per call by
 * `getNexoraAiBaseUrl`, so the service is reached at whatever host the app was
 * opened from unless an explicit URL is configured. It authenticates with the
 * same HRM token everything else here uses -- there is no second login.
 *
 * The interesting function is `streamMessage`. It cannot use `EventSource`,
 * the browser's built-in SSE client, for two reasons that are not negotiable:
 * EventSource only issues GETs (so there is nowhere to put the message), and
 * it cannot set an `Authorization` header (so there is nowhere to put the
 * token). So it POSTs with `fetch` and reads the response body as a stream,
 * parsing SSE frames by hand.
 */
import { getNexoraAiBaseUrl } from '@/components/utils/BaseURL';
import { authManager } from '@/utils/secureTokenManager';
import { parseFrame, readErrorMessage } from '@/utils/nexoraAiHelpers';

const apiRoot = () => `${getNexoraAiBaseUrl()}/api/nexora-ai`;

async function authHeaders(extra = {}) {
  const token = await authManager.getValidAccessToken();
  return {
    Authorization: token ? `Bearer ${token}` : '',
    ...extra,
  };
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = await authHeaders(
    body === undefined ? {} : { 'Content-Type': 'application/json' },
  );

  const response = await fetch(`${apiRoot()}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    let detail = 'That request could not be completed. Please try again.';
    try {
      detail = readErrorMessage(await response.json(), detail);
    } catch {
      /* a non-JSON error body is not worth surfacing verbatim */
    }
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

export const listConversations = (signal) =>
  request('/conversations/', { signal });

export const createConversation = () =>
  request('/conversations/', { method: 'POST', body: {} });

export const getConversation = (id, signal) =>
  request(`/conversations/${id}/`, { signal });

export const archiveConversation = (id) =>
  request(`/conversations/${id}/`, { method: 'DELETE' });

/**
 * Rename a thread.
 *
 * PATCH, not PUT: the title is the only part of a conversation anyone gets to
 * write, and the server refuses the rest. It answers with the sidebar row
 * rather than the transcript, so renaming stays the cheapest thing in the
 * panel instead of re-downloading the whole conversation to redraw one line.
 *
 * An empty title is a reset, not an error -- the server hands the thread back
 * to the auto-namer and a new name arrives shortly after.
 */
export const renameConversation = (id, title) =>
  request(`/conversations/${id}/`, { method: 'PATCH', body: { title } });

/**
 * Upload one file. Multipart, so no Content-Type header -- the browser has to
 * set it itself in order to include the multipart boundary.
 */
export async function uploadAttachment(conversationId, file, signal) {
  const form = new FormData();
  form.append('file', file);
  form.append('conversation_id', conversationId);

  const response = await fetch(`${apiRoot()}/attachments/`, {
    method: 'POST',
    headers: await authHeaders(),
    body: form,
    signal,
  });

  if (!response.ok) {
    let detail = 'Upload failed';
    try {
      detail = (await response.json()).error || detail;
    } catch {
      /* ignore */
    }
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

/**
 * A file the user attached, as a Blob.
 *
 * Fetched rather than linked to: the endpoint needs the Authorization header,
 * which a plain `<a href>` cannot carry. The Blob is typed from the row the
 * server already described, not from whatever the response claims.
 */
export async function fetchAttachmentBlob(file, signal) {
  const response = await fetch(`${apiRoot()}/attachments/${file.id}/file/`, {
    headers: await authHeaders(),
    signal,
  });

  if (!response.ok) {
    let detail = 'This file could not be opened. Please try again.';
    try {
      detail = readErrorMessage(await response.json(), detail);
    } catch {
      /* ignore */
    }
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  const bytes = await response.arrayBuffer();
  return new Blob([bytes], { type: file.content_type || 'application/octet-stream' });
}

/**
 * Send a message and stream the reply.
 *
 * Calls `handlers.onEvent(name, data)` for each SSE frame as it arrives. The
 * returned promise settles when the stream ends.
 *
 * `signal` aborts it -- which is what the stop button does. The server treats
 * the disconnect as a cancellation and keeps the partial reply, so pressing
 * stop does not throw away what has already been generated.
 */
export async function streamMessage(
  conversationId,
  { content, attachmentIds = [], signal, onEvent },
) {
  const response = await fetch(`${apiRoot()}/conversations/${conversationId}/stream/`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ content, attachment_ids: attachmentIds }),
    signal,
  });

  if (!response.ok || !response.body) {
    let detail = 'The assistant could not be reached. Please try again.';
    let retryAfter = null;
    try {
      const body = await response.json();
      detail = readErrorMessage(body, detail);
      retryAfter = body.retry_after ?? null;
    } catch {
      /* ignore */
    }
    const error = new Error(detail);
    error.status = response.status;
    // Seconds until this is worth trying again. The body carries it when the
    // service wrote the refusal; the header carries it when DRF did.
    error.retryAfter = retryAfter ?? readRetryAfter(response);
    throw error;
  }

  await consumeStream(response, onEvent);
}

/**
 * Answer a card the assistant raised, and stream what happens next.
 *
 * The request carries an option id and whatever fields the card declared --
 * and nothing else. It cannot name a tool, an employee or a date, because the
 * server holds what the action is and the wire format has no slot for it. That
 * is deliberate: a click picks one of the choices it was offered, and that is
 * the whole of what it can say.
 *
 * `idempotencyKey` is generated per click rather than per card, so a retry of
 * the same click replays while a genuine second click on a still-open card is
 * a new one. Without it a dropped connection mid-approval becomes two
 * approvals.
 */
export async function respondToInteraction(
  conversationId,
  interactionId,
  { optionId, values = {}, idempotencyKey, signal, onEvent },
) {
  const response = await fetch(
    `${apiRoot()}/conversations/${conversationId}/interactions/${interactionId}/respond/`,
    {
      method: 'POST',
      headers: await authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        option_id: optionId,
        values,
        idempotency_key: idempotencyKey,
      }),
      signal,
    },
  );

  if (!response.ok) {
    let detail = 'That could not be completed, and nothing was changed. Please try again.';
    try {
      detail = readErrorMessage(await response.json(), detail);
    } catch {
      /* ignore */
    }
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  // A replayed idempotency key is answered from the stored row as plain JSON
  // rather than as a stream -- there is nothing left to narrate.
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream') || !response.body) {
    const body = await response.json().catch(() => ({}));
    onEvent('interaction_resolved', {
      interaction_id: interactionId,
      status: body.status || 'answered',
      replayed: Boolean(body.replayed),
    });
    return;
  }

  await consumeStream(response, onEvent);
}

/**
 * Read an SSE body and hand each frame to `onEvent`.
 *
 * Shared by both streaming calls. The buffering is the part worth keeping
 * together: a frame can be split across two network chunks, so anything after
 * the last complete frame is carried forward rather than parsed as-is.
 */
async function consumeStream(response, onEvent) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split('\n\n');
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        const parsed = parseFrame(frame);
        if (parsed) onEvent(parsed.event, parsed.data);
      }
    }
  } finally {
    // Releasing matters on abort: without it the connection can stay half-open
    // until the tab is closed.
    reader.releaseLock();
  }
}



/**
 * `Retry-After`, in seconds, or null.
 *
 * Both throttles in front of the assistant set it -- this service's own, on
 * the streaming endpoint, and DRF's on the REST ones -- so a caller does not
 * need to know which one refused it.
 */
function readRetryAfter(response) {
  const raw = response.headers?.get?.('Retry-After');
  if (!raw) return null;
  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

// ---------------------------------------------------------------------------
// Reading a BOQ out of an attached document
//
// Polling rather than streaming, and that is the right shape here rather than
// a shortcut. An 18-page scan takes minutes, so there is nothing to stream --
// the interesting events are one per page, seconds apart. A poll also survives
// what a stream does not: the panel being closed and reopened, a reload, or
// the user walking away and coming back, all of which happen over minutes and
// none of which should cost the document.
// ---------------------------------------------------------------------------

export const getBoqExtractionStatus = (id, signal) =>
  request(`/boq-extractions/${id}/status/`, { signal });

export const getBoqExtraction = (id, signal) =>
  request(`/boq-extractions/${id}/`, { signal });

export const discardBoqExtraction = (id) =>
  request(`/boq-extractions/${id}/`, { method: 'DELETE' });

/**
 * Where these line items go: the projects, or one project's works.
 *
 * Called twice, because the question is asked in two steps. Without `project`
 * it lists the company's projects; with one it lists that project's works,
 * each carrying the BOQ it already has or `null` when it has none — which is
 * the normal case, since importing a BOQ document is what creates the BOQ.
 *
 * ERP's own lists, scoped server-side by the company stored on the extraction.
 * Nothing about which company is asked of the browser -- see the view's
 * docstring, where that is the whole point.
 */
export const getBoqExtractionTargets = (id, project, signal) =>
  request(
    `/boq-extractions/${id}/targets/${project ? `?project=${encodeURIComponent(project)}` : ''}`,
    { signal },
  );

/**
 * Send the approved rows to ERP.
 *
 * `rows` is what the person left in the table, edits included. It is a
 * proposal: the server re-runs the arithmetic check over it and ERP validates
 * every row again afterwards, so an edit changes what is offered and never
 * what is trusted. The company is not sent at all: the server uses the one it
 * stored when the read started.
 */
export const commitBoqExtraction = (
  id, { projectCode, projectWorkId, boqTitle, rows, includeFlagged = false },
) =>
  request(`/boq-extractions/${id}/commit/`, {
    method: 'POST',
    body: {
      // The work, not the BOQ: the server finds the BOQ that work already has
      // or creates one. A BOQ code from here could point at another project.
      project_code: projectCode,
      project_work_id: projectWorkId,
      boq_title: boqTitle,
      rows,
      include_flagged: includeFlagged,
    },
  });
