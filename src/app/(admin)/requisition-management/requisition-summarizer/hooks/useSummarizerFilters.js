'use client';

import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { todayDhaka, useUrlFilter } from '@/core';

const pad = (n) => String(n).padStart(2, '0');

/**
 * URL-synced date filter for Requisition Summarizer and Daily Site Requisitions.
 * Company resolution is owned by `CrudWorkbenchPage` (`companyScope`).
 */
export const useSummarizerDate = () => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const defaultDate = useMemo(() => todayDhaka(), []);

  const date = useMemo(() => {
    const urlDate = searchParams.get('date');
    if (urlDate) return urlDate;

    // Backward-compatible fallback from legacy year/month/day params.
    const y = Number(searchParams.get('year'));
    const m = Number(searchParams.get('month'));
    const d = Number(searchParams.get('day'));
    if (y && m && d) return `${y}-${pad(m)}-${pad(d)}`;

    return defaultDate;
  }, [searchParams, defaultDate]);

  useEffect(() => {
    if (!searchParams.get('date')) patchUrl({ date });
  }, [searchParams, date, patchUrl]);

  return {
    date,
    setDate: (value) => patchUrl({ date: value }),
  };
};

export const SUMMARIZER_PATH = '/requisition-management/requisition-summarizer';
export const DAILY_SITE_REQUISITIONS_PATH = '/requisition-management/daily-site-requisitions';

/** A link to either page carrying the current company and date. */
export const summarizerHref = (path, { companyId, date }) => {
  const query = new URLSearchParams();
  if (companyId) query.set('company', companyId);
  if (date) query.set('date', date);
  const text = query.toString();
  return text ? `${path}?${text}` : path;
};

export default useSummarizerDate;
