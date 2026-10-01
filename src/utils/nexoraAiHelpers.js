/**
 * The small decisions of the Nexora AI panel, kept free of React and `fetch`
 * so each can be tested on its own.
 */

/** Labels that describe a message rather than a field, so are not repeated. */
const UNLABELLED = new Set(['non_field_errors', 'detail', 'error', 'message', '__all__']);

function collect(value, label, parts) {
  if (value === null || value === undefined || value === '') return;
  if (Array.isArray(value)) {
    value.forEach((inner) => collect(inner, label, parts));
    return;
  }
  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, inner]) => {
      collect(inner, UNLABELLED.has(key) ? '' : key.replace(/_/g, ' '), parts);
    });
    return;
  }
  const text = String(value).trim();
  if (text) parts.push(label ? `${label}: ${text}` : text);
}

/**
 * What a refused request said, as a sentence a person can read.
 *
 * The services answer in more than one shape: `{error}`, DRF's `{detail}`,
 * `{message}`, or a serializer's `{field: [reasons]}`. Reading only `error`
 * is how "That could not be completed (400)" reached users while the body
 * said exactly what was wrong. A status code is never shown: it tells the
 * reader nothing they can act on.
 */
export function readErrorMessage(body, fallback) {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    for (const key of ['error', 'detail', 'message']) {
      if (typeof body[key] === 'string' && body[key].trim()) return body[key].trim();
    }
  }
  const parts = [];
  collect(body, '', parts);
  return parts.length ? parts.join('; ').slice(0, 400) : fallback;
}

/**
 * A key for one click.
 *
 * Opaque and fixed-length on purpose. It used to be built from the card id,
 * the option id and a timestamp, which outgrew the server's column for any
 * option id longer than `decline` -- `cancel_request`, `approve_selected`, a
 * BOQ line code -- and every one of those clicks was refused.
 */
export function newIdempotencyKey() {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Which conversation to show when the panel first opens, or `null` for a new
 * chat.
 *
 * `remembered` is the thread this browser was last in *during this sign-in* --
 * it is cleared on sign-in and sign-out. So after logging in there is nothing
 * remembered and the panel opens on a new chat; reloading the page mid-session
 * returns to the thread in progress. It never falls back to "the most recent
 * thread", which is what used to reopen yesterday's conversation.
 */
export function conversationToOpen(rows, remembered) {
  if (!remembered) return null;
  const match = (rows || []).find((row) => row.id === remembered);
  return match ? match.id : null;
}

/**
 * BOQ rows as they will be sent, each carrying its work breakdown.
 *
 * A row's own choice wins; otherwise the "apply to all" default; otherwise
 * whatever the row already carried. Every BOQ line needs a work type and work
 * breakdown -- the BOQ screen will not save one without -- so the import
 * screen holds rows back until each has one.
 */
export function withWorkBreakdowns(rows, keyOf, chosen = {}, fallback = '') {
  return (rows || []).map((row, index) => ({
    ...row,
    work_breakdown_code:
      chosen[keyOf(row, index)] || fallback || row.work_breakdown_code || '',
  }));
}

/** How many of these rows still have no work breakdown. */
export function missingWorkBreakdowns(rows) {
  return (rows || []).filter((row) => !String(row.work_breakdown_code || '').trim()).length;
}

/** One SSE frame as `{event, data}`, or `null` if it carries no JSON. */
export function parseFrame(frame) {
  let event = 'message';
  const dataLines = [];

  for (const line of frame.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
  }

  if (!dataLines.length) return null;
  try {
    return { event, data: JSON.parse(dataLines.join('\n')) };
  } catch {
    return null;
  }
}

/**
 * The findings worth rendering under a reply.
 *
 * A result with `display` rows is a table. One marked `show: false` was
 * relayed in full by the assistant's own sentence, so showing it again would
 * be the same answer twice. Messages stored before `show` existed keep their
 * text.
 */
export function visibleFindings(items) {
  return (items || []).flatMap((finding) => {
    if (!finding || finding.show === false) return [];
    if (finding.display?.rows?.length) return [finding];
    const text = String(finding.text || '').trim();
    return text ? [{ tool: finding.tool, text }] : [];
  });
}

// What the app can show in its own page. Everything else is downloaded.
// Deliberately short: these are bytes a user uploaded, and nothing here can
// run script -- no HTML, no SVG.
const VIEWABLE = {
  'application/pdf': 'pdf',
  'image/png': 'image',
  'image/jpeg': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
  'text/plain': 'text',
  'text/csv': 'text',
  'text/markdown': 'text',
};

/** How a file can be previewed: `'pdf'`, `'image'`, `'text'`, or `null` for download only. */
export function attachmentViewKind(file) {
  const type = String(file?.content_type || '').split(';')[0].trim().toLowerCase();
  return VIEWABLE[type] || null;
}
