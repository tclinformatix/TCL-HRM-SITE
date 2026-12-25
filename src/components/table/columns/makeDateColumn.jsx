import React from 'react';
import DateBadge from '@/components/ui/DateBadge';
import formatDateText from '@/utils/formatDateText';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

const TONE_CLASS_MAP = {
  muted: 'text-muted',
  default: 'text-body',
  emphasis: 'text-body-emphasis',
};

/**
 * Standardized Date column factory.
 * Defaults to clean tabular monospace text (`formatDateText`), with opt-in
 * `variant: 'badge'` (`DateBadge`), date ranges (`endKey`), and creator sublines (`byKey`).
 */
export const makeDateColumn = ({
  key = 'created_at',
  label = 'Date',
  align = 'start',
  variant = 'text',
  badgeVariant = 'primary',
  showIcon = true,
  badgeSize = 'sm',
  pill = false,
  endKey,
  rangeLayout = 'inline',
  rangePrefixes = { start: 'From: ', end: 'To: ' },
  byKey,
  tone = 'muted',
  emptyText = '—',
  getValue,
  ...colOverrides
} = {}) =>
  defineColumn(
    {
      key,
      label,
      align,
      getValue,
      render: (val, row) => {
        const startEmpty = isEmptyValue(val);
        const endRaw = endKey ? resolveNestedPath(row, endKey) : undefined;
        const endEmpty = isEmptyValue(endRaw);

        if (startEmpty && (!endKey || endEmpty)) {
          return renderEmptyCell(emptyText);
        }

        const startFormatted = startEmpty ? emptyText : formatDateText(val, emptyText);
        const creatorName = byKey ? resolveNestedPath(row, byKey) : undefined;

        let dateNode;
        if (endKey) {
          const endFormatted = endEmpty ? emptyText : formatDateText(endRaw, emptyText);
          const isSameDay = !startEmpty && !endEmpty && String(val) === String(endRaw);
          if (rangeLayout === 'stacked') {
            dateNode = (
              <div className="d-flex flex-column fs-12 font-monospace text-muted">
                <span className="text-body-emphasis fw-medium">
                  {!isSameDay && !endEmpty && rangePrefixes?.start ? rangePrefixes.start : ''}
                  {startFormatted}
                </span>
                {!endEmpty && !isSameDay && (
                  <span className="fs-11 text-muted">
                    {rangePrefixes?.end || ''}
                    {endFormatted}
                  </span>
                )}
              </div>
            );
          } else {
            const rangeText = isSameDay ? startFormatted : `${startFormatted} → ${endFormatted}`;
            dateNode = (
              <span className={`${TONE_CLASS_MAP[tone] || 'text-muted'} fs-12 font-monospace`}>
                {rangeText}
              </span>
            );
          }
        } else if (variant === 'badge') {
          dateNode = (
            <DateBadge
              value={val}
              format
              variant={badgeVariant}
              showIcon={showIcon}
              size={badgeSize}
              pill={pill}
            />
          );
        } else {
          dateNode = (
            <span className={`${TONE_CLASS_MAP[tone] || 'text-muted'} fs-12 font-monospace`}>
              {startFormatted}
            </span>
          );
        }

        if (!creatorName) {
          return dateNode;
        }

        return (
          <div className="d-flex flex-column">
            {dateNode}
            <span className="text-muted fs-11" title={`Created by ${creatorName}`}>
              by {creatorName}
            </span>
          </div>
        );
      },
    },
    colOverrides
  );

export default makeDateColumn;
