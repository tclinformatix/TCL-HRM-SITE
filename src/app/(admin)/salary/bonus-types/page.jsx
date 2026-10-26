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
 * Bonus Types List Page (Archetype B: Master Data / Config)
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel driven by filterKeys in module.config
 * - Modal-only quick-view via isNavigation={false}
 * - Autonomous CreateModal, EditModal, and DetailsModal
 */
export default function BonusTypesPage() {
  const crud = useCrudList(BONUS_TYPES_CONFIG, bonusTypesApi);

  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns } = useBonusTypesTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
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