'use client';

import React, { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardBody, CardHeader, Table } from 'react-bootstrap';
import { CrudDetailsPage, StatusBadge, formatCurrency, showToast } from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { MESS_FOODING_MANAGEMENT_CONFIG } from '../config/module.config';
import { messFoodingManagementDetailConfig } from '../config/detail.config';
import { messFoodingHeaderFormConfig } from '../config/form.config';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';
import EditMessFoodingHeaderModal from '../modals/EditMessFoodingHeaderModal';

/**
 * Mess Fooding Management Details Page
 *
 * Implemented with universal CrudDetailsPage (Archetype A):
 * - Declarative DetailsHeader with full workflow actions (Edit, Submit, Finalize, Export PDF, Delete, History)
 * - Declarative KPI summary cards (Disbursed, Payroll Due, Collected by Payroll, Net Balance)
 * - Contextual details sections & payroll collection breakdown when payroll has collected against this header
 * - Declarative multi-tab engine mounting CollectionRecordsTab and DisbursementsTab
 */
export default function MessFoodingManagementDetailsPage() {
  const params = useParams();
  const id = params?.id;
  const queryClient = useQueryClient();

  const customHandlers = useMemo(
    () => ({
      export: async () => {
        try {
          const queryKey = [
            MESS_FOODING_MANAGEMENT_CONFIG.queryKey ||
              MESS_FOODING_MANAGEMENT_CONFIG.featureName,
            'details',
            id,
          ];
          const cached = queryClient.getQueryData(queryKey);
          const rec = cached || (id ? await messFoodingManagementApi.getById(id) : null);
          const payPeriodId =
            rec?.pay_period_information?.id ?? rec?.pay_period_id ?? rec?.pay_period;
          const headerId = rec?.pk ?? rec?.id ?? id;

          if (!payPeriodId) {
            showToast('Pay period information is missing for PDF export.', 'warning');
            return;
          }

          await messFoodingManagementApi.exportPdf({
            pay_period_id: payPeriodId,
            mess_fooding_header_id: headerId,
          });
          showToast('Exported PDF report successfully.', 'success');
        } catch (err) {
          showToast(err?.message || 'Failed to export PDF report.', 'danger');
        }
      },
    }),
    [id, queryClient]
  );

  const renderPayrollCollections = ({ record }) => {
    const collections = record?.payroll_collections;
    if (!Array.isArray(collections) || collections.length === 0) return null;

    return (
      <Card className="mb-3">
        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:bill-check-broken" className="text-success fs-18" />
            <h6 className="mb-0 fw-bold text-body-emphasis">Collected by Payroll</h6>
          </div>
          <span className="fs-12 text-muted">
            {collections.length} payroll {collections.length === 1 ? 'run' : 'runs'}
          </span>
        </CardHeader>
        <CardBody className="p-3">
          <div className="table-responsive border rounded">
            <Table hover size="sm" className="mb-0 align-middle">
              <thead className="bg-body-tertiary">
                <tr>
                  <th>Payroll Run</th>
                  <th className="text-center">Employees</th>
                  <th>Voucher</th>
                  <th>Voucher Status</th>
                  <th className="text-end">Collected</th>
                </tr>
              </thead>
              <tbody>
                {collections.map((item, idx) => (
                  <tr key={item.voucher_no || item.payroll_run_name || idx}>
                    <td className="fw-semibold text-body">{item.payroll_run_name || '—'}</td>
                    <td className="text-center font-monospace">{item.employee_count ?? 0}</td>
                    <td className="font-monospace">{item.voucher_no || '—'}</td>
                    <td>
                      <StatusBadge value={item.voucher_status || 'Not Posted'} />
                    </td>
                    <td className="text-end fw-semibold font-monospace text-success text-nowrap">
                      {formatCurrency(item.amount ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <CrudDetailsPage
      config={MESS_FOODING_MANAGEMENT_CONFIG}
      detailConfig={messFoodingManagementDetailConfig}
      formConfig={messFoodingHeaderFormConfig}
      EditModal={EditMessFoodingHeaderModal}
      api={messFoodingManagementApi}
      customHandlers={customHandlers}
      afterSections={renderPayrollCollections}
    />
  );
}
