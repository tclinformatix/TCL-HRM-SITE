'use client';

/**
 * A question the assistant asked, rendered as something you can answer.
 *
 * This is the only part of the panel that can cause a record to change
 * anywhere in Nexora, and the way it is built follows from that.
 *
 * **Everything on it came from the server as data, not as markup.** The title,
 * the facts, the warnings, the buttons -- all structured fields the backend
 * computed in Python and this file renders into its own elements. Nothing here
 * interprets model output, so the panel's rule about never rendering the
 * assistant's text as HTML is untouched: the text bubble above is still plain
 * text, and this is not text at all.
 *
 * **The numbers on it are not the model's.** A leave card's day count and
 * balances come from HRM's own preview endpoint, with the company's holidays
 * applied. That is what makes the card worth reading rather than a restatement
 * of what the user just said -- and it is why the facts are rendered plainly
 * and prominently rather than tucked into prose.
 *
 * **A click sends an option id and the declared fields, and can send nothing
 * else.** What the button actually does lives on the server, keyed by the
 * card's id. There is no shape this component could send that would name a
 * different action, a different employee or a different date.
 *
 * Five kinds, matching `agent/interactions.py`. `confirm` and `input` are the
 * common ones; `choice` narrows before confirming; `multi_choice` is bulk work;
 * `form` is what a capable model uses to ask everything at once.
 */
