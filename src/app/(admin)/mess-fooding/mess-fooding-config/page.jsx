'use client';

import { useCrudList, CrudListPage } from '@/core';
import { MESS_FOODING_CONFIG } from './config/module.config';
import { messFoodingApi } from './utils/messFoodingApi';
import { useMessFoodingTableConfig } from './hooks/useMessFoodingTableConfig';
import CreateMessFoodingModal from './modals/CreateMessFoodingModal';
import EditMessFoodingModal from './modals/EditMessFoodingModal';

/**
 * Mess Fooding Config List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company & location dropdowns
 * - SmartTableSection with standardized listActions (view, edit, history, delete)
 * - Integrated CreateModal and EditModal
 */
export default function MessFoodingConfigPage() {
  const crud = useCrudList(MESS_FOODING_CONFIG, messFoodingApi, {
    recordLabel: (row) => row?.location_name || 'Mess Fooding Configuration',
  });

  const { columns, actions } = useMessFoodingTableConfig();

  return (
    <CrudListPage
      config={MESS_FOODING_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:tuning-square-2-broken"
      CreateModal={(modalProps) => (
        <CreateMessFoodingModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditMessFoodingModal
          {...modalProps}
          companies={crud.companies}
          onSuccess={crud.refetch}
        />
      )}
      emptyText="No mess fooding records found for the selected company."
    />
  );
}