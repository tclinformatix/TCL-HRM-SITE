'use client';

/**
 * What a first-time user sees.
 *
 * Shown once, then never again -- the flag lives in localStorage, so it is per
 * browser. Its job is to answer "what is this and what can I ask it", because
 * a blank chat box with a cursor answers neither.
 */
import Image from 'next/image';

import logoSm from '@/assets/images/logo-sm.png';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const SUGGESTIONS = [
  { icon: 'ri:calendar-check-line', text: 'How many leave days do I have left?' },
  { icon: 'ri:file-list-3-line', text: 'Summarise this document for me' },
  { icon: 'ri:time-line', text: 'What are my attendance hours this month?' },
];

const IntroSplash = ({ onDismiss, onSuggestion }) => (
  <div className="nexora-ai-intro">
    <div className="nexora-ai-intro-badge">
      <span className="nexora-ai-intro-glow" aria-hidden="true" />
      <Image src={logoSm} alt="Nexora" width={44} height={44} priority />
    </div>

    <h5 className="nexora-ai-intro-title">Meet Nexora AI</h5>
    <p className="nexora-ai-intro-text">
      Your assistant inside Nexora. Ask about your leave, attendance, payroll or
      the documents you work with &mdash; in plain language.
    </p>

    <div className="nexora-ai-intro-suggestions">
      {SUGGESTIONS.map((suggestion) => (
        <button
          key={suggestion.text}
          type="button"
          className="nexora-ai-suggestion"
          onClick={() => {
            onDismiss();
            onSuggestion(suggestion.text);
          }}
        >
          <IconifyIcon icon={suggestion.icon} className="fs-16" />
          <span>{suggestion.text}</span>
        </button>
      ))}
    </div>

    <p className="nexora-ai-intro-note">
      Nexora AI can make mistakes. It always asks before changing anything.
    </p>

    {/* Rightmost, because it is the forward action. */}
    <div className="d-flex justify-content-end">
      <button type="button" className="btn btn-sm btn-primary" onClick={onDismiss}>
        Get started
      </button>
    </div>
  </div>
);

export default IntroSplash;
