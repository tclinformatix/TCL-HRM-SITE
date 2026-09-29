'use client';

/**
 * Shown between sending and the first token.
 *
 * That gap is the whole reason it exists: on a self-hosted model it can run to
 * several seconds while the model loads and reads the prompt, and an empty
 * panel during it reads as a failure.
 */
const TypingIndicator = () => (
  <div className="nexora-ai-typing" role="status" aria-label="Nexora AI is thinking">
    <span />
    <span />
    <span />
  </div>
);

export default TypingIndicator;
