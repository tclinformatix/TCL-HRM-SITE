'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Nav, Tab } from 'react-bootstrap';
import { IconifyIcon, showToast, useCompanySolver } from '@/core';
import { stockAnalyticsApi, stockManagementApi } from '../utils/stock-managementApi';
import { useStockAnalyticsTableConfig } from '../hooks/useStockAnalyticsTableConfig';
import { useThemeMode } from './analytics/useThemeMode';
import {
  defaultAnalyticsDateRange,
  getAnalyticsThemeTokens,
} from './analytics/analyticsChartConfigs';
import AnalyticsFilterBar from './analytics/AnalyticsFilterBar';
import ValuationAnalyticsView from './analytics/ValuationAnalyticsView';
import AgingAnalyticsView from './analytics/AgingAnalyticsView';
import AbcAnalyticsView from './analytics/AbcAnalyticsView';
import GlReconAnalyticsView from './analytics/GlReconAnalyticsView';

const HAS_STOCK_OPTIONS = [{ value: 'true', label: 'In Stock Only' }];

const StockAnalyticsTab = ({
  companyId: propCompanyId,
  showAlert: propShowAlert,
  onInvestigate: propOnInvestigate,
} = {}) => {
  const router = useRouter();
  const showAlert = useCallback(
    (msg, variant = 'danger') => {
      if (typeof propShowAlert === 'function') {
        propShowAlert(msg, variant);
      } else {
        showToast(msg, variant);
      }
    },
    [propShowAlert]
  );

  const { companyId: company, handleCompanyChange } = useCompanySolver(
    stockAnalyticsApi.getUtils,
    {
      companyId: propCompanyId,
      autoSelectFirst: true,
      syncUrl: true,
      urlKey: 'company_id',
    }
  );

  const onInvestigate = useCallback(() => {
    if (typeof propOnInvestigate === 'function') {
      propOnInvestigate();
      return;
    }
    const qs = new URLSearchParams({ tab: 'ledger', page: '1' });
    if (company) qs.set('company_id', company);
    router.push(`/inventory-management/stock-management?${qs.toString()}`);
  }, [propOnInvestigate, company, router]);

  const themeMode = useThemeMode();
  const isDark = themeMode === 'dark';
  const { labelColor, borderColor } = getAnalyticsThemeTokens(isDark);

  const {
    warehouseValuationColumns,
    itemValuationColumns,
    itemAgingColumns,
    abcClassificationColumns,
  } = useStockAnalyticsTableConfig();

  const [subTab, setSubTab] = useState('valuation');
  const [warehouse, setWarehouse] = useState('');
  const [warehouseLabel, setWarehouseLabel] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [statusLabel, setStatusLabel] = useState('');
  const [hasStock, setHasStock] = useState('true');
  const [valuationPage, setValuationPage] = useState(1);
  const [valuationPageSize, setValuationPageSize] = useState(10);
  const [valuationSearchText, setValuationSearchText] = useState('');
  const [valuationSearch, setValuationSearch] = useState('');
  const [dateFrom, setDateFrom] = useState(() => defaultAnalyticsDateRange().dateFrom);
  const [dateTo, setDateTo] = useState(() => defaultAnalyticsDateRange().dateTo);

  const [valuationData, setValuationData] = useState(null);
  const [agingData, setAgingData] = useState(null);
  const [abcData, setAbcData] = useState(null);
  const [glReconData, setGlReconData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setValuationPage(1);
      setValuationSearch(valuationSearchText.trim());
    }, 450);
    return () => clearTimeout(timer);
  }, [valuationSearchText]);

  useEffect(() => {
    setValuationPage(1);
    setValuationSearchText('');
    setValuationSearch('');
  }, [company]);

  const fetchValuation = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    try {
      const res = await stockManagementApi.fetchValuation(
        company,
        valuationPageSize,
        valuationPage,
        {
          warehouse,
          stock_status: stockStatus,
          has_stock: hasStock,
          search: valuationSearch,
        }
      );
      setValuationData(res);
    } catch (err) {
      showAlert(err.message || 'Failed to fetch valuation analytics.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [
    company,
    warehouse,
    stockStatus,
    hasStock,
    valuationPage,
    valuationPageSize,
    valuationSearch,
    showAlert,
  ]);

  const fetchAging = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    try {
      const res = await stockManagementApi.fetchAging(company, { warehouse });
      setAgingData(res);
    } catch (err) {
      showAlert(err.message || 'Failed to fetch aging analytics.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [company, warehouse, showAlert]);

  const fetchABC = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    try {
      const res = await stockManagementApi.fetchABC(company, {
        warehouse,
        date_from: dateFrom,
        date_to: dateTo,
      });
      setAbcData(res);
    } catch (err) {
      showAlert(err.message || 'Failed to fetch ABC classification.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [company, warehouse, dateFrom, dateTo, showAlert]);

  const fetchGLRecon = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    try {
      const res = await stockManagementApi.fetchGLRecon(company);
      setGlReconData(res);
    } catch (err) {
      showAlert(err.message || 'Failed to fetch GL reconciliation.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [company, showAlert]);

  useEffect(() => {
    if (subTab === 'valuation') fetchValuation();
    if (subTab === 'aging') fetchAging();
    if (subTab === 'abc') fetchABC();
    if (subTab === 'gl-recon') fetchGLRecon();
  }, [subTab, fetchValuation, fetchAging, fetchABC, fetchGLRecon]);

  useEffect(() => {
    if (!company) return;
    let alive = true;
    stockManagementApi
      .fetchGLRecon(company)
      .then((res) => {
        if (alive) setGlReconData(res);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [company]);

  const handleResetFilters = () => {
    setWarehouse('');
    setWarehouseLabel('');
    setStockStatus('');
    setStatusLabel('');
    setHasStock('true');
    setValuationPage(1);
    setValuationSearchText('');
    setValuationSearch('');
    const range = defaultAnalyticsDateRange();
    setDateFrom(range.dateFrom);
    setDateTo(range.dateTo);
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (warehouse) count++;
    if (subTab === 'valuation') {
      if (stockStatus) count++;
      if (hasStock === 'true') count++;
    }
    if (subTab === 'abc') {
      if (dateFrom) count++;
      if (dateTo) count++;
    }
    return count;
  }, [warehouse, stockStatus, hasStock, dateFrom, dateTo, subTab]);

  const appliedFilters = useMemo(() => {
    const applied = [];
    if (warehouse) {
      applied.push({
        key: 'warehouse',
        label: 'Warehouse',
        value: warehouseLabel || warehouse,
      });
    }
    if (subTab === 'valuation') {
      if (stockStatus) {
        applied.push({
          key: 'stock_status',
          label: 'Stock Status',
          value: statusLabel || stockStatus,
        });
      }
      if (hasStock === 'true') {
        applied.push({
          key: 'has_stock',
          label: 'In Stock Only',
          value: HAS_STOCK_OPTIONS.find((o) => o.value === hasStock)?.label ?? hasStock,
        });
      }
    }
    if (subTab === 'abc') {
      if (dateFrom) applied.push({ key: 'date_from', label: 'Date From', value: dateFrom });
      if (dateTo) applied.push({ key: 'date_to', label: 'Date To', value: dateTo });
    }
    return applied;
  }, [warehouse, stockStatus, hasStock, dateFrom, dateTo, subTab, warehouseLabel, statusLabel]);

  const handleRemoveFilter = (key) => {
    if (key === 'warehouse') {
      setWarehouse('');
      setWarehouseLabel('');
    }
    if (key === 'stock_status') {
      setStockStatus('');
      setStatusLabel('');
    }
    if (key === 'has_stock') setHasStock('');
    if (key === 'date_from') setDateFrom('');
    if (key === 'date_to') setDateTo('');
  };

  return (
    <div className="px-3 pt-2 pb-3">
      <style>{`
        .analytics-card-title { font-family: 'Outfit', sans-serif; letter-spacing: 0.5px; }
        .analytics-tab-container {
          background: ${isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(243, 244, 246, 0.8)'};
          backdrop-filter: blur(10px);
          border: 1px solid ${borderColor};
          padding: 5px;
          border-radius: 30px;
          display: inline-flex;
          align-items: center;
          margin-bottom: 24px;
          box-shadow: 0 4px 20px -5px rgba(0, 0, 0, 0.05);
        }
        .analytics-pill-tab { border: none !important; margin-bottom: 0 !important; padding-bottom: 0 !important; gap: 4px !important; }
        .analytics-pill-tab .nav-item { margin: 0; }
        .analytics-pill-tab .nav-link {
          font-family: 'Outfit', sans-serif;
          font-weight: 600;
          font-size: 13px;
          color: ${labelColor} !important;
          padding: 8px 18px;
          border-radius: 25px;
          border: none;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          background: transparent;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .analytics-pill-tab .nav-link:hover {
          color: #4f46e5 !important;
          background: ${isDark ? 'rgba(79, 70, 229, 0.15)' : 'rgba(79, 70, 229, 0.08)'};
        }
        .analytics-pill-tab .nav-link.active {
          background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%) !important;
          color: #ffffff !important;
          box-shadow: 0 4px 12px rgba(79, 70, 229, 0.35);
        }
        .kpi-gradient-1 { background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%); }
        [data-bs-theme="dark"] .kpi-gradient-1 { background: linear-gradient(135deg, #1e1b4b 0%, #111827 100%); }
        .kpi-gradient-2 { background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%); }
        [data-bs-theme="dark"] .kpi-gradient-2 { background: linear-gradient(135deg, #064e3b 0%, #111827 100%); }
        .kpi-gradient-3-danger { background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); }
        [data-bs-theme="dark"] .kpi-gradient-3-danger { background: linear-gradient(135deg, #451a03 0%, #111827 100%); }
        .kpi-gradient-3-success { background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); }
        [data-bs-theme="dark"] .kpi-gradient-3-success { background: linear-gradient(135deg, #172554 0%, #111827 100%); }
        .kpi-gradient-warning { background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); }
        [data-bs-theme="dark"] .kpi-gradient-warning { background: linear-gradient(135deg, #78350f 0%, #111827 100%); }
      `}</style>

      <AnalyticsFilterBar
        company={company}
        onCompanyChange={(val) => {
          setWarehouse('');
          setWarehouseLabel('');
          handleCompanyChange(val);
        }}
        subTab={subTab}
        glReconData={glReconData}
        onInvestigate={onInvestigate}
        warehouse={warehouse}
        onWarehouseChange={(val) => {
          setValuationPage(1);
          setWarehouse(val);
          if (!val) setWarehouseLabel('');
        }}
        onWarehouseOptionResolved={(opt) => setWarehouseLabel(opt?.label || '')}
        stockStatus={stockStatus}
        onStockStatusChange={(val) => {
          setValuationPage(1);
          setStockStatus(val);
          if (!val) setStatusLabel('');
        }}
        onStatusOptionResolved={(opt) => setStatusLabel(opt?.label || '')}
        hasStock={hasStock}
        onHasStockChange={(val) => {
          setValuationPage(1);
          setHasStock(val);
        }}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={handleRemoveFilter}
        onResetFilters={handleResetFilters}
      />

      <Tab.Container activeKey={subTab} onSelect={(k) => setSubTab(k || 'valuation')}>
        <div className="analytics-tab-container">
          <Nav variant="pills" className="analytics-pill-tab">
            <Nav.Item>
              <Nav.Link eventKey="valuation">
                <IconifyIcon icon="solar:chart-square-broken" className="fs-16" /> Valuation
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="aging">
                <IconifyIcon icon="solar:hourglass-broken" className="fs-16" /> Aging
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="abc">
                <IconifyIcon icon="solar:ranking-broken" className="fs-16" /> ABC Analysis
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="gl-recon">
                <IconifyIcon icon="solar:wallet-money-broken" className="fs-16" /> GL Reconciliation
              </Nav.Link>
            </Nav.Item>
          </Nav>
        </div>

        <Tab.Content>
          <Tab.Pane eventKey="valuation">
            <ValuationAnalyticsView
              company={company}
              loading={loading}
              valuationData={valuationData}
              isDark={isDark}
              warehouseValuationColumns={warehouseValuationColumns}
              itemValuationColumns={itemValuationColumns}
              valuationSearchText={valuationSearchText}
              onSearchChange={setValuationSearchText}
              valuationPage={valuationPage}
              onPageChange={setValuationPage}
              valuationPageSize={valuationPageSize}
              onPageSizeChange={(size) => {
                setValuationPageSize(size);
                setValuationPage(1);
              }}
            />
          </Tab.Pane>

          <Tab.Pane eventKey="aging">
            <AgingAnalyticsView
              company={company}
              loading={loading}
              agingData={agingData}
              isDark={isDark}
              itemAgingColumns={itemAgingColumns}
            />
          </Tab.Pane>

          <Tab.Pane eventKey="abc">
            <AbcAnalyticsView
              company={company}
              loading={loading}
              abcData={abcData}
              isDark={isDark}
              abcClassificationColumns={abcClassificationColumns}
            />
          </Tab.Pane>

          <Tab.Pane eventKey="gl-recon">
            <GlReconAnalyticsView
              loading={loading}
              glReconData={glReconData}
              isDark={isDark}
              onInvestigate={onInvestigate}
            />
          </Tab.Pane>
        </Tab.Content>
      </Tab.Container>
    </div>
  );
};

export default StockAnalyticsTab;
