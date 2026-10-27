'use client';

import { useCrudList, CrudListPage } from '@/core';
import { MESS_FOODING_MANAGEMENT_CONFIG } from './config/module.config';
import { messFoodingManagementApi } from './utils/messFoodingManagementApi';
import { useMessFoodingManagementTableConfig } from './hooks/useMessFoodingManagementTableConfig';
import CreateMessFoodingHeaderModal from './modals/CreateMessFoodingHeaderModal';

/**
 * Mess Fooding Management List Page
 *
 * Implemented with universal CrudListPage (Archetype A):
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with location, pay period, and status filters
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal with autonomous company handling and automatic redirect to [id] details page
 */
export default function MessFoodingManagementPage() {
  const crud = useCrudList(MESS_FOODING_MANAGEMENT_CONFIG, messFoodingManagementApi);
  const { columns } = useMessFoodingManagementTableConfig({
    basePath: MESS_FOODING_MANAGEMENT_CONFIG.basePath,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateMessFoodingHeaderModal}
    />
  );
}
