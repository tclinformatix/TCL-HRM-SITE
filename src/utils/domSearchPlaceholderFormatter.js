'use client';

const capitalizeWords = (str) => {
  if (!str || typeof str !== 'string') return str;
  return str
    .replace(/(^|[^\w'’])([a-z])/g, (match, p1, p2) => p1 + p2.toUpperCase())
    .replace(/([a-zA-Z]['’])([A-Z])/g, (match, p1, p2) => p1 + p2.toLowerCase());
};

const formatSearchPlaceholder = (input) => {
  if (!input || (input.tagName !== 'INPUT' && input.tagName !== 'TEXTAREA')) return;

  const currentPlaceholder = input.getAttribute('placeholder') || input.placeholder;
  if (!currentPlaceholder) return;
  if (input.dataset.formattedPlaceholder === currentPlaceholder) return;

  const lower = currentPlaceholder.toLowerCase();
  const inputGroup = input.closest('.input-group');

  let isSearch =
    lower.startsWith('search') ||
    Boolean(input.closest('.search-bar')) ||
    (Boolean(input.closest('.card-header')) && !lower.includes('date') && !lower.startsWith('enter') && !lower.startsWith('select'));

  if (!isSearch && inputGroup) {
    // Query icon attributes/selectors directly without serializing subtree innerHTML.
    isSearch = Boolean(
      inputGroup.querySelector('[data-icon*="magnif"], [icon*="magnif"], svg[class*="magnif"], .bx-search')
    );
  }

  let newPlaceholder = currentPlaceholder;

  if (isSearch) {
    if (inputGroup) {
      if (!inputGroup.classList.contains('input-group-sm')) {
        inputGroup.classList.add('input-group-sm');
      }
      inputGroup.querySelectorAll('.btn').forEach((btn) => {
        if (!btn.classList.contains('btn-sm')) {
          btn.classList.add('btn-sm');
        }
      });
    }

    if (!lower.startsWith('search by') && lower !== 'search' && lower !== 'search...' && lower !== 'search…') {
      newPlaceholder = lower.startsWith('search ')
        ? `Search by ${currentPlaceholder.slice(7)}`
        : `Search by ${currentPlaceholder}`;
    }
  }

  const capitalized = capitalizeWords(newPlaceholder);

  if (input.placeholder !== capitalized) {
    input.placeholder = capitalized;
  }
  input.dataset.formattedPlaceholder = input.placeholder;
};

/**
 * Installs a batched DOM observer that keeps search placeholders consistent and
 * sets hover `title` hints on inputs with placeholders.
 */
export function installSearchPlaceholderFormatter() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  document.querySelectorAll('input, textarea').forEach(formatSearchPlaceholder);

  const pendingNodes = new Set();
  let rafId = null;

  const flushPending = () => {
    rafId = null;
    pendingNodes.forEach((node) => {
      if (!node.isConnected) return;
      if (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
        formatSearchPlaceholder(node);
      } else if (node.querySelectorAll) {
        node.querySelectorAll('input, textarea').forEach(formatSearchPlaceholder);
      }
    });
    pendingNodes.clear();
  };

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        pendingNodes.add(mutation.target);
      } else if (mutation.type === 'childList') {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === 1) {
            pendingNodes.add(node);
          }
        }
      }
    }
    if (pendingNodes.size > 0 && rafId === null) {
      rafId = window.requestAnimationFrame(flushPending);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['placeholder'],
  });

  const handleMouseOver = (e) => {
    const target = e.target;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      const placeholder = target.placeholder;
      if (placeholder) {
        if (!target.title || target.dataset.isPlaceholderTitle === 'true' || target.title === placeholder) {
          target.title = placeholder;
          target.dataset.isPlaceholderTitle = 'true';
        }
      }
    }
  };

  document.addEventListener('mouseover', handleMouseOver);

  return () => {
    observer.disconnect();
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
    pendingNodes.clear();
    document.removeEventListener('mouseover', handleMouseOver);
  };
}
