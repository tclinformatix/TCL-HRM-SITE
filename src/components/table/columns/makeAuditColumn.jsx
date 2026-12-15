import React from 'react';
import formatDateText from '@/utils/formatDateText';
import formatTime from '@/utils/formatTime';
import { defineColumn, isEmptyValue, renderEmptyCell, resolveNestedPath } from './utils';

/**
 * Standardized Audit actor/timestamp column factory (Created By / Approved By / Posted By).
 * Displays the actor name stacked over either a secondary ID (`byIdKey`) or formatted date (`dateKey`).
 */
export const makeAuditColumn = ({
  key = 'created_by_name',
  label = 'Created By',
  align = 'start',
  byIdKey = 'created_by',
  dateKey,
  showTime = false,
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
        const secondaryId = !dateKey && byIdKey ? resolveNestedPath(row, byIdKey) : undefined;
        const dateRaw = dateKey ? resolveNestedPath(row, dateKey) : undefined;

        if (isEmptyValue(val) && isEmptyValue(secondaryId) && isEmptyValue(dateRaw)) {
          return renderEmptyCell(emptyText);
        }

        let secondaryNode = null;
        if (dateKey && !isEmptyValue(dateRaw)) {
          const formattedDate = formatDateText(dateRaw, emptyText);
          const formattedTime = showTime ? formatTime(dateRaw) : '';
          secondaryNode = (
            <small className="text-muted font-monospace fs-11">
              {formattedTime ? `${formattedDate} · ${formattedTime}` : formattedDate}
            </small>
          );
        } else if (!isEmptyValue(secondaryId)) {
          secondaryNode = <small className="text-muted fs-11">{secondaryId}</small>;
        }

        return (
          <div className="d-flex flex-column">
            <span className="text-body-emphasis fw-medium fs-13">
              {!isEmptyValue(val) ? val : emptyText}
            </span>
            {secondaryNode}
          </div>
        );
      },
    },
    colOverrides
  );

export default makeAuditColumn;
