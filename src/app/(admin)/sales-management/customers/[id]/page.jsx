'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from 'react-bootstrap';
import { AppButton, CrudDetailsPage, useModal } from '@/core';
import { CUSTOMERS_CONFIG } from '../config/module.config';
import {
  CUSTOMERS_DETAIL_CONFIG,
  buildCustomerStats,
} from '../config/detail.config';
import { customersCrudApi } from '../utils/customerApi';
import CustomerModal from '../modals/CustomerModal';
import CreditHoldModal from '../modals/CreditHoldModal';
import {
  CustomerAddressesTab,
  CustomerContactsTab,
  CustomerSectionTable,
} from '../components/detailRenderers';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const holdModal = useModal();
  const [cachedRecord, setCachedRecord] = useState(null);

  const { data: overviewRes, refetch: refetchOverview } = useQuery({
    queryKey: ['customer-overview-360', id],
    enabled: Boolean(id),
    staleTime: 15_000,
    queryFn: async () => {
      const res = await customersCrudApi.getOverview(id);
      return res?.data ?? res;
    },
  });

  const handleReloadAll = useCallback(
    async (reload) => {
      queryClient.invalidateQueries({ queryKey: ['customer-overview-360', id] });
      await Promise.all([reload?.(), refetchOverview()]);
    },
    [queryClient, id, refetchOverview]
  );

  const tabs = useMemo(() => {
    const baseTabs = [
      {
        key: 'contacts',
        label: 'Contacts',
        icon: 'solar:phone-calling-broken',
        badge: cachedRecord?.contacts?.length || 0,
        guideAnchor: 'customers/detail.tab.contacts',
        component: CustomerContactsTab,
      },
      {
        key: 'addresses',
        label: 'Addresses',
        icon: 'solar:map-point-broken',
        badge: cachedRecord?.addresses?.length || 0,
        guideAnchor: 'customers/detail.tab.addresses',
        component: CustomerAddressesTab,
      },
    ];

    const dynamicTabs = (overviewRes?.sections || []).map((section) => {
      const SectionTab = () => <CustomerSectionTable rows={section.rows} />;
      return {
        key: section.key,
        label: section.label,
        icon: 'solar:document-text-broken',
        badge: section.rows?.length || 0,
        component: SectionTab,
      };
    });

    return [...baseTabs, ...dynamicTabs];
  }, [cachedRecord?.contacts?.length, cachedRecord?.addresses?.length, overviewRes]);

  return (
    <CrudDetailsPage
      config={CUSTOMERS_CONFIG}
      api={customersCrudApi}
      detailsConfig={CUSTOMERS_DETAIL_CONFIG}
      title={(rec) => {
        if (rec && cachedRecord?.id !== rec.id) {
          setCachedRecord(rec);
        }
        return (
          <span className="d-inline-flex align-items-center gap-2 flex-wrap">
            <span>{rec?.customer_name || 'Customer'}</span>
            {rec?.customer_type_display && (
              <Badge bg="soft-info" className="text-info fs-12 fw-medium">
                {rec.customer_type_display}
              </Badge>
            )}
            {rec?.credit_hold && (
              <Badge bg="soft-danger" className="text-danger fs-12 fw-medium">
                Credit hold
              </Badge>
            )}
          </span>
        );
      }}
      subtitle={(rec) =>
        [rec?.customer_code, rec?.customer_group_name]
          .filter(Boolean)
          .join(' · ') || 'Sales Management'
      }
      status={(rec) => (rec?.is_active ? 'ACTIVE' : 'INACTIVE')}
      status_display={(rec) => (rec?.is_active ? 'Active' : 'Inactive')}
      stats={buildCustomerStats(overviewRes)}
      tabs={tabs}
      defaultTab="contacts"
      EditModal={CustomerModal}
      onUpdateSuccess={() => handleReloadAll()}
      headerExtra={({ record, can }) =>
        record && can?.creditHold ? (
          <AppButton
            variant={record.credit_hold ? 'soft-success' : 'soft-danger'}
            size="sm"
            icon={
              record.credit_hold
                ? 'solar:lock-unlocked-broken'
                : 'solar:lock-keyhole-broken'
            }
            onClick={holdModal.show}
          >
            <span>
              {record.credit_hold ? 'Release Credit Hold' : 'Put On Credit Hold'}
            </span>
          </AppButton>
        ) : null
      }
      extraModals={({ record, reload }) => (
        <CreditHoldModal
          show={holdModal.open}
          onHide={holdModal.hide}
          customer={record}
          onSaved={() => handleReloadAll(reload)}
        />
      )}
    />
  );
}
