'use client';

/**
 * What was read out of a BOQ document, before any of it reaches ERP.
 *
 * This is the pause the whole feature is built around. A language model read a
 * scanned contract document; nothing it produced should become a record until
 * a person has looked at it. So the panel's job is not to reassure — it is to
 * make the questionable rows impossible to miss.
 *
 * Three decisions follow from that:
 *
 * **Problems come first and are counted in the header.** "63 line items, 2 need
 * a look" is the sentence that matters; the rows that are fine are the ones
 * nobody needs to read. A flat table sorted by page would bury both flagged
 * rows somewhere around row forty.
 *
 * **Flagged rows are excluded from the import by default.** Not hidden —
 * shown, with what is wrong with them — but not sent unless somebody ticks
 * them back in. Silence means "import what is known good", which is the only
 * safe reading of silence.
 *
 * **Every value is rendered as text, never as markup**, exactly like the chat
 * bubble above it. These strings came out of a language model reading an
 * untrusted document; they are the *most* untrusted input in the panel.
 *
 * One more thing the panel asks for: **a work type and work breakdown for
 * every line.** The BOQ screen will not save a line without them, and ERP
 * itself does not check (the field is optional there so old data can be
 * migrated), so an import that skipped them was a way to create lines the
 * screen never would. One choice can be applied to every line; a line that
 * belongs elsewhere is changed on its own row.
 */
import { useMemo, useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { missingWorkBreakdowns, withWorkBreakdowns } from '@/utils/nexoraAiHelpers';

const FLAG_LABEL = {
  amount_mismatch: "Doesn't add up",
  unverified: 'Could not be checked',
  no_rate: 'No rate',
  ok: '',
};

const FLAG_ICON = {
  amount_mismatch: 'ri:error-warning-line',
  unverified: 'ri:question-line',
  no_rate: 'ri:price-tag-3-line',
};

// Rows that are fine are collapsed behind a count. They are the majority and
// the least interesting thing on screen.
const PREVIEW_CLEAN = 5;

const money = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  const amount = Number(value);
  if (Number.isNaN(amount)) return String(value);
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
};

/**
 * One numeric or unit cell of a flagged row, editable in place.
 *
 * The arithmetic gate flags a row because `qty x rate` does not equal the
 * amount the document states — and in practice the commonest cause is the
 * reader misseeing a digit in a scan. The row is correct in the contract and
 * wrong only here. Before this, the only choices were to drop a real BOQ line
 * or to import a number nobody believed.
 *
 * The server re-runs the same check over whatever comes back
 * (`BOQExtractionCommitView`), so editing is a way to answer the gate, never a
 * way around it: a corrected figure that still does not add up is still
 * flagged.
 */
const EditableCell = ({ value, onChange, align, width }) => (
  <input
    type="text"
    className="nexora-ai-boq-edit"
    style={{ textAlign: align || 'left', width }}
    value={value ?? ''}
    onChange={(event) => onChange(event.target.value)}
  />
)

/** The work breakdown picker for one row, or for all of them. */
const BreakdownSelect = ({ value, onChange, options, disabled, placeholder, label }) => (
  <select
    className="form-select form-select-sm nexora-ai-boq-breakdown"
    value={value || ''}
    onChange={(event) => onChange(event.target.value)}
    disabled={disabled}
    aria-label={label}
  >
    <option value="">{placeholder}</option>
    {options.map((entry) => (
      <option key={entry.code} value={entry.code}>
        {entry.work_type ? `${entry.work_type} › ` : ''}{entry.name}
      </option>
    ))}
  </select>
);

