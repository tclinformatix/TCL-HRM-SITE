'use client';

import React from 'react';
import Skeleton from './Skeleton';

/**
 * TableSkeleton Component
 * Renders realistic skeleton shimmer rows inside <tbody> or standalone table structure.
 *
 * @param {object} props
 * @param {number} [props.rows=5] - Number of skeleton rows
 * @param {Array} [props.columns] - Column definitions from the parent table
 * @param {boolean} [props.showSerial=true]
 * @param {boolean} [props.hasCheckbox=false]
 * @param {boolean} [props.hasActions=true]
 * @param {boolean} [props.asDropdown=true]
 * @param {boolean} [props.hasAnyInlineAction=false]
 * @param {boolean} [props.standalone=false] - Whether to wrap in <table> tags
 */
export const TableSkeletonRows = ({
  rows = 5,
  columns = [],
  showSerial = true,
  hasCheckbox = false,
  hasActions = true,
  asDropdown = true,
  hasAnyInlineAction = false,
}) => {
  // Generate random widths for text cells so they look like real human data
  const getSimulatedWidth = (col, rowIdx, colIdx) => {
    if (col.width && typeof col.width === 'number') {
      return Math.min(col.width - 24, 160);
    }
    const variations = ['75%', '55%', '85%', '65%', '90%', '45%'];
    const idx = (rowIdx * 3 + colIdx) % variations.length;
    return variations[idx];
  };

  const isStatusColumn = (col) => {
    const key = (col?.key || col?.id || '').toLowerCase();
    return key.includes('status') || key.includes('state') || key === 'is_active' || key === 'active';
  };

  const isDateColumn = (col) => {
    const key = (col?.key || col?.id || '').toLowerCase();
    return key.includes('date') || key.includes('time') || key.includes('at');
  };

  return Array.from({ length: rows }).map((_, rowIdx) => (
    <tr key={`skeleton-row-${rowIdx}`} className="skeleton-table-row">
      {/* Checkbox Placeholder */}
      {hasCheckbox && (
        <td style={{ width: 40, minWidth: 40, verticalAlign: 'middle' }}>
          <Skeleton variant="rectangular" width={18} height={18} rounded={4} />
        </td>
      )}

      {/* Serial Number Placeholder */}
      {showSerial && (
        <td style={{ width: 40, minWidth: 40, verticalAlign: 'middle' }}>
          <Skeleton variant="text" width={16} height={12} />
        </td>
      )}

      {/* Dynamic Columns Placeholder */}
      {columns.length > 0 ? (
        columns.map((col, colIdx) => {
          const isStatus = isStatusColumn(col);
          const isDate = isDateColumn(col);

          return (
            <td
              key={col.id || col.key || colIdx}
              style={{
                width: col.width,
                minWidth: col.minWidth || col.width,
                textAlign: col.align || 'start',
                verticalAlign: 'middle',
              }}
            >
              {isStatus ? (
                <Skeleton variant="pill" width={78} height={22} />
              ) : isDate ? (
                <Skeleton variant="text" width={90} height={13} />
              ) : (
                <Skeleton
                  variant="text"
                  width={getSimulatedWidth(col, rowIdx, colIdx)}
                  height={14}
                />
              )}
            </td>
          );
        })
      ) : (
        // Fallback if no columns passed: 4 standard cells
        <>
          <td style={{ verticalAlign: 'middle' }}>
            <Skeleton variant="text" width="65%" height={14} />
          </td>
          <td style={{ verticalAlign: 'middle' }}>
            <Skeleton variant="text" width="80%" height={14} />
          </td>
          <td style={{ verticalAlign: 'middle' }}>
            <Skeleton variant="pill" width={80} height={22} />
          </td>
          <td style={{ verticalAlign: 'middle' }}>
            <Skeleton variant="text" width="50%" height={14} />
          </td>
        </>
      )}

      {/* Actions Dropdown Placeholder */}
      {hasActions && (
        <td
          className="sticky-action-col text-end pe-3"
          style={{
            verticalAlign: 'middle',
            width: asDropdown ? (hasAnyInlineAction ? 92 : 72) : 60,
            minWidth: asDropdown ? (hasAnyInlineAction ? 92 : 72) : 60,
          }}
        >
          <div className="d-flex gap-1 align-items-center justify-content-end">
            {hasAnyInlineAction && (
              <Skeleton variant="circular" width={28} height={28} />
            )}
            <Skeleton variant="rectangular" width={30} height={28} rounded={6} />
          </div>
        </td>
      )}
    </tr>
  ));
};

/**
 * Standalone Table Skeleton Component with simulated header and body
 */
export const TableSkeleton = ({
  rows = 5,
  columns = 5,
  showSerial = true,
  hasActions = true,
  className = '',
}) => {
  const colCount = typeof columns === 'number' ? columns : columns.length || 5;

  return (
    <div className={`table-responsive ${className}`}>
      <table className="table align-middle text-nowrap table-bordered mb-0">
        <thead className="bg-light-subtle">
          <tr>
            {showSerial && <th style={{ width: 40 }}>#</th>}
            {Array.from({ length: colCount }).map((_, i) => (
              <th key={i}>
                <Skeleton variant="text" width={`${Math.max(50, 80 - i * 8)}px`} height={12} />
              </th>
            ))}
            {hasActions && <th className="text-end pe-3" style={{ width: 72 }}>Actions</th>}
          </tr>
        </thead>
        <tbody>
          <TableSkeletonRows
            rows={rows}
            columns={Array.isArray(columns) ? columns : Array.from({ length: colCount }).map(() => ({}))}
            showSerial={showSerial}
            hasActions={hasActions}
          />
        </tbody>
      </table>
    </div>
  );
};

export default TableSkeleton;
