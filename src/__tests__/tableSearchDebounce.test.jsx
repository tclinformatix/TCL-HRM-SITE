import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: () => <span />,
}));

import TableSearch from '@/components/table/TableSearch';

describe('TableSearch debounce behavior', () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.useRealTimers();
  });

  const renderSearch = (props) => {
    act(() => {
      root.render(<TableSearch {...props} />);
    });
  };

  const changeInputValue = (input, nextVal) => {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    ).set;
    act(() => {
      nativeSetter.call(input, nextVal);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  it('debounces rapid typing and only fires onChange once after debounceMs', () => {
    const onChange = vi.fn();
    renderSearch({ value: '', onChange, debounceMs: 400 });

    const input = container.querySelector('input');
    changeInputValue(input, 'v');
    changeInputValue(input, 'vc');
    changeInputValue(input, 'vcc');
    changeInputValue(input, 'vccg');

    expect(input.value).toBe('vccg');
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(399);
    });
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('vccg');
  });

  it('flushes immediately on Enter and Clear, and cancels stale timers on external reset', () => {
    const onChange = vi.fn();
    renderSearch({ value: '', onChange, debounceMs: 400 });

    const input = container.querySelector('input');
    changeInputValue(input, 'laptop');
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('laptop');

    const clearBtn = container.querySelector('button[aria-label="Clear search"]');
    act(() => {
      clearBtn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith('');

    // External reset cancels any pending debounce timer
    changeInputValue(input, 'stale');
    renderSearch({ value: 'external', onChange, debounceMs: 400 });
    expect(input.value).toBe('external');

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
