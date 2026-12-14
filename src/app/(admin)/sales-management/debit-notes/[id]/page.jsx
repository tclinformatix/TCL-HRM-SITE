'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-bootstrap';
import { AppButton, CrudDetailsPage, handleFormError, showToast } from '@/core';
import {
  DEBIT_NOTE_REASONS,
  NOTE_STATUSES,
  labelOf,
} from '@/components/sales/salesHelpers';
import { debitNoteCrudApi } from '../../_shared/salesO2cApi';
import SalesNoteFormModal from '../../_shared/SalesNoteFormModal';
import SalesNoteDetailTabs from '../../_shared/SalesNoteDetailTabs';
import { DEBIT_NOTES_CONFIG } from '../config/module.config';
import { DEBIT_NOTES_DETAIL_CONFIG } from '../config/detail.config';

export default function DebitNoteDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
    },
    [company, router]
  );

  const invalidateNote = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: [DEBIT_NOTES_CONFIG.queryKey],
      }),
    [queryClient]
  );

  const runReasonAction = useCallback(
    async (action, values, form) => {
      try {
        const res = await debitNoteCrudApi.postAction(id, action, {
          reason: values?.reason || '',
        });
        showToast(res?.message || 'Done', 'success');
        await invalidateNote();
      } catch (err) {
        handleFormError(err, form, 'Action failed');
        throw err;
      }
    },
    [id, invalidateNote]
  );

  const customHandlers = useMemo(
    () => ({
      cancel: (values, form) => runReasonAction('cancel', values, form),
      reverse: (values, form) => runReasonAction('reverse', values, form),
    }),
    [runReasonAction]
  );

  const EditDebitNoteModal = useCallback(
    (modalProps) => <SalesNoteFormModal kind="debit" {...modalProps} />,
    []
  );

  return (
    <CrudDetailsPage
      config={DEBIT_NOTES_CONFIG}
      api={debitNoteCrudApi}
      detailsConfig={DEBIT_NOTES_DETAIL_CONFIG}
      recordId={id}
      customHandlers={customHandlers}
      onDeleteSuccess={() => goTo('/sales-management/debit-notes')}
      title={(doc) => (
        <span className="font-monospace">{doc?.note_no || 'Debit Note'}</span>
      )}
      subtitle={(doc) =>
        doc
          ? `${labelOf(DEBIT_NOTE_REASONS, doc.reason)} · ${doc.customer_name}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(NOTE_STATUSES, doc?.status)}
      EditModal={EditDebitNoteModal}
      beforeSections={({ record: doc }) =>
        doc?.status === 'REJECTED' && doc?.rejection_reason ? (
          <Alert variant="danger" className="fs-13 mb-3">
            <strong>Rejected:</strong> {doc.rejection_reason}
          </Alert>
        ) : null
      }
      headerExtra={({ record: doc }) => {
        if (!doc) return null;
        if (doc.status !== 'POSTED' || !(Number(doc.open_amount) > 0)) {
          return null;
        }
        return (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:wallet-money-broken"
            onClick={() =>
              router.push(
                `/sales-management/collections?company=${company || doc.company}&customer=${doc.customer}`
              )
            }
          >
            <span>Collect</span>
          </AppButton>
        );
      }}
      afterSections={({ record: doc, can, reload }) => (
        <SalesNoteDetailTabs
          kind="debit"
          doc={doc}
          companyId={company || doc?.company}
          can={can}
          reload={reload}
        />
      )}
    />
  );
}
