import { useMemo } from 'react';
import { defineColumn } from '@/core';

/**
 * Builds table configuration for Mess Fooding Config list view.
 * Aligned with the API response schema:
 * {
 *   pk: 18,
 *   company_name: "Tanvir Constructions Limited",
 *   location_name: "PMP Gazipur"
 * }
 */
export const buildMessFoodingTableConfig = () => {
  const columns = [
    defineColumn({
      key: 'company_name',
      label: 'Company',
      render: (val) => (
        <span className="fw-semibold text-body-emphasis fs-13">
          {val || '—'}
        </span>
      ),
    }),
    defineColumn({
      key: 'location_name',
      label: 'Location',
      render: (val) => (
        <span className="fw-medium text-body-emphasis fs-13">
          {val || '—'}
        </span>
      ),
    }),
  ];

  return { columns };
};

/**
 * Table configuration hook for Mess Fooding Config list view.
 */
export const useMessFoodingTableConfig = () => {
  return useMemo(() => buildMessFoodingTableConfig(), []);
};

export default useMessFoodingTableConfig;
