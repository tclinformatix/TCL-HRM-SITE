'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionConfirmModal,
  CrudListPage,
  LIST_ACTIONS,
  showToast,
  useCrudList,
} from '@/core';
import { VENDOR_BILL_CONFIG } from './config/module.config';
import { vendorBillApi } from './utils/vendorBillApi';
import { isEditable } from './utils/helper';
import { useVendorBillTableConfig } from './hooks/useVendorBillTableConfig';
import VendorBillModal from './modals/VendorBillModal';
import VendorBillEditModal from './modals/VendorBillEditModal';

export default function VendorBillPage() {
  const crud = useCrudList(VENDOR_BILL_CONFIG, vendorBillApi);
  const { columns } = useVendorBillTableConfig();

  const [confirmBill, setConfirmBill] = useState(null);
  const [submittingApproval, setSubmittingApproval] = useState(false);

  const actions = useMemo(
    () => [
      LIST_ACTIONS.VIEW,
      {
        key: LIST_ACTIONS.EDIT,
        label: 'Edit',
        title: 'Edit Draft Bill',
        visible: crud.can?.update,
        visibleWhen: isEditable,
      },
      {
        key: 'submitApproval',
        label: 'Submit for Approval',
        title: 'Submit for Approval',
        icon: 'solar:arrow-right-up-broken',
        variant: 'soft-primary',
        visible: crud.can?.submit || crud.can?.update,
        visibleWhen: isEditable,
        onClick: (bill) => setConfirmBill(bill),
      },
      LIST_ACTIONS.HISTORY,
    ],
    [crud.can]
  );

  const handleConfirmSubmit = async () => {
    if (!confirmBill?.id) return;
    try {
      setSubmittingApproval(true);
      await vendorBillApi.submitApproval(confirmBill.id);
      showToast('Vendor Bill submitted for approval.', 'success');
      setConfirmBill(null);
      crud.refetch();
    } catch (err) {
      showToast(
        err?.message || 'Failed to submit bill for approval.',
        'danger'
      );
    } finally {
      setSubmittingApproval(false);
    }
  };

  return (
    <CrudListPage
      config={VENDOR_BILL_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={VendorBillModal}
      createModalProps={{
        companies: crud.companies,
      }}
      EditModal={VendorBillEditModal}
    >
      <ActionConfirmModal
        show={Boolean(confirmBill)}
        onHide={() => setConfirmBill(null)}
        onConfirm={handleConfirmSubmit}
        actionName="Submit for Approval"
        title={`Submit ${confirmBill?.bill_no || 'Vendor Bill'}`}
        message="Submit this bill for approval? This starts the signatory approval chain and locks the bill from edits."
        variant="primary"
        submitting={submittingApproval}
      />
    </CrudListPage>
  );
}
