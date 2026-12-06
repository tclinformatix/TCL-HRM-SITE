'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Tab } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
import {
  CardTabs,
  CrudDetailsPage,
  FEATURE_KEYS,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { itemApi } from '../utils/itemApi';
import { ITEM_CONFIG } from '../config/module.config';
import { ITEM_DETAIL_CONFIG } from '../config/detail.config';
import CreateItemModal from '../modals/CreateItemModal';
import ItemStockPanel from './components/ItemStockPanel';
import ItemSuppliersTab from '../components/ItemSuppliersTab';
import ItemUomsTab from '../components/ItemUomsTab';
import ItemUomConversionsTab from '../components/ItemUomConversionsTab';
import ItemSerialsTab from '../components/ItemSerialsTab';
import ItemBatchesTab from '../components/ItemBatchesTab';

function ItemDetailTabs({ record, itemId }) {
  const searchParams = useSearchParams();
  const companyId = record?.company?.id ?? record?.company ?? searchParams.get('company') ?? '';

  const { can: itemCan } = useFeaturePermissions(FEATURE_KEYS.ITEM, ['view']);
  const { can: uomCan } = useFeaturePermissions(FEATURE_KEYS.UNIT_OF_MEASUREMENT, ['view']);
  const { can: convCan } = useFeaturePermissions(FEATURE_KEYS.UOM_CONVERSION, ['view']);
  const { can: serialCan } = useFeaturePermissions(FEATURE_KEYS.SERIAL, ['view']);
  const { can: batchCan } = useFeaturePermissions(FEATURE_KEYS.BATCH, ['view']);

  const tabsConfig = useMemo(() => {
    const tabs = [];
    if (itemCan?.view) {
      tabs.push({ key: 'suppliers', label: 'Suppliers', icon: 'solar:shop-broken' });
    }
    if (uomCan?.view) {
      tabs.push({ key: 'uom', label: 'Units (UOM)', icon: 'solar:ruler-pen-broken' });
    }
    if (convCan?.view) {
      tabs.push({
        key: 'uomConversion',
        label: 'UOM Conversions',
        icon: 'solar:refresh-circle-broken',
      });
    }
    if (record?.is_serial_tracked && serialCan?.view) {
      tabs.push({ key: 'serial', label: 'Serial Numbers', icon: 'solar:qr-code-broken' });
    }
    if (record?.is_batch_tracked && batchCan?.view) {
      tabs.push({ key: 'batch', label: 'Batches', icon: 'solar:box-minimalistic-broken' });
    }
    return tabs;
  }, [
    itemCan?.view,
    uomCan?.view,
    convCan?.view,
    serialCan?.view,
    batchCan?.view,
    record?.is_serial_tracked,
    record?.is_batch_tracked,
  ]);

  const [activeTab, setActiveTab] = useState('suppliers');

  useEffect(() => {
    if (tabsConfig.length > 0 && !tabsConfig.some((t) => t.key === activeTab)) {
      setActiveTab(tabsConfig[0].key);
    }
  }, [tabsConfig, activeTab]);

  return (
    <>
      {record?.is_stock_item && <ItemStockPanel companyId={companyId} itemId={itemId} />}

      {tabsConfig.length > 0 && (
        <Row className="gy-3 mt-2">
          <Col xl={12}>
            <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || tabsConfig[0].key)}>
              <Card className="mb-0 overflow-hidden shadow-sm border-0">
                <CardTabs
                  tabs={tabsConfig}
                  activeKey={activeTab}
                  onSelect={(k) => setActiveTab(k || tabsConfig[0].key)}
                />
                <Tab.Content>
                  {itemCan?.view && (
                    <Tab.Pane eventKey="suppliers" mountOnEnter unmountOnExit>
                      <ItemSuppliersTab
                        companyId={companyId}
                        itemId={itemId}
                        isActive={activeTab === 'suppliers'}
                      />
                    </Tab.Pane>
                  )}

                  {uomCan?.view && (
                    <Tab.Pane eventKey="uom" mountOnEnter unmountOnExit>
                      <ItemUomsTab companyId={companyId} isActive={activeTab === 'uom'} />
                    </Tab.Pane>
                  )}

                  {convCan?.view && (
                    <Tab.Pane eventKey="uomConversion" mountOnEnter unmountOnExit>
                      <ItemUomConversionsTab
                        companyId={companyId}
                        isActive={activeTab === 'uomConversion'}
                      />
                    </Tab.Pane>
                  )}

                  {record?.is_serial_tracked && serialCan?.view && (
                    <Tab.Pane eventKey="serial" mountOnEnter unmountOnExit>
                      <ItemSerialsTab
                        companyId={companyId}
                        itemId={itemId}
                        isActive={activeTab === 'serial'}
                      />
                    </Tab.Pane>
                  )}

                  {record?.is_batch_tracked && batchCan?.view && (
                    <Tab.Pane eventKey="batch" mountOnEnter unmountOnExit>
                      <ItemBatchesTab
                        companyId={companyId}
                        itemId={itemId}
                        isActive={activeTab === 'batch'}
                      />
                    </Tab.Pane>
                  )}
                </Tab.Content>
              </Card>
            </Tab.Container>
          </Col>
        </Row>
      )}
    </>
  );
}

function ItemDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    const from = searchParams.get('from');
    const sourceId = searchParams.get('source_id');
    const compQuery = company ? `?company=${encodeURIComponent(company)}` : '';

    let fallbackUrl = `/inventory-management/item${compQuery}`;
    if (from === 'item-sub-category' && sourceId) {
      fallbackUrl = `/inventory-management/item-sub-category/${sourceId}${compQuery}`;
    } else if (from === 'item-category' && sourceId) {
      fallbackUrl = `/inventory-management/item-category/${sourceId}${compQuery}`;
    }

    return {
      ...ITEM_DETAIL_CONFIG,
      fallbackUrl,
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={ITEM_CONFIG}
      detailConfig={detailConfig}
      api={itemApi}
      recordId={id}
      actions={actions}
      EditModal={CreateItemModal}
      afterSections={({ record }) =>
        record ? <ItemDetailTabs record={record} itemId={id} /> : null
      }
    />
  );
}

export default function ItemDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Item Details"
          message="Loading item details…"
        />
      }
    >
      <ItemDetailContent />
    </Suspense>
  );
}
