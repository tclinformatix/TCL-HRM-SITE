'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useCrudList, useModal, CrudListPage, showToast } from '@/core';
import { COMPANY_HOLIDAY_CONFIG } from './config/module.config';
import { companyHolidayApi } from './utils/companyHolidayApi';
import { useCompanyHolidayTableConfig } from './hooks/useCompanyHolidayTableConfig';
import CreateCompanyHolidayModal from './modals/CreateCompanyHolidayModal';
import EditCompanyHolidayModal from './modals/EditCompanyHolidayModal';
import ViewCompanyHolidayModal from './modals/ViewCompanyHolidayModal';

/**
 * Company Holiday Tab Container (Archetype A embedded inside Holiday Hub).
 * Powered declaratively by useCrudList and CrudListPage.
 */
export function CompanyHolidayTab({ isTab = true }) {
  const crud = useCrudList(COMPANY_HOLIDAY_CONFIG, companyHolidayApi);
  const { columns } = useCompanyHolidayTableConfig();

  const viewModal = useModal();
  const [selectedDetails, setSelectedDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const viewRequestRef = useRef(0);

  useEffect(() => () => {
    viewRequestRef.current += 1;
  }, []);

  const handleOpenView = useCallback(
    async (record) => {
      const requestId = ++viewRequestRef.current;
      setSelectedDetails(record);
      viewModal.show();
      if (!record?.id) {
        setDetailsLoading(false);
        return;
      }
      setDetailsLoading(true);
      try {
        const data = await companyHolidayApi.getById(record.id);
        if (viewRequestRef.current === requestId && data) {
          setSelectedDetails(data);
        }
      } catch {
        if (viewRequestRef.current === requestId) {
          showToast('Failed to fetch holiday details.', 'danger');
        }
      } finally {
        if (viewRequestRef.current === requestId) {
          setDetailsLoading(false);
        }
      }
    },
    [viewModal]
  );

  const handleHideView = useCallback(() => {
    viewRequestRef.current += 1;
    setDetailsLoading(false);
    viewModal.hide();
    setSelectedDetails(null);
  }, [viewModal]);

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      title={isTab ? false : undefined}
      viewportLocked={!isTab}
      isNavigation={false}
      onView={handleOpenView}
      onRowClick={handleOpenView}
      CreateModal={CreateCompanyHolidayModal}
      EditModal={EditCompanyHolidayModal}
    >
      <ViewCompanyHolidayModal
        show={viewModal.open}
        onHide={handleHideView}
        record={selectedDetails}
        loading={detailsLoading}
      />
    </CrudListPage>
  );
}

export default CompanyHolidayTab;
