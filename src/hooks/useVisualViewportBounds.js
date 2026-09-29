'use client';

/**
 * Keep a fixed-position element inside the part of the screen you can see.
 *
 * `100vh` is not the visible height on a phone and never has been. It is the
 * height the viewport would have with the browser chrome hidden, so a
 * full-height fixed panel is already taller than the screen before anything
 * happens -- and whatever sits at its bottom edge, which for a chat panel is
 * the thing you type into, is below the fold.
 *
 * `100dvh` fixes that much, and on Android it also shrinks when the on-screen
 * keyboard opens. On iOS it does not: the keyboard covers the page rather than
 * resizing it, `dvh` does not move, and the composer ends up underneath the
 * keyboard at exactly the moment someone is typing into it. The only thing
 * that reports the truth there is `visualViewport`.
 *
 * So this writes the real visible box onto the element as two custom
 * properties, and CSS decides whether to use them:
 *
 *     --nexora-ai-viewport-height   what you can actually see
 *     --nexora-ai-viewport-top      how far down the page that starts
 *
 * `offsetTop` matters as much as the height. When iOS scrolls the visual
 * viewport under a keyboard, a fixed element stays pinned to the *layout*
 * viewport, so without it the panel would sit correctly sized in the wrong
 * place.
 *
 * Nothing here runs unless the element is on screen, and nothing is measured
 * on a browser without `visualViewport` -- the stylesheet's `dvh` rule stands
 * in, which is the right answer everywhere that is not iOS.
 */
import { useEffect } from 'react';

export function useVisualViewportBounds(elementRef, active) {
  useEffect(() => {
    const element = elementRef.current;
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;

    if (!element || !active || !viewport) return undefined;

    let frame = null;

    const apply = () => {
      // Coalesced into a frame: iOS fires resize and scroll repeatedly through
      // the keyboard animation, and writing a style per event is how a smooth
      // slide turns into a stutter.
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        element.style.setProperty(
          '--nexora-ai-viewport-height', `${viewport.height}px`,
        );
        element.style.setProperty(
          '--nexora-ai-viewport-top', `${viewport.offsetTop}px`,
        );
      });
    };

    apply();
    viewport.addEventListener('resize', apply);
    viewport.addEventListener('scroll', apply);
    element.classList.add('has-visual-viewport');

    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', apply);
      viewport.removeEventListener('scroll', apply);
      // Both the class and the values go, so a panel that is closed and
      // reopened after a rotation does not start from a stale measurement.
      element.classList.remove('has-visual-viewport');
      element.style.removeProperty('--nexora-ai-viewport-height');
      element.style.removeProperty('--nexora-ai-viewport-top');
    };
  }, [elementRef, active]);
}

export default useVisualViewportBounds;
