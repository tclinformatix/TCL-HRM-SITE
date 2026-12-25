import React from 'react';
import { ProgressBar } from 'react-bootstrap';
import { formatCurrency } from '@/utils/numberFormatter';
import { defineColumn, isEmptyValue } from './utils';

/**
 * Standardized progress bar column with optional completed / remaining captions
 * (e.g. loan repayment progress, budget utilization).
 */
export const makeProgressColumn = ({
  key = 'progress',
  label = 'Progress',
  align = 'start',
  width = 200,
  minWidth = 150,
  height = 6,
  getCompleted,
  getTotal,
  getRemaining,
  getPercent,
  completedLabel = 'Completed',
  remainingLabel = 'Remaining',
  formatValue = formatCurrency,
  activeVariant = 'primary',
  completeVariant = 'success',
  showCaptions = true,
  ...colOverrides
} = {}) =>
  defineColumn(
    {
      key,
      label,
      align,
      width,
      render: (val, row) => {
        const completed = typeof getCompleted === 'function' ? getCompleted(row, val) : undefined;
        const total = typeof getTotal === 'function' ? getTotal(row, val) : undefined;
        const remaining =
          typeof getRemaining === 'function'
            ? getRemaining(row, val)
            : !isEmptyValue(total) && !isEmptyValue(completed)
              ? Number(total) - Number(completed)
              : undefined;

        let progress = 0;
        if (typeof getPercent === 'function') {
          const rawPct = Number(getPercent(row, val));
          progress = Number.isFinite(rawPct) ? rawPct : 0;
        } else {
          const compNum = parseFloat(completed);
          const totalNum = parseFloat(total);
          if (!Number.isNaN(compNum) && !Number.isNaN(totalNum) && totalNum > 0) {
            progress = (compNum / totalNum) * 100;
          } else if (typeof val === 'number' || typeof val === 'string') {
            const rawNum = parseFloat(val);
            progress = Number.isNaN(rawNum) ? 0 : rawNum;
          }
        }

        const clamped = Math.max(0, Math.min(100, progress));
        const barVariant = clamped === 100 ? completeVariant : activeVariant;

        return (
          <div style={{ minWidth }}>
            {showCaptions && !isEmptyValue(completed) && (
              <div className="fs-12">
                {completedLabel}: {formatValue(completed)}
              </div>
            )}
            {showCaptions && !isEmptyValue(remaining) && (
              <div className="text-warning fs-12">
                {remainingLabel}: {formatValue(remaining)}
              </div>
            )}
            <div className={showCaptions && (!isEmptyValue(completed) || !isEmptyValue(remaining)) ? 'mt-1' : ''}>
              <ProgressBar
                now={clamped}
                style={{ height: `${height}px` }}
                variant={barVariant}
              />
            </div>
          </div>
        );
      },
    },
    colOverrides
  );
