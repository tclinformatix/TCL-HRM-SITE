'use client';

import React, { useState } from 'react';
import { useCrudList, CrudListPage, useModal } from '@/core';

import { INDUSTRY_CONFIG } from './config/module.config';
import { industryApi } from './utils/industryApi';
import { useIndustryTableConfig } from './hooks/useIndustryTableConfig';
import CreateIndustryModal from './modals/CreateIndustryModal';
import EditIndustryModal from './modals/EditIndustryModal';
import IndustryDetailsModal from './modals/IndustryDetailsModal';

/**
 * Industry Management List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with industry_type auto-resolved via DROPDOWN_REGISTRY
 * - SmartTableSection with in-modal details preview (isNavigation={false})
 * - Integrated CreateModal, EditModal, and IndustryDetailsModal
 */
export default function IndustryManagementPage() {
  const crud = useCrudList(INDUSTRY_CONFIG, industryApi, {
    recordLabel: (row) => row?.name || 'Industry',
  });

  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns, actions } = useIndustryTableConfig();

  return (
    <CrudListPage
      config={INDUSTRY_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
      titleIcon="solar:buildings-2-broken"
      emptyText="No industries found."
      guideId="industry.list"
      tableProps={{ guideId: 'industry.list' }}
      CreateModal={(modalProps) => (
        <CreateIndustryModal
          {...modalProps}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditIndustryModal
          {...modalProps}
          onSuccess={crud.refetch}
        />
      )}
    >
      {/* Declarative Quick-View Details Modal */}
      <IndustryDetailsModal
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