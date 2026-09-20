'use client';

/**
 * The topbar entry point to Nexora AI.
 *
 * Sits with the other topbar items and borrows their classes so it inherits
 * every hover, focus and dark-mode rule already written for them -- a bespoke
 * button here would be the one thing in the bar that looks slightly wrong
 * after the next theme change.
 *
 * The only thing it does not borrow is the resting state: a quiet gradient and
 * a slow pulse, because this is the one control in the bar that is new and
 * worth noticing. The pulse stops for good once the feature has been opened.
 */
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useNexoraAI } from '@/context/NexoraAIContext';
import { useNexoraAIAccess } from '@/hooks/useNexoraAIAccess';

const NexoraAIButton = () => {
  const { toggle, isOpen, hasSeenIntro } = useNexoraAI();
  const { canUseNexoraAI } = useNexoraAIAccess();

  // Nothing at all, rather than a disabled button: a disabled control
  // advertises a capability the user cannot have and invites them to ask why
  // it does not work.
  if (!canUseNexoraAI) return null;

  return (
    <div className="topbar-item">
      <button
        type="button"
        onClick={toggle}
        className={`topbar-button nexora-ai-trigger ${isOpen ? 'is-active' : ''} ${
          hasSeenIntro ? '' : 'is-new'
        }`}
        title="Nexora AI"
        aria-label="Open Nexora AI"
        aria-expanded={isOpen}
      >
        <IconifyIcon icon="ri:sparkling-2-fill" className="fs-22 nexora-ai-trigger-icon" />
        {!hasSeenIntro && <span className="nexora-ai-trigger-dot" aria-hidden="true" />}
      </button>
    </div>
  );
};

export default NexoraAIButton;