import { useMemo, useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

import ReferenceChips from './ReferenceChips';

const VARIANT_CLASS = {
  primary: 'btn-primary',
  danger: 'btn-danger',
  neutral: 'btn-light',
};

// The option every card carries, whether or not it declared one. Rendered as a
// quiet text button rather than a filled one: declining should be easy to find
// and should not compete with the action.
const DECLINE = 'decline';

const InteractionCard = ({ card, disabled, onRespond }) => {
  const payload = card?.payload || {};
  const kind = payload.kind || card?.kind || 'confirm';
  const options = useMemo(() => payload.options || [], [payload.options]);
  const fields = useMemo(() => payload.fields || [], [payload.fields]);

  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((field) => [field.name, field.value ?? ''])),
  );
  const [selected, setSelected] = useState([]);
  const [touched, setTouched] = useState(false);

  const sending = card?.status === 'sending';
  // Answered is not the same as done. A write HRM refused settles as answered
  // exactly like one that succeeded, so the tick and the word "Confirmed."
  // used to appear over a leave request that was never created.
  const failed = card?.outcome === 'failed';
  // In flight is not settled. The card is closed the moment it is clicked --
  // a confirmation button that stays live during the write is one somebody
  // presses twice -- but closed is not done, and rendering it as done would
  // have the panel claim an action that has not come back yet. That is the
  // same mistake the assistant's text is forbidden from making, one layer up.
  const settled = !card?.is_open && !sending;
  const locked = settled || disabled || sending;

  // `role` is stated by the server rather than inferred from the variant. A
  // checkbox card carries both sorts in one list -- the things being ticked and
  // the button that applies the ticks -- and guessing from styling works right
  // up until somebody styles a pick, at which point every row becomes a button
  // that approves everything.
  const picks = options.filter((option) => option.role === 'pick');
  const actions = options.filter(
    (option) => option.role !== 'pick' && option.id !== DECLINE,
  );
  const decline = options.find((option) => option.id === DECLINE);

  const picking = kind === 'multi_choice';
  const choosing = kind === 'choice';

  const missing = fields
    .filter((field) => field.required && !String(values[field.name] ?? '').trim())
    .map((field) => field.label);
  const nothingPicked = picking && selected.length === 0;
  const blocked = missing.length > 0 || nothingPicked;

  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value }));

  const toggle = (id) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const respond = (optionId) => {
    if (locked) return;
    if (optionId !== DECLINE && blocked) {
      setTouched(true);
      return;
    }
    onRespond(card.id, optionId, picking ? { ...values, selected } : values);
  };

  return (
    <div
      className={`nexora-ai-card ${settled ? 'is-settled' : ''}`}
      // The card is a question being put to the user, so it is announced as a
      // group rather than as a run of unrelated controls.
      role="group"
      aria-label={payload.title || 'Confirm this action'}
    >
      <div className="nexora-ai-card-head">
        <IconifyIcon
          icon={settled ? 'ri:checkbox-circle-line' : 'ri:question-answer-line'}
          className="fs-16"
        />
        <span className="nexora-ai-card-title">{payload.title}</span>
      </div>

      {payload.summary && <p className="nexora-ai-card-summary">{payload.summary}</p>}

      {!!payload.facts?.length && (
        <dl className="nexora-ai-card-facts">
          {payload.facts.map((fact) => (
            <div key={fact.label} className={fact.emphasis ? 'is-emphasis' : ''}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {payload.warnings?.map((warning) => (
        <p key={warning} className="nexora-ai-card-warning">
          <IconifyIcon icon="ri:alert-line" className="fs-14" />
          <span>{warning}</span>
        </p>
      ))}

      {picking && !settled && (
        <div className="nexora-ai-card-picks">
          {picks.map((option) => (
            <label key={option.id} className="nexora-ai-card-pick">
              <input
                type="checkbox"
                className="form-check-input"
                checked={selected.includes(option.id)}
                disabled={locked}
                onChange={() => toggle(option.id)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      )}

      {choosing && !settled && (
        <div className="nexora-ai-card-choices">
          {actions.map((option) => (
            <button
              key={option.id}
              type="button"
              className="nexora-ai-suggestion"
              disabled={locked}
              onClick={() => respond(option.id)}
            >
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      )}

      {!!fields.length && !settled && (
        <div className="nexora-ai-card-fields">
          {fields.map((field) => (
            <label key={field.name} className="nexora-ai-card-field">
              <span className="nexora-ai-card-label">
                {field.label}
                {field.required && <em aria-hidden="true"> *</em>}
              </span>
              {field.type === 'textarea' && (
                <textarea
                  className="form-control"
                  rows={2}
                  value={values[field.name] ?? ''}
                  placeholder={field.placeholder || ''}
                  disabled={locked}
                  onChange={(event) => setValue(field.name, event.target.value)}
                />
              )}

              {/* A select carries options the server fetched from ERP, and its
                  values are ids -- a project type is a UUID. Falling through
                  to a text input here rendered a required field nobody could
                  possibly fill: the person would have had to type a UUID they
                  have never seen. The options are the whole point of the
                  field, so they must be rendered as options. */}
              {field.type === 'select' && (
                <UniversalSearchableDropdown
                  name={field.name}
                  options={(field.options || []).map((option) => ({
                    value: String(option.id),
                    label: option.label,
                  }))}
                  value={values[field.name] !== undefined && values[field.name] !== null ? String(values[field.name]) : ''}
                  disabled={locked}
                  placeholder={field.placeholder || 'Choose one…'}
                  showIcon={false}
                  isClearable={!field.required}
                  onChange={(e) => setValue(field.name, e.target.value)}
                />
              )}

              {field.type === 'date' && (
                <UniversalDatePicker
                  name={field.name}
                  value={values[field.name] ?? ''}
                  disabled={locked}
                  onChange={(e) => setValue(field.name, e.target.value)}
                />
              )}

              {field.type !== 'textarea' && field.type !== 'select' && field.type !== 'date' && (
                <input
                  className="form-control"
                  type={field.type === 'number' ? 'number' : 'text'}
                  value={values[field.name] ?? ''}
                  placeholder={field.placeholder || ''}
                  disabled={locked}
                  onChange={(event) => setValue(field.name, event.target.value)}
                />
              )}
            </label>
          ))}
        </div>
      )}

      {touched && blocked && !settled && (
        <p className="nexora-ai-card-warning is-error">
          <IconifyIcon icon="ri:error-warning-line" className="fs-14" />
          <span>
            {nothingPicked
              ? 'Tick at least one to continue.'
              : `${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} needed.`}
          </span>
        </p>
      )}

      {!!payload.references?.length && <ReferenceChips items={payload.references} />}

      {settled ? (
        <p className={`nexora-ai-card-settled ${failed ? 'is-error' : ''}`}>
          <IconifyIcon icon={failed ? 'ri:close-line' : 'ri:check-line'} className="fs-14" />
          <span>{settledLabel(card)}</span>
        </p>
      ) : (
        !choosing && (
          <div className="nexora-ai-card-actions">
            {actions.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`btn btn-sm ${VARIANT_CLASS[option.variant] || VARIANT_CLASS.neutral}`}
                disabled={locked}
                onClick={() => respond(option.id)}
              >
                {sending ? 'Working…' : option.label}
              </button>
            ))}
            {decline && (
              <button
                type="button"
                className="btn btn-sm btn-link nexora-ai-card-decline"
                disabled={locked}
                onClick={() => respond(DECLINE)}
              >
                {decline.label}
              </button>
            )}
          </div>
        )
      )}
    </div>
  );
};

/**
 * What a settled card says afterwards.
 *
 * Kept specific rather than a generic "done": a card that expired and a card
 * that was declined look identical otherwise, and the difference is exactly
 * what somebody scrolling back is trying to work out.
 */
function settledLabel(card) {
  // `outcome` first, because it is the only field that distinguishes a write
  // that went through from one that did not -- both settle as `answered`.
  switch (card.outcome) {
    case 'failed':
      return 'This did not go through — nothing was changed.';
    case 'answered':
      // The card was answered and the flow moved on to the next question.
      // Nothing ran, so "Confirmed." would be claiming an action.
      return 'Answered.';
    case 'done':
      return 'Confirmed.';
    default:
      break;
  }

  switch (card.status) {
    // Not reachable while `settled` excludes it, and handled anyway: the cost
    // of being wrong here is the panel telling somebody their leave is booked
    // before it is.
    case 'sending':
      return 'Working…';
    case 'cancelled':
      return 'Declined — nothing was changed.';
    case 'expired':
      return 'This expired before it was confirmed.';
    case 'superseded':
      return 'Replaced by a newer request.';
    default:
      return 'Confirmed.';
  }
}

export default InteractionCard;
