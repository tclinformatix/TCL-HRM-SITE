'use client';

/**
 * What the lookup actually returned.
 *
 * The assistant's sentence above this is the model's retelling of a tool
 * result. The panel is the result.
 *
 * That distinction is the whole reason this component exists. The handlers in
 * `agent/tools/catalog/` compute and format their answers in Python on purpose
 * -- the totals are added up there, the leave types named there, the day counts
 * taken from HRM's own preview -- so that none of it depends on a language
 * model doing arithmetic or copying a table. But the result still had to reach
 * the user *through* the model, and a small one relays a four-row balance
 * faithfully about half the time. The rest of the time it is right but partial
 * ("18 days remaining"), or right but vague ("you have a mix of leave types").
 * Nothing is false; the answer just is not there.
 *
 * So the data is rendered from the data. The model's sentence stays -- it reads
 * the question and says something useful about it -- but it is no longer the
 * only path by which a number reaches the screen.
 *
 * Rendered as plain text in a `pre-wrap` block, exactly like the bubble above,
 * and for a different reason than usual: this text came from Python rather than
 * from the model, but treating it as markup would still be interpreting a
 * string that has HRM's own content (leave type names, reasons people typed)
 * inside it. Same policy, no exceptions.
 */
import { useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';

// Long answers collapse. A list of twenty pending approvals is worth having on
// screen, and is not worth pushing the conversation out of view.
const LONG = 6;

const FindingsPanel = ({ items }) => {
  const [openAll, setOpenAll] = useState(false);
  if (!items?.length) return null;

  return (
    <div className="nexora-ai-findings">
      {items.map((finding, index) => {
        const text = (finding?.text || '').trim();
        if (!text) return null;

        const lines = text.split('\n');
        const long = lines.length > LONG;
        const shown = long && !openAll ? lines.slice(0, LONG).join('\n') : text;

        return (
          <div className="nexora-ai-finding" key={`${finding.tool}-${index}`}>
            <div className="nexora-ai-finding-body">{shown}</div>
            {long && (
              <button
                type="button"
                className="nexora-ai-finding-more"
                onClick={() => setOpenAll((value) => !value)}
              >
                <IconifyIcon
                  icon={openAll ? 'ri:arrow-up-s-line' : 'ri:arrow-down-s-line'}
                  className="fs-14"
                />
                <span>
                  {openAll ? 'Show less' : `Show all ${lines.length} lines`}
                </span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default FindingsPanel;
