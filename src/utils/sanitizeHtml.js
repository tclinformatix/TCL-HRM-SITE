/**
 * Clean stored rich text (e.g. terms & conditions written in the editor)
 * before it is rendered with dangerouslySetInnerHTML.
 *
 * Whatever a user typed into a rich-text field is shown to everyone who opens
 * the record. Unsanitized, a `<img onerror=...>` or `<script>` there runs with
 * the viewer's session. DOMPurify keeps the formatting and drops the rest.
 */
import DOMPurify from 'dompurify'

const OPTIONS = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'object', 'embed'],
  FORBID_ATTR: ['style'],
}

export const sanitizeHtml = (html) => {
  if (!html) return ''
  // DOMPurify needs a DOM; on the server render nothing and let the client fill it in.
  if (typeof window === 'undefined') return ''
  return DOMPurify.sanitize(String(html), OPTIONS)
}

export default sanitizeHtml
