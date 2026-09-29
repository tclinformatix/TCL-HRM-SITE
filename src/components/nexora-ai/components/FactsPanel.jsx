'use client';

/**
 * The turn's own numbers, read back out of the AI backend's evidence rather
 * than out of the model's retelling of it (see `agent/evidence/facts.py` in
 * the AI repo for the server side of this).
 *
 * Sits beside `FindingsPanel` for the same reason a finding does: it is
 * data the server computed, not a sentence the model wrote, so it is
 * rendered from the data rather than parsed back out of prose. Shown as a
 * row of chips rather than the findings panel's prose blocks, because a
 * fact is a single label/value pair, not a paragraph -- a chip is read at a
 * glance, which is the point.
 */
const FactsPanel = ({ items }) => {
  if (!items?.length) return null;

  return (
    <div className="nexora-ai-facts">
      {items.map((fact, index) => (
        <span className="nexora-ai-fact" key={`${fact.label}-${index}`}>
          <span className="nexora-ai-fact-label">{fact.label}</span>
          <span className="nexora-ai-fact-value">{fact.value}</span>
        </span>
      ))}
    </div>
  );
};

export default FactsPanel;
