'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  CrudListPage,
  KpiTile,
  guideAnchor,
  useCrudList,
} from '@/core';
import { formatAmount } from '@/utils/numberFormatter';
import { cashApi } from './utils/cashApi';
import { CASH_MANAGEMENT_CONFIG } from './config/module.config';
import { useTableConfig } from './hooks/useTableConfig';
import RestrictCashModal from './modals/RestrictCashModal';

export default function CashManagementPage() {
  const crud = useCrudList(CASH_MANAGEMENT_CONFIG, cashApi);
  const { columns } = useTableConfig();

  const { data: bankAccounts = [] } = useQuery({
    queryKey: ['cash-management-bank-accounts', crud.company],
    enabled: Boolean(crud.company),
    staleTime: 60_000,
    queryFn: () => cashApi.getBankAccounts(crud.company),
  });

  const enrichedItems = useMemo(() => {
    const records = crud.records || [];
    if (!bankAccounts.length) return records;
    const byId = new Map(bankAccounts.map((b) => [String(b.id), b]));
    return records.map((item) => {
      const details = byId.get(String(item.bank_account));
      if (!details) return item;
      return {
        ...item,
        bank_name: item.bank_name || details.bank_name || details.account_name,
        account_number: item.account_number || details.account_number,
      };
    });
  }, [crud.records, bankAccounts]);

  const totals = crud.rawData?.totals || null;

  const kpiStrip =
    crud.company && totals ? (
      <Row className="g-2 mb-3" {...guideAnchor('cash-management.kpis')}>
        <Col xs={12} sm={6} md={3}>
          <KpiTile
            icon="solar:wallet-money-broken"
            label="GL Balance"
            value={formatAmount(totals.gl_balance)}
            variant="primary"
          />
        </Col>
        <Col xs={12} sm={6} md={3}>
          <KpiTile
            icon="solar:lock-keyhole-broken"
            label="Restricted"
            value={formatAmount(totals.restricted)}
            variant="warning"
          />
        </Col>
        <Col xs={12} sm={6} md={3}>
          <KpiTile
            icon="solar:bill-list-broken"
            label="Outstanding Cheques"
            value={formatAmount(totals.outstanding_cheques)}
            variant="info"
          />
        </Col>
        <Col xs={12} sm={6} md={3}>
          <KpiTile
            icon="solar:hand-money-broken"
            label="Available"
            value={formatAmount(totals.available)}
            variant="success"
          />
        </Col>
      </Row>
    ) : null;

  return (
    <CrudListPage
      config={CASH_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      canCreate={Boolean(crud.can?.update)}
      createLabel="Restrict Cash"
      CreateModal={RestrictCashModal}
      createModalProps={{ bankAccounts }}
      beforeTable={kpiStrip}
      tableProps={{ data: enrichedItems }}
    />
  );
}
