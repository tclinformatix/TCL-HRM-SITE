'use client';

/**
 * Reading a BOQ, from "starting" through to "imported".
 *
 * One component for the whole span because it is one thing happening, and
 * because the alternative — a progress widget that vanishes and is replaced by
 * a table — loses the connection between them. A person who walked away comes
 * back to this and needs to see what it was reading, not just what it found.
 *
 * The waiting state is the part worth getting right. Reading an 18-page scan
 * takes about four minutes, which is long enough that a spinner alone reads as
 * "stuck". So it says what is actually happening — "Page 7 of 18: 8 line(s)" —
 * and every one of those sentences is a real event from the server, not a
 * reassuring animation on a timer. A progress bar that moves when nothing is
 * happening is worse than no progress bar, because the next time it is telling
 * the truth nobody believes it.
 */
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useBoqExtraction from '@/hooks/useBoqExtraction';
import {
  commitBoqExtraction,
  discardBoqExtraction,
  getBoqExtractionTargets,
} from '@/utils/nexoraAiApi';

import { useNexoraAI } from '@/context/NexoraAIContext';

import BoqReviewPanel from './BoqReviewPanel';

/** Long enough to read "sent to ERP" before the page changes under them. */
const NAVIGATE_DELAY_MS = 2000;

/**
 * The BOQ's own page, opened on the import that is waiting for confirmation.
 *
 * `bulk_job` is read by `useBulkJobFocus` on the other side, which opens the
 * bulk history modal expanded on that job -- the rows that will be created,
 * the rows that will not and why, and the button that releases them.
 */
const boqJobHref = (headerId, companyId, jobId) =>
  `/project-management/boq-management/boq-items/${headerId}`
  + `?company_id=${encodeURIComponent(companyId || '')}`
  + `&bulk_job=${encodeURIComponent(jobId)}`;