const Row = ({
  row, selected, onToggle, selectable, onEdit,
  breakdowns, onChooseBreakdown, disabled,
}) => {
  const flagged = row.flag && row.flag !== 'ok';
  return (
    <tr className={flagged ? 'nexora-ai-boq-row is-flagged' : 'nexora-ai-boq-row'}>
      {selectable && (
        <td className="nexora-ai-boq-pick">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggle}
            aria-label={`Include ${row.item_name}`}
          />
        </td>
      )}
      <td className="nexora-ai-boq-ref">{row.reference_to_client_BOQ || '—'}</td>
      <td className="nexora-ai-boq-name">
        <span className="nexora-ai-boq-title">{row.item_name}</span>
        {flagged && (
          <span className="nexora-ai-boq-flag">
            <IconifyIcon icon={FLAG_ICON[row.flag] || 'ri:information-line'} className="fs-12" />
            {FLAG_LABEL[row.flag] || row.flag}
            {row.flag_note ? ` — ${row.flag_note}` : ''}
          </span>
        )}
        {row.assumed_lump_sum && (
          <span className="nexora-ai-boq-flag is-note">
            <IconifyIcon icon="ri:information-line" className="fs-12" />
            Quantity assumed as 1 at the full amount
          </span>
        )}
      </td>
      {onEdit ? (
        <>
          <td className="nexora-ai-boq-num">
            <EditableCell
              value={row.quantity}
              align="right"
              width="5.5rem"
              onChange={(next) => onEdit('quantity', next)}
            />
          </td>
          <td className="nexora-ai-boq-unit">
            <EditableCell
              value={row.unit_code}
              width="4.5rem"
              onChange={(next) => onEdit('unit_code', next)}
            />
          </td>
          <td className="nexora-ai-boq-num">
            <EditableCell
              value={row.rate}
              align="right"
              width="6rem"
              onChange={(next) => onEdit('rate', next)}
            />
          </td>
        </>
      ) : (
        <>
          <td className="nexora-ai-boq-num">{row.quantity || '—'}</td>
          <td className="nexora-ai-boq-unit">{row.unit_code || <em>none</em>}</td>
          <td className="nexora-ai-boq-num">{money(row.rate)}</td>
        </>
      )}
      <td className="nexora-ai-boq-breakdown-cell">
        <BreakdownSelect
          value={row.work_breakdown_code}
          onChange={onChooseBreakdown}
          options={breakdowns}
          disabled={disabled || !breakdowns.length}
          placeholder="Choose…"
          label={`Work breakdown for ${row.item_name}`}
        />
      </td>
      <td className="nexora-ai-boq-page">p{row.page}</td>
    </tr>
  );
};

