'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { CrudDetailsPage, DetailsGrid } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { formatCeil3Decimals } from '@/utils/numberFormatter';
import { assetWorkLogApi } from '../utils/assetWorkLogApi';
import { assetMeterReadingApi } from '../../asset-meter-reading/utils/assetMeterReadingApi';
import { assetFuelLogApi } from '../../asset-fuel-log/utils/assetFuelLogApi';
import { ASSET_WORK_LOG_CONFIG } from '../config/module.config';
import { ASSET_WORK_LOG_DETAIL_CONFIG } from '../config/detail.config';
import AssetWorkLogModal from '../modals/AssetWorkLogModal';

function LinkedLogReferences({ record }) {
  const meterId = record?.asset_meter_reading;
  const fuelId = record?.asset_fuel_reading;

  const { data: meterDetails } = useQuery({
    queryKey: ['erp-asset-meter-reading-ref', meterId],
    queryFn: () => assetMeterReadingApi.getById(meterId),
    enabled: Boolean(meterId),
    staleTime: 60 * 1000,
  });

  const { data: fuelDetails } = useQuery({
    queryKey: ['erp-asset-fuel-log-ref', fuelId],
    queryFn: () => assetFuelLogApi.getById(fuelId),
    enabled: Boolean(fuelId),
    staleTime: 60 * 1000,
  });

  if (!meterDetails && !fuelDetails) return null;

  return (
    <Row className="g-3 mb-3">
      {meterDetails && (
        <Col xl={fuelDetails ? 6 : 12}>
          <DetailsGrid
            sections={[
              {
                title: 'Linked Meter Reading',
                icon: 'solar:settings-broken',
                fields: [
                  {
                    label: 'Meter Type',
                    value:
                      meterDetails.meter_type === 'HOUR_METER'
                        ? 'Hour Meter'
                        : meterDetails.meter_type === 'ODOMETER'
                          ? 'Odometer'
                          : meterDetails.meter_type || '—',
                  },
                  {
                    label: 'Reading Value',
                    value:
                      meterDetails.reading_value != null
                        ? formatCeil3Decimals(meterDetails.reading_value)
                        : '—',
                    mono: true,
                  },
                  {
                    label: 'Source Note',
                    value: meterDetails.source_note || '—',
                    fullWidth: true,
                  },
                ],
              },
            ]}
          />
        </Col>
      )}

      {fuelDetails && (
        <Col xl={meterDetails ? 6 : 12}>
          <DetailsGrid
            sections={[
              {
                title: 'Linked Fuel Log',
                icon: 'solar:gas-station-broken',
                fields: [
                  {
                    label: 'Fuel Date',
                    value: fuelDetails.fuel_date
                      ? new Date(fuelDetails.fuel_date).toLocaleDateString('en-GB')
                      : '—',
                  },
                  {
                    label: 'Fuel Type',
                    value: fuelDetails.fuel_type || '—',
                  },
                  {
                    label: 'Quantity',
                    value:
                      fuelDetails.quantity != null
                        ? `${formatCeil3Decimals(fuelDetails.quantity)} ${fuelDetails.unit || ''}`.trim()
                        : '—',
                    mono: true,
                  },
                  {
                    label: 'Rate Per Unit',
                    value:
                      fuelDetails.rate_per_unit != null
                        ? formatCeil3Decimals(fuelDetails.rate_per_unit)
                        : '—',
                    mono: true,
                  },
                  {
                    label: 'Supplier',
                    value: fuelDetails.supplier_name || fuelDetails.supplier || '—',
                  },
                  {
                    label: 'Slip No',
                    value: fuelDetails.slip_no || '—',
                    mono: true,
                  },
                  {
                    label: 'Notes',
                    value: fuelDetails.notes || '—',
                    fullWidth: true,
                  },
                ],
              },
            ]}
          />
        </Col>
      )}
    </Row>
  );
}

function AssetWorkLogDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_WORK_LOG_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-work-log?${qs}`
        : '/asset-management/asset-work-log',
    };
  }, [searchParams]);

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetWorkLogModal {...props} companyId={urlCompany} />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_WORK_LOG_CONFIG}
      detailConfig={detailConfig}
      api={assetWorkLogApi}
      recordId={id}
      EditModal={BoundEditModal}
    >
      {({ record }) => <LinkedLogReferences record={record} />}
    </CrudDetailsPage>
  );
}

export default function AssetWorkLogDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Work Log Details"
          message="Loading work log..."
        />
      }
    >
      <AssetWorkLogDetailContent />
    </Suspense>
  );
}
