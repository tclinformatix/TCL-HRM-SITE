'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import {
  CrudDetailsPage,
  CrudTabs,
  DetailsCard,
  DetailsField,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { CapsuleList, capabilityToCapsule } from '../components/Capsules';
import { VENDORS_CONFIG } from '../config/module.config';
import { VENDORS_DETAIL_CONFIG } from '../config/detail.config';
import { vendorCrudApi, withCompanyScope } from '../utils/vendorApi';
import VendorModal from '../modals/VendorModal';
import VendorTypesTab from './VendorTypesTab';
import VendorCapabilitiesTab from './VendorCapabilitiesTab';

function VendorDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company') || searchParams.get('company_id') || '';

  const scopedApi = useMemo(
    () => withCompanyScope(vendorCrudApi, urlCompany),
    [urlCompany]
  );

  const detailConfig = useMemo(
    () => ({
      ...VENDORS_DETAIL_CONFIG,
      fallbackUrl: urlCompany
        ? `/vendor-management/vendors?company=${urlCompany}`
        : '/vendor-management/vendors',
    }),
    [urlCompany]
  );

  return (
    <CrudDetailsPage
      config={VENDORS_CONFIG}
      detailConfig={detailConfig}
      api={scopedApi}
      recordId={id}
      EditModal={VendorModal}
      afterSections={({ record }) => {
        if (!record) return null;
        const typeCapsules = (record.type_assignments || []).map((assignment) => ({
          key: assignment.id,
          label: assignment.vendor_type_name,
          variant: 'info',
          icon: 'solar:tag-broken',
        }));
        const capabilityCapsules = (record.capabilities || []).map(capabilityToCapsule);

        return (
          <Row className="g-3 mb-3">
            <Col xl={12}>
              <DetailsCard
                title="Types & Capabilities Summary"
                icon="solar:tag-broken"
                guideAnchor="vendors/detail.tags"
              >
                <DetailsField label="Types" xl={12} lg={12} sm={12}>
                  <CapsuleList
                    items={typeCapsules}
                    variant="info"
                    emptyText="No types assigned"
                  />
                </DetailsField>
                <DetailsField label="Delivers" xl={12} lg={12} sm={12}>
                  <CapsuleList
                    items={capabilityCapsules}
                    emptyText="Nothing tagged yet"
                  />
                </DetailsField>
              </DetailsCard>
            </Col>
          </Row>
        );
      }}
    >
      {({ record, can, reload, editModal }) => {
        if (!record) return null;
        const effectiveCompanyId = urlCompany || record.company || '';

        const tabs = [
          {
            key: 'types',
            label: 'Types',
            icon: 'solar:tag-broken',
            badge: (rec) => rec?.type_assignments?.length || 0,
            guideAnchor: 'vendors/detail.tab.types',
          },
          {
            key: 'capabilities',
            label: 'Capabilities',
            icon: 'solar:box-broken',
            badge: (rec) => rec?.capabilities?.length || 0,
            guideAnchor: 'vendors/detail.tab.capabilities',
          },
        ];

        return (
          <Row className="g-3 mb-3">
            <Col xl={12}>
              <CrudTabs
                tabs={tabs}
                tabKey="tab"
                defaultTab="types"
                can={can}
                record={record}
                reload={reload}
              >
                {({ activeTab }) =>
                  activeTab === 'capabilities' ? (
                    <VendorCapabilitiesTab
                      vendorId={record.id}
                      companyId={effectiveCompanyId}
                      capabilities={record.capabilities || []}
                      can={can}
                      onChanged={reload}
                      onEditTags={editModal.show}
                    />
                  ) : (
                    <VendorTypesTab
                      vendorId={record.id}
                      companyId={effectiveCompanyId}
                      assignments={record.type_assignments || []}
                      can={can}
                      onChanged={reload}
                    />
                  )
                }
              </CrudTabs>
            </Col>
          </Row>
        );
      }}
    </CrudDetailsPage>
  );
}

export default function VendorDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Vendor Management"
          title="Vendor Details"
          message="Loading vendor details..."
        />
      }
    >
      <VendorDetailContent />
    </Suspense>
  );
}
