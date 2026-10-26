import { useMemo } from 'react';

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
    {
      key: 'company_name',
      label: 'Company',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val) => (
        <span className="fw-semibold text-body fs-13">
          {val || '—'}
        </span>
      ),
    },
    {
      key: 'location_name',
      label: 'Location',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val) => (
        <span className="fw-medium text-body fs-13">
          {val || '—'}
        </span>
      ),
    },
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
