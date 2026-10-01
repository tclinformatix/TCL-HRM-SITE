'use client';

/**
 * The rows behind the assistant's answer.
 *
 * One answer, not two. The sentence in the bubble says what was asked; when
 * the lookup returned a list, its rows sit under that sentence as a plain
 * table -- part of the same message, not a second card repeating it. Cards are
 * for things the user can act on.
 *
 * The server decides what is worth showing (`visibleFindings`): a result laid
 * out as `display` becomes a table, and a result the model was told to relay
 * in full (`show: false`) is not rendered at all. Older messages, stored
 * before either field existed, keep the text block they were written with.
 *
 * Every cell is a string formatted in Python and rendered as text. The totals
 * are added up there so that no figure depends on a language model copying a
 * table, and none of it is treated as markup: it has HRM's and ERP's own
 * content (names, reasons people typed) inside it.
 */
import { useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { visibleFindings } from '@/utils/nexoraAiHelpers';

// Long answers collapse. A list of twenty pending approvals is worth having on
// screen, and is not worth pushing the conversation out of view.
const LONG_LINES = 6;
const LONG_ROWS = 8;

const More = ({ open, onToggle, label }) => (
  <button type="button" className="nexora-ai-finding-more" onClick={onToggle}>
    <IconifyIcon
      icon={open ? 'ri:arrow-up-s-line' : 'ri:arrow-down-s-line'}
      className="fs-14"
    />
    <span>{open ? 'Show less' : label}</span>
  </button>
);

const FindingTable = ({ display }) => {
  const [open, setOpen] = useState(false);
  const { title, facts = [], columns = [], align = [], rows = [], notes = [] } = display;
  const long = rows.length > LONG_ROWS;
  const shown = long && !open ? rows.slice(0, LONG_ROWS) : rows;
  const side = (index) => (align[index] === 'right' ? 'text-end' : undefined);

  return (
    <div className="nexora-ai-result">
      {title && <div className="nexora-ai-result-title">{title}</div>}
      {!!facts.length && (
        <dl className="nexora-ai-result-facts">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="nexora-ai-result-scroll">
        <table className="nexora-ai-result-table">
          {!!columns.length && (
            <thead>
              <tr>
                {columns.map((column, index) => (
                  <th key={column} className={side(index)}>{column}</th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {shown.map((row, rowIndex) => (
              // eslint-disable-next-line react/no-array-index-key
              <tr key={rowIndex}>
                {row.map((cell, index) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <td key={index} className={side(index)}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {long && (
        <More
          open={open}
          onToggle={() => setOpen((value) => !value)}
          label={`Show all ${rows.length} rows`}
        />
      )}
      {notes.map((note) => (
        <div className="nexora-ai-result-note" key={note}>{note}</div>
      ))}
    </div>
  );
};

const FindingText = ({ text }) => {
  const [open, setOpen] = useState(false);
  const lines = text.split('\n');
  const long = lines.length > LONG_LINES;

  return (
    <div className="nexora-ai-finding">
      <div className="nexora-ai-finding-body">
        {long && !open ? lines.slice(0, LONG_LINES).join('\n') : text}
      </div>
      {long && (
        <More
          open={open}
          onToggle={() => setOpen((value) => !value)}
          label={`Show all ${lines.length} lines`}
        />
      )}
    </div>
  );
};

const FindingsPanel = ({ items }) => {
  const findings = visibleFindings(items);
  if (!findings.length) return null;

  return (
    <div className="nexora-ai-findings">
      {findings.map((finding, index) => (
        finding.display
          // eslint-disable-next-line react/no-array-index-key
          ? <FindingTable key={`${finding.tool}-${index}`} display={finding.display} />
          // eslint-disable-next-line react/no-array-index-key
          : <FindingText key={`${finding.tool}-${index}`} text={finding.text} />
      ))}
    </div>
  );
};

export default FindingsPanel;
