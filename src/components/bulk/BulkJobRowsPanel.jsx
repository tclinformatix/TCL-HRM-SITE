'use client'

/**
 * One job's rows, split into the two questions somebody actually has.
 *
 * A job sitting at VALIDATED is a decision, not a result: ERP has checked every
 * row and is waiting to be told whether to write the ones that passed. The
 * history list can only say "22 rows, 15 valid, 7 not", and nobody should press
 * an import button on that. The two counts below are buttons, and each one
 * loads the rows behind it — what will be created, and what will be left out
 * with the validator's own reason beside it.
 *
 * Both sides come from the same server-paginated endpoint that the upload
 * modal's review step already uses, so a 5,000-row job costs one page of JSON
 * here exactly as it does there.
 */
import { useState } from 'react'
import AppButton from '@/components/ui/AppButton'
import BulkFixPanel from './BulkFixPanel'
import BulkRowErrorsTable from './BulkRowErrorsTable'

/**
 * Once a job has run, "will be created" is a lie about the past tense.
 *
 * The same two filters answer both questions — `valid` and `invalid` are row
 * states, not job states — so only the wording changes. Getting it wrong is
 * not cosmetic: somebody reading "will be created" on a job that finished
 * yesterday goes looking for a confirm button that is not there.
 */
const DONE = new Set(['COMMITTING', 'COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED'])

/**
 * The two halves, which are different questions before and after a commit.
 *
 * Before: `valid` rows will be written, `invalid` will not. After: what
 * matters is `committed` — and a row can be both valid and failed, because
 * ERP validates some constraints only at write time. Adding `valid_rows` to
 * `failed_rows` on a finished job therefore counts those rows twice, which is
 * how a two-row job came to read "Imported (2) · Left out (2)".
 *
 * So once the job has run, the split is committed against everything else,
 * and `total_rows` supplies the remainder rather than a sum of counters that
 * are allowed to overlap.
 */
const sides = (job) => {
  const total = job.total_rows || 0
  if (DONE.has(job.status)) {
    const imported = job.committed_rows || 0
    return {
      keep: { key: 'committed', label: 'Imported', count: imported },
      drop: { key: 'invalid', label: 'Left out', count: Math.max(total - imported, 0) },
    }
  }
  const problems = (job.invalid_rows || 0) + (job.failed_rows || 0)
  return {
    keep: {
      key: 'valid',
      label: 'Will be created',
      count: job.valid_rows ?? Math.max(total - problems, 0),
    },
    drop: { key: 'invalid', label: "Won't be created", count: problems },
  }
}

const BulkJobRowsPanel = ({ api, job, documentLabel = '', sectionLabels = null, onRetried }) => {
  const { keep, drop } = sides(job)
  const [fixing, setFixing] = useState(false)

  // Open on whichever side has something to say. A job with no problems opens
  // on its rows; one with problems opens on those, because that is the thing
  // the user has to deal with before the count means anything.
  const [side, setSide] = useState(drop.count ? drop.key : keep.key)

  const tab = (key, label, count, variant) => (
    <AppButton
      variant={side === key ? variant : `soft-${variant}`}
      onClick={() => setSide(key)}
    >
      {`${label} (${count})`}
    </AppButton>
  )

  if (fixing) {
    return (
      <div className="bg-light-subtle border-top">
        <BulkFixPanel
          api={api}
          job={job}
          onCancel={() => setFixing(false)}
          onDone={(created) => { setFixing(false); onRetried?.(created) }}
        />
      </div>
    )
  }

  return (
    <div className="p-2 bg-light-subtle border-top">
      <div className="d-flex align-items-center gap-2 mb-2">
        {tab(keep.key, keep.label, keep.count, 'success')}
        {tab(drop.key, drop.label, drop.count, 'danger')}

        {/* The way out of the dead end. Offered only where there is something
            to fix and only on the side showing it, so it reads as an action on
            those rows rather than on the job. */}
        {side === drop.key && drop.count > 0 && (
          <AppButton
            variant="soft-warning"
            className="ms-auto"
            icon="solar:pen-new-square-broken"
            onClick={() => setFixing(true)}
          >
            Fix these rows
          </AppButton>
        )}
      </div>
      <BulkRowErrorsTable
        api={api}
        jobId={job.id}
        state={side}
        documentLabel={documentLabel}
        sectionLabels={sectionLabels}
      />
    </div>
  )
}

export default BulkJobRowsPanel