const BoqIngestBlock = ({
  extractionId, companyId, onImported, onAskForWork,
}) => {
  const { status, detail, error, isReading, isReady, hasFailed, refresh } =
    useBoqExtraction(extractionId);
  const { goTo } = useNexoraAI();

  const [committing, setCommitting] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const [commitError, setCommitError] = useState('');
  const [discarded, setDiscarded] = useState(false);

  // Where these rows go: a project, then a work inside it. Not a BOQ -- a
  // BOQ hangs off a work, and importing a BOQ document is usually what
  // creates it. `null` until each list has loaded, so a select can say
  // "loading" rather than "none".
  const [projects, setProjects] = useState(null);
  const [works, setWorks] = useState(null);
  // The chosen project's work breakdowns. Every line item needs one.
  const [workBreakdowns, setWorkBreakdowns] = useState([]);
  const [worksLoading, setWorksLoading] = useState(false);
  const [targetsError, setTargetsError] = useState('');
  const [chosenProject, setChosenProject] = useState('');
  const [chosenWork, setChosenWork] = useState('');
  const [boqTitle, setBoqTitle] = useState('');

  // Loaded once the rows are ready, not while it is still reading: four
  // minutes of polling should not also be four minutes of holding a list
  // nobody is looking at yet.
  useEffect(() => {
    if (!isReady || projects) return undefined;
    const controller = new AbortController();
    getBoqExtractionTargets(extractionId, null, controller.signal)
      .then((payload) => setProjects(payload?.data?.projects || []))
      .catch((caught) => {
        if (caught.name === 'AbortError') return;
        setTargetsError(caught.message || 'Your projects could not be loaded.');
        setProjects([]);
      });
    return () => controller.abort();
  }, [isReady, projects, extractionId]);

  // The works of whichever project is chosen. A second request rather than
  // one big list because ERP's work list is per project and capped -- see
  // `BOQExtractionTargetsView`.
  useEffect(() => {
    if (!chosenProject) { setWorks(null); setWorkBreakdowns([]); return undefined; }
    const controller = new AbortController();
    setWorksLoading(true);
    setTargetsError('');
    getBoqExtractionTargets(extractionId, chosenProject, controller.signal)
      .then((payload) => {
        setWorks(payload?.data?.works || []);
        setWorkBreakdowns(payload?.data?.work_breakdowns || []);
      })
      .catch((caught) => {
        if (caught.name === 'AbortError') return;
        setTargetsError(caught.message || 'That project\u2019s works could not be loaded.');
        setWorks([]);
        setWorkBreakdowns([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setWorksLoading(false);
      });
    return () => controller.abort();
  }, [chosenProject, extractionId]);

  // One project, or one work inside it, and there is nothing to decide.
  // Picking it saves a click that has no alternative -- and it is still
  // visible in the select, so it is a default rather than a decision made
  // behind their back.
  useEffect(() => {
    if (chosenProject || !projects) return;
    if (projects.length === 1) setChosenProject(projects[0].code);
  }, [projects, chosenProject]);

  useEffect(() => {
    if (chosenWork || !works) return;
    if (works.length === 1) setChosenWork(works[0].id);
  }, [works, chosenWork]);

  // A new BOQ is named after its work unless the person says otherwise, so
  // the field starts as an edit rather than a blank. Only when the work has
  // no BOQ; joining an existing one is not a rename.
  useEffect(() => {
    const entry = (works || []).find((each) => each.id === chosenWork);
    if (entry && !entry.boq) setBoqTitle(entry.name || '');
  }, [works, chosenWork]);

  // Changing project must not leave the previous project's work selected --
  // that is how rows get imported somewhere nobody chose.
  const pickProject = useCallback((code) => {
    setChosenProject(code);
    setChosenWork('');
    setBoqTitle('');
  }, []);

  const pickWork = useCallback((id) => {
    setChosenWork(id);
    setBoqTitle('');
  }, []);

  // The one dead end left. A BOQ hangs off a work, so a project with no works
  // has nothing to import into -- and the BOQ this panel would otherwise
  // create has nowhere to hang. Hand the conversation the sentence that makes
  // one rather than telling the person to work out how to ask; the assistant
  // then runs its normal two-phase flow.
  //
  // (The equivalent hatch for "no BOQ" is gone, because this panel now creates
  // the BOQ itself -- which is what a BOQ document is for.)
  const askForWork = useCallback((code) => {
    const named = code ? ` under project ${code}` : '';
    onAskForWork?.(`create a project work${named} so I can import these BOQ line items`);
  }, [onAskForWork]);

  const commit = useCallback(async (rows) => {
    if (!chosenWork) {
      setCommitError('Choose which work these line items belong to first.');
      return;
    }
    setCommitting(true);
    setCommitError('');
    try {
      const payload = await commitBoqExtraction(extractionId, {
        // The work. The server finds that work's BOQ or creates one, and
        // tells us which in `data.boq` -- so the link below points at the
        // right BOQ even when it did not exist a moment ago.
        projectCode: chosenProject,
        projectWorkId: chosenWork,
        boqTitle,
        rows,
        // Whatever the person left ticked is what is sent. The server decides
        // again anyway, and so does ERP.
        includeFlagged: true,
      });
      const done = payload?.data || null;
      setOutcome(done);
      onImported?.(done);

      // Take them to it. This used to be a link they could take later, on the
      // reasoning that a second review belongs on ERP's own screen -- which is
      // true, and was exactly the problem: the sentence said the rows were
      // "being checked in ERP" and then left the person to work out where ERP
      // keeps them. Nothing is created until they press confirm, so the page
      // they land on is the decision itself, not a result.
      if (done?.boq?.id && done?.bulk_job_id) {
        goTo(boqJobHref(done.boq.id, companyId, done.bulk_job_id), NAVIGATE_DELAY_MS);
      }
    } catch (caught) {
      setCommitError(caught.message || 'Those line items could not be sent.');
    } finally {
      setCommitting(false);
    }
  }, [extractionId, chosenProject, chosenWork, boqTitle, onImported, companyId, goTo]);

  const discard = useCallback(async () => {
    try {
      await discardBoqExtraction(extractionId);
      setDiscarded(true);
    } catch (caught) {
      setCommitError(caught.message || 'That could not be discarded.');
    }
  }, [extractionId]);

  if (discarded) {
    return (
      <div className="nexora-ai-boq-block is-done">
        <IconifyIcon icon="ri:delete-bin-line" className="fs-14" />
        Discarded. Nothing was imported.
      </div>
    );
  }

  if (outcome) {
    // `commit` already sent them here; the link stays because the transcript
    // has to remain a way back. Somebody who scrolls up an hour later, or who
    // was on a narrow screen and had the panel close under them, needs the
    // same destination -- and it is the same href, job id and all, so it lands
    // on the same open modal rather than on a page of counts.
    const href = outcome.boq?.id && outcome.bulk_job_id
      ? boqJobHref(outcome.boq.id, companyId, outcome.bulk_job_id)
      : null;
    return (
      <div className="nexora-ai-boq-block is-done">
        <IconifyIcon icon="ri:check-line" className="fs-14" />
        <span>
          {outcome.row_count} line item(s) sent to ERP
          {outcome.boq?.created && outcome.boq?.code
            ? `, on a new BOQ ${outcome.boq.code}`
            : ''}
          . Nothing is created until you confirm them — taking you there now.
          {!!href && (
            <>
              {' '}
              <Link href={href}>Review the import</Link>
            </>
          )}
        </span>
      </div>
    );
  }

  if (hasFailed) {
    return (
      <div className="nexora-ai-boq-block is-error">
        <IconifyIcon icon="ri:error-warning-line" className="fs-14" />
        {status?.error || 'That document could not be read.'}
      </div>
    );
  }

  if (isReading || !status) {
    const percent = status?.percent ?? 0;
    return (
      <div className="nexora-ai-boq-block is-reading">
        <div className="nexora-ai-boq-progress-head">
          <IconifyIcon icon="ri:loader-4-line" className="fs-14 nexora-ai-spin" />
          <span>
            Reading {status?.file_name || 'the document'}
            {status?.pages_total ? ` — page ${status.pages_done} of ${status.pages_total}` : '…'}
          </span>
        </div>
        <div className="nexora-ai-boq-bar" role="progressbar" aria-valuenow={percent}
             aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${percent}%` }} />
        </div>
        {/* The server's own sentence about what it just did. */}
        {!!status?.note && (
          <div className="nexora-ai-boq-note">{status.note}</div>
        )}
        {!!error && <div className="nexora-ai-boq-note is-muted">{error}</div>}
      </div>
    );
  }

  if (isReady) {
    return (
      <div className="nexora-ai-boq-block">
        <BoqReviewPanel
          detail={detail}
          committing={committing}
          onCommit={commit}
          onDiscard={discard}
          projects={projects}
          works={works}
          workBreakdowns={workBreakdowns}
          worksLoading={worksLoading}
          targetsError={targetsError}
          project={chosenProject}
          onChooseProject={pickProject}
          work={chosenWork}
          onChooseWork={pickWork}
          boqTitle={boqTitle}
          onChangeBoqTitle={setBoqTitle}
          onAskForWork={onAskForWork ? askForWork : undefined}
        />
        {!!commitError && (
          <div className="nexora-ai-boq-note is-error">
            {commitError}
            <button type="button" className="btn btn-link btn-sm" onClick={refresh}>
              Reload
            </button>
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default BoqIngestBlock;