const BoqReviewPanel = ({
  detail, onCommit, onDiscard, committing,
  projects, works, workBreakdowns, worksLoading, targetsError,
  project, onChooseProject,
  work, onChooseWork,
  boqTitle, onChangeBoqTitle, onAskForWork,
}) => {
  const chosenWork = useMemo(
    () => (works || []).find((entry) => entry.id === work) || null,
    [works, work],
  );

  // What pressing the button will do to the BOQ, which is the thing the
  // person most needs to know before pressing it.
  const existing = chosenWork?.boq || null;
  const blocked = Boolean(existing && !existing.open);

  const rows = useMemo(() => detail?.rows || [], [detail]);
  const totals = detail?.totals || {};
  const warnings = detail?.warnings || [];

  const { clean, flagged } = useMemo(() => ({
    clean: rows.filter((row) => row.flag === 'ok'),
    flagged: rows.filter((row) => row.flag && row.flag !== 'ok'),
  }), [rows]);

  // Flagged rows start unticked. Including one is a deliberate act.
  const [included, setIncluded] = useState(() => new Set());
  const [showAllClean, setShowAllClean] = useState(false);

  // Corrections to flagged rows, by row key. Kept apart from `detail` so the
  // reader's own answer is still visible underneath — a person who edits a
  // figure and then wants to know what the document actually said can still
  // discard and look.
  const [fixes, setFixes] = useState({});

  // The work breakdown each line falls under: one choice for every line, and
  // any row's own choice over it.
  const breakdowns = useMemo(() => workBreakdowns || [], [workBreakdowns]);
  const [breakdownForAll, setBreakdownForAll] = useState('');
  const [breakdownByRow, setBreakdownByRow] = useState({});

  const toggle = (key) => setIncluded((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  const rowKey = (row, index) => `${row.page}-${row.reference_to_client_BOQ || index}`;

  const edit = (key, field, value) => setFixes((current) => ({
    ...current, [key]: { ...current[key], [field]: value },
  }));

  /** A flagged row as the person has left it. */
  const corrected = (row, index) => ({ ...row, ...(fixes[rowKey(row, index)] || {}) });

  // Clean and flagged rows are indexed separately, so their keys are too.
  const cleanKey = (row, index) => `c-${rowKey(row, index)}`;
  const flaggedKey = (row, index) => `f-${rowKey(row, index)}`;

  const chooseBreakdown = (key, code) => setBreakdownByRow((current) => ({
    ...current, [key]: code,
  }));

  // A choice only counts if it is one of this project's breakdowns: changing
  // project must not carry the previous project's codes along.
  const known = useMemo(() => new Set(breakdowns.map((entry) => entry.code)), [breakdowns]);
  const validForAll = known.has(breakdownForAll) ? breakdownForAll : '';
  const validByRow = useMemo(() => Object.fromEntries(
    Object.entries(breakdownByRow).filter(([, code]) => known.has(code)),
  ), [breakdownByRow, known]);

  const cleanRows = useMemo(
    () => withWorkBreakdowns(clean, cleanKey, validByRow, validForAll),
    [clean, validByRow, validForAll],
  );
  const flaggedRows = useMemo(
    () => withWorkBreakdowns(
      flagged.map((row, index) => corrected(row, index)),
      flaggedKey, validByRow, validForAll,
    ),
    [flagged, fixes, validByRow, validForAll],
  );

  const sending = useMemo(() => [
    ...cleanRows,
    ...flaggedRows.filter((row, index) => included.has(rowKey(flagged[index], index))),
  ], [cleanRows, flaggedRows, flagged, included]);

  const missingBreakdown = missingWorkBreakdowns(sending);

  if (!detail) return null;

  const shownClean = showAllClean ? cleanRows : cleanRows.slice(0, PREVIEW_CLEAN);

  return (
    <div className="nexora-ai-boq-review">
      <div className="nexora-ai-boq-head">
        <div>
          <strong>{totals.line_count || rows.length} line item(s)</strong>
          {' from '}
          {detail.file_name}
          {totals.total && (
            <span className="nexora-ai-boq-total"> · {money(totals.total)}</span>
          )}
        </div>
        {!!flagged.length && (
          <span className="nexora-ai-boq-count">
            {flagged.length} need{flagged.length === 1 ? 's' : ''} a look
          </span>
        )}
      </div>

      {/* Before the table, not after. A total that does not tie out is a
          statement about the whole document and changes how the rows below it
          should be read. */}
      {!!warnings.length && (
        <ul className="nexora-ai-boq-warnings">
          {warnings.map((warning) => (
            <li key={warning}>
              <IconifyIcon icon="ri:alert-line" className="fs-14" />
              {warning}
            </li>
          ))}
        </ul>
      )}

      {!!flagged.length && (
        <div className="nexora-ai-boq-note is-muted">
          The flagged rows can be edited here. Most of these are a digit the
          reader missaw in the scan — correct it and tick the row in. Whatever
          you change is checked again before it is sent.
        </div>
      )}

      <div className="nexora-ai-boq-scroll">
        <table className="nexora-ai-boq-table">
          <thead>
            <tr>
              {!!flagged.length && <th aria-label="Include" />}
              <th>Ref</th>
              <th>Item</th>
              <th className="nexora-ai-boq-num">Qty</th>
              <th>Unit</th>
              <th className="nexora-ai-boq-num">Rate</th>
              <th>Work breakdown</th>
              <th>Page</th>
            </tr>
          </thead>
          <tbody>
            {flagged.map((row, index) => (
              <Row
                key={rowKey(row, index)}
                row={flaggedRows[index]}
                selectable
                selected={included.has(rowKey(row, index))}
                onToggle={() => toggle(rowKey(row, index))}
                onEdit={(field, value) => edit(rowKey(row, index), field, value)}
                breakdowns={breakdowns}
                onChooseBreakdown={(code) => chooseBreakdown(flaggedKey(row, index), code)}
                disabled={committing}
              />
            ))}
            {shownClean.map((row, index) => (
              <Row
                key={`clean-${rowKey(row, index)}`}
                row={row}
                selectable={!!flagged.length}
                selected
                onToggle={() => {}}
                breakdowns={breakdowns}
                onChooseBreakdown={(code) => chooseBreakdown(cleanKey(row, index), code)}
                disabled={committing}
              />
            ))}
          </tbody>
        </table>
      </div>

      {clean.length > PREVIEW_CLEAN && (
        <button
          type="button"
          className="btn btn-link btn-sm nexora-ai-boq-more"
          onClick={() => setShowAllClean((open) => !open)}
        >
          {showAllClean
            ? 'Show fewer'
            : `Show all ${clean.length} checked line(s)`}
        </button>
      )}

      {/* Where they go: the project, then the **work** inside it.

          Not "which BOQ". A BOQ hangs off a work -- ERP enforces one per work
          -- so the work settles it, and importing a BOQ document is usually
          the act that creates the BOQ in the first place. Asking for an
          existing BOQ asked the person to pick the thing they had come here
          to make, and offered an empty list for exactly the project they
          meant.

          The rule across the two screens: a BOQ is attached to a work, so
          importing a BOQ asks for the work; a budget is attached to a BOQ
          line, so budgeting asks for the BOQ.

          Asked here rather than in the conversation because by now the turn
          that read the document is minutes old, and a model recalling an ERP
          id is a model inventing one. Both lists are ERP's own, scoped
          server-side. */}
      <div className="nexora-ai-boq-target">
        <span>Project</span>
        <UniversalSearchableDropdown
          name="project"
          options={(projects || []).map((entry) => ({
            value: String(entry.code),
            label: entry.name,
          }))}
          value={project ? String(project) : ''}
          placeholder={projects ? 'Choose a project…' : 'Loading…'}
          disabled={committing || !projects}
          showIcon={false}
          isClearable={false}
          onChange={(e) => onChooseProject?.(e.target.value)}
        />
      </div>

      <div className="nexora-ai-boq-target">
        <span>Work</span>
        <UniversalSearchableDropdown
          name="work"
          options={(works || []).map((entry) => ({
            value: String(entry.id),
            label: `${entry.name}${
              entry.boq
                ? ` — ${entry.boq.code}${entry.boq.open ? '' : ' (closed)'}`
                : ' — no BOQ yet'
            }`,
          }))}
          value={work ? String(work) : ''}
          placeholder={
            !project
              ? 'Choose a project first'
              : worksLoading ? 'Loading…' : 'Choose a work…'
          }
          disabled={committing || !project || worksLoading}
          showIcon={false}
          isClearable={false}
          onChange={(e) => onChooseWork?.(e.target.value)}
        />
      </div>

      {/* A new BOQ needs a name, and the person is the only one who can give
          it a good one. Prefilled from the work so the field is an edit
          rather than a blank, and shown only when something is actually being
          created -- a title box above an existing BOQ would read as renaming
          it. */}
      {!!chosenWork && !existing && (
        <label className="nexora-ai-boq-target">
          <span>New BOQ</span>
          <input
            type="text"
            className="form-control form-control-sm"
            value={boqTitle || ''}
            maxLength={120}
            onChange={(event) => onChangeBoqTitle?.(event.target.value)}
            disabled={committing}
            placeholder="Title for the BOQ"
          />
        </label>
      )}

      {/* Work type and work breakdown: mandatory on every line. One choice
          covers the usual case -- a document is normally one kind of work --
          and any row can be set differently in the table above. */}
      {!!project && !worksLoading && (
        <label className="nexora-ai-boq-target">
          <span>Work breakdown for all lines</span>
          <BreakdownSelect
            value={validForAll}
            onChange={setBreakdownForAll}
            options={breakdowns}
            disabled={committing || !breakdowns.length}
            placeholder={breakdowns.length ? 'Choose a work type › breakdown…' : 'None set up'}
            label="Work breakdown for all lines"
          />
        </label>
      )}

      {!!project && !worksLoading && !breakdowns.length && (
        <div className="nexora-ai-boq-note is-error">
          This project has no work type or work breakdown yet, and every BOQ
          line needs one. Create them in Project Management, then come back
          to this import.
        </div>
      )}

      {!!breakdowns.length && !!sending.length && missingBreakdown > 0 && (
        <div className="nexora-ai-boq-note is-muted">
          {missingBreakdown} line{missingBreakdown === 1 ? '' : 's'} still
          {missingBreakdown === 1 ? ' needs' : ' need'} a work breakdown before
          this can be imported.
        </div>
      )}

      {!!targetsError && (
        <div className="nexora-ai-boq-note is-error">{targetsError}</div>
      )}

      {/* What the button is about to do, in a sentence, before it is pressed.
          "Import 70 line item(s)" does not say whether a BOQ is being made. */}
      {!!chosenWork && (
        <div className={blocked
          ? 'nexora-ai-boq-note is-error'
          : 'nexora-ai-boq-note is-muted'}>
          {blocked
            ? `${existing.code} is closed, so line items cannot be added to it.`
            : existing
              ? `These lines join ${existing.code}${existing.title ? ` — ${existing.title}` : ''}.`
              : 'This work has no BOQ yet, so one will be created for these lines.'}
        </div>
      )}

      {/* The dead end this closes: a project with no works. A BOQ has to hang
          off one, so there is nothing to import into until a work exists. */}
      {project && !worksLoading && works && !works.length && (
        <div className="nexora-ai-boq-note is-muted">
          That project has no works yet, and a BOQ belongs to a work.
          {!!onAskForWork && (
            <button
              type="button"
              className="btn btn-link btn-sm"
              onClick={() => onAskForWork(project)}
            >
              Create one
            </button>
          )}
        </div>
      )}

      <div className="nexora-ai-boq-actions">
        <button
          type="button"
          className="btn btn-link btn-sm"
          onClick={onDiscard}
          disabled={committing}
        >
          Discard
        </button>
        {/* Forward action rightmost, matching ModalActions everywhere else. */}
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onCommit(sending)}
          disabled={committing || !sending.length || !work || blocked || missingBreakdown > 0}
        >
          {committing
            ? 'Sending…'
            : `Import ${sending.length} line item(s)`}
        </button>
      </div>
    </div>
  );
};

export default BoqReviewPanel;
