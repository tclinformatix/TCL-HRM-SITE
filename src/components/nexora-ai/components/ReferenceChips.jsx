'use client';

/**
 * Where an answer points, as links you can click.
 *
 * Two things about these are worth knowing, because both are the reason they
 * exist as a separate component rather than as markdown in the reply.
 *
 * **The model did not write them.** Every href here was built in Python
 * (`agent/links.py`) from an id that came back from HRM. The assistant cannot
 * author a URL, so it cannot link to a leave request that does not exist --
 * which is exactly what would happen if the reply were rendered as markdown and
 * the model were allowed to invent a path.
 *
 * **They are relative, and so navigation stays inside the app.** HRM makes the
 * same promise about its own deep links and has a test pinning it, for the good
 * reason that this suite runs on several hosts. `next/link` then keeps the
 * navigation client-side, which matters here more than usual: on a wide screen
 * the assistant is *docked* beside the page, so following a link moves the page
 * and leaves the conversation where it is. A plain anchor would reload the
 * document and take the thread with it.
 */
import Link from 'next/link';

import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ReferenceChips = ({ items }) => {
  if (!items?.length) return null;

  return (
    <div className="nexora-ai-references">
      {items.map((reference) => (
        <Link
          key={reference.href}
          href={reference.href}
          className="nexora-ai-reference"
          prefetch={false}
        >
          <IconifyIcon icon="ri:arrow-right-up-line" className="fs-14" />
          <span>{reference.label}</span>
        </Link>
      ))}
    </div>
  );
};

export default ReferenceChips;
