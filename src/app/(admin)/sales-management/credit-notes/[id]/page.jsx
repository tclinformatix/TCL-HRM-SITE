'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-bootstrap';
import {
  AppButton,
  CrudDetailsPage,
  handleFormError,
  openPdfPreview,
  showToast,
} from '@/core';
import {
  CREDIT_NOTE_REASONS,
  NOTE_STATUSES,
  PDF_SOURCES,
  labelOf,
} from '@/components/sales/salesHelpers';
import { creditNoteCrudApi } from '../../_shared/salesO2cApi';
import SalesNoteFormModal from '../../_shared/SalesNoteFormModal';
import SalesNoteDetailTabs from '../../_shared/SalesNoteDetailTabs';
import { CREDIT_NOTES_CONFIG } from '../config/module.config';
import { CREDIT_NOTES_DETAIL_CONFIG } from '../config/detail.config';

export default function CreditNoteDetailPage() {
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
        queryKey: [CREDIT_NOTES_CONFIG.queryKey],
      }),
    [queryClient]
  );

  const runReasonAction = useCallback(
    async (action, values, form) => {
      try {
        const res = await creditNoteCrudApi.postAction(id, action, {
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
      export: () => {
        try {
          openPdfPreview({ source: PDF_SOURCES.creditNote, id });
        } catch (err) {
          showToast(err?.message || 'Could not open the PDF.', 'danger');
        }
      },
      cancel: (values, form) => runReasonAction('cancel', values, form),
      reverse: (values, form) => runReasonAction('reverse', values, form),
    }),
    [id, runReasonAction]
  );

  const EditCreditNoteModal = useCallback(
    (modalProps) => <SalesNoteFormModal kind="credit" {...modalProps} />,
    []
  );

  return (
    <CrudDetailsPage
      config={CREDIT_NOTES_CONFIG}
      api={creditNoteCrudApi}
      detailsConfig={CREDIT_NOTES_DETAIL_CONFIG}
      recordId={id}
      customHandlers={customHandlers}
      onDeleteSuccess={() => goTo('/sales-management/credit-notes')}
      title={(doc) => (
        <span className="font-monospace">{doc?.note_no || 'Credit Note'}</span>
      )}
      subtitle={(doc) =>
        doc
          ? `${labelOf(CREDIT_NOTE_REASONS, doc.reason)} · ${doc.customer_name}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(NOTE_STATUSES, doc?.status)}
      EditModal={EditCreditNoteModal}
      beforeSections={({ record: doc }) =>
        doc?.status === 'REJECTED' && doc?.rejection_reason ? (
          <Alert variant="danger" className="fs-13 mb-3">
            <strong>Rejected:</strong> {doc.rejection_reason}
          </Alert>
        ) : null
      }
      headerExtra={({ record: doc }) => {
        if (!doc) return null;
        if (doc.status !== 'POSTED' || !(Number(doc.unapplied_amount) > 0)) {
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
            <span>Apply</span>
          </AppButton>
        );
      }}
      afterSections={({ record: doc, can, reload }) => (
        <SalesNoteDetailTabs
          kind="credit"
          doc={doc}
          companyId={company || doc?.company}
          can={can}
          reload={reload}
        />
      )}
    />
  );
}
