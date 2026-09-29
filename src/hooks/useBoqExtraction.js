'use client';

/**
 * Watching a BOQ document being read.
 *
 * Modelled on `useBulkUploadJob`, and the pacing is copied from it for the
 * same reason: a poll every second-and-a-half feels immediate while something
 * is visibly happening, and is wasteful once it is clear this will take a
 * while. So it backs off after thirty seconds.
 *
 * Two things are deliberately different from the bulk hook.
 *
 * **It polls the light endpoint while reading and the heavy one once.** The
 * status endpoint carries page counts and a sentence; the detail endpoint
 * carries every row. Polling the second would re-serialise forty rows every
 * second-and-a-half to watch a counter move.
 *
 * **Stage is read off the server's status, never inferred.** A client that
 * decides for itself that something has finished will eventually decide it
 * about something that has not.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { getBoqExtraction, getBoqExtractionStatus } from '@/utils/nexoraAiApi';

const FAST_MS = 1500;
const SLOW_MS = 5000;
const SLOW_AFTER_MS = 30000;

const ACTIVE = new Set(['pending', 'reading']);

export default function useBoqExtraction(extractionId) {
  const [status, setStatus] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  const startedAt = useRef(Date.now());
  const timer = useRef(null);
  const abort = useRef(null);
  // A ref rather than state: the polling loop reads it, and putting it in
  // state would restart the loop every time it changed.
  const loadedDetail = useRef(false);

  const loadDetail = useCallback(async (id) => {
    try {
      const payload = await getBoqExtraction(id);
      setDetail(payload?.data || null);
      loadedDetail.current = true;
    } catch (caught) {
      setError(caught.message || 'The line items could not be loaded.');
    }
  }, []);

  useEffect(() => {
    if (!extractionId) {
      setStatus(null);
      setDetail(null);
      loadedDetail.current = false;
      return undefined;
    }

    let cancelled = false;
    startedAt.current = Date.now();
    loadedDetail.current = false;

    const tick = async () => {
      abort.current?.abort();
      abort.current = new AbortController();

      try {
        const payload = await getBoqExtractionStatus(extractionId, abort.current.signal);
        if (cancelled) return;

        const next = payload?.data || null;
        setStatus(next);
        setError('');

        // Fetched once, when it stops being a moving target.
        if (next && !ACTIVE.has(next.status) && !loadedDetail.current) {
          await loadDetail(extractionId);
        }

        if (next && ACTIVE.has(next.status)) {
          const elapsed = Date.now() - startedAt.current;
          timer.current = setTimeout(tick, elapsed > SLOW_AFTER_MS ? SLOW_MS : FAST_MS);
        }
      } catch (caught) {
        if (cancelled || caught.name === 'AbortError') return;
        // A dropped poll is not a failed read -- the worker carries on
        // regardless. Keep trying, slowly, rather than declaring failure.
        setError(caught.message || 'Lost contact with the reader.');
        timer.current = setTimeout(tick, SLOW_MS);
      }
    };

    tick();

    return () => {
      cancelled = true;
      abort.current?.abort();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [extractionId, loadDetail]);

  const refresh = useCallback(() => {
    if (extractionId) loadDetail(extractionId);
  }, [extractionId, loadDetail]);

  return {
    status,
    detail,
    error,
    refresh,
    isReading: !!status && ACTIVE.has(status.status),
    isReady: status?.status === 'review',
    hasFailed: status?.status === 'failed',
  };
}
