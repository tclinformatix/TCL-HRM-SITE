'use client';

import React, { useState } from 'react';
import { useCrudList, CrudListPage, useModal } from '@/core';

import { BONUS_TYPES_CONFIG } from './config/module.config';
import { bonusTypesApi } from './utils/bonusTypesApi';
import { useBonusTypesTableConfig } from './hooks/useBonusTypesTableConfig';
import CreateBonusTypeModal from './modals/CreateBonusTypeModal';
import EditBonusTypeModal from './modals/EditBonusTypeModal';
import BonusTypeDetailsModal from './modals/BonusTypeDetailsModal';

/**
 * Bonus Types List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with calculation_type, is_taxable, is_recurring, is_active
 * - SmartTableSection with in-modal details preview (isNavigation={false})
 * - Integrated CreateModal, EditModal, and BonusTypeDetailsModal
 */
export default function BonusTypesPage() {
  const crud = useCrudList(BONUS_TYPES_CONFIG, bonusTypesApi, {
    recordLabel: (row) => row?.bonus_name || 'Bonus Type',
  });

  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns } = useBonusTypesTableConfig();

  return (
    <CrudListPage
      config={BONUS_TYPES_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
      titleIcon="solar:gift-broken"
      emptyText="No bonus types found."
      CreateModal={CreateBonusTypeModal}
      EditModal={EditBonusTypeModal}
    >
      {/* Declarative Quick-View Details Modal */}
      <BonusTypeDetailsModal
        show={detailsModal.open}
        onHide={() => {
          detailsModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
      />
    </CrudListPage>
  );
}