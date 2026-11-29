'use client'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useCallback, useEffect, useMemo, useState } from 'react'
import { Row, Col, Card, CardBody, Form, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import SmartTableSection from '@/components/table/SmartTableSection'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CompanyFilter from '@/components/ui/CompanyFilter'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import { formatNumber } from '@/utils/numberFormatter'
import { inventoryReportApi } from '../utils/inventoryReportApi'

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

/** Map a ledger row's source document to a route so the reference is clickable. */
const sourceLink = (record) => {
  if (record.grn) return { label: `GRN ${record.grn_no || ''}`, href: `/inventory-management/manage-meterials-received/${record.grn}`, variant: 'primary' }
  if (record.material_issue) return { label: `Issue ${record.material_issue_no || ''}`, href: `/inventory-management/material-issue/${record.material_issue}`, variant: 'danger' }
  if (record.stock_transfer) return { label: `Transfer ${record.stock_transfer_no || ''}`, href: `/inventory-management/stock-transfer/${record.stock_transfer}`, variant: 'info' }
  if (record.stock_adjustment) return { label: `Adjust ${record.stock_adjustment_no || ''}`, href: `/inventory-management/stock-adjustment/${record.stock_adjustment}`, variant: 'warning' }
  if (record.opening_stock) return { label: `Opening ${record.opening_stock_no || ''}`, href: `/inventory-management/opening-stock/${record.opening_stock}`, variant: 'secondary' }
  return null
}

/**
 * StockLedgerReport — accounting-style drill-down: All Warehouses → Warehouse →
 * Item → the item's stock ledger. A breadcrumb tracks the path (like the Financial
 * Reports movement drill); the leaf shows running balances, source-document links,
 * a period summary card and a CSV export.
 */
const StockLedgerReport = ({ companyId, companyOptions, onCompanyChange }) => {
  // Drill path: [] = warehouse list · [wh] = items · [wh, item] = ledger leaf
  const [path, setPath] = useState([])
  const [warehouses, setWarehouses] = useState([])

  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [loading, setLoading] = useState(false)

  const wh = path[0] || null
  const item = path[1] || null

  // Options
  // Paginated warehouses: the dropdown pages on its own; the card grid shows page 1
  // and appends further pages on demand.
  const warehouseField = useUtilsOptions(inventoryReportApi.getLedgerUtils, 'warehouses', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const [extraWarehouses, setExtraWarehouses] = useState([])
  const [warehousePage, setWarehousePage] = useState({ page: 1, hasMore: false })
  useEffect(() => {
    setExtraWarehouses([])
    setWarehousePage({ page: 1, hasMore: warehouseField.hasMore })
  }, [warehouseField.options, warehouseField.hasMore])
  useEffect(() => {
    setWarehouses([...warehouseField.options, ...extraWarehouses])
  }, [warehouseField.options, extraWarehouses])
  const loadMoreWarehouses = async () => {
    try {
      const res = await warehouseField.fetchOptions('', warehousePage.page + 1)
      setExtraWarehouses((prev) => [...prev, ...res.results])
      setWarehousePage({ page: warehousePage.page + 1, hasMore: Boolean(res.next) })
    } catch (e) {
      showToast(e.message || 'Failed to load more warehouses.', 'danger')
    }
  }

  // Reset the drill when the company changes
  useEffect(() => { setPath([]); setPage(1) }, [companyId])

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      if (!wh) {
        // Warehouse level — list from utils (value not needed to navigate)
        setRows([])
        setPagination(EMPTY_PAGINATION)
      } else if (wh && !item) {
        const res = await inventoryReportApi.fetchBalance(companyId, pageSize, page, { warehouse: wh.id, has_stock: 'true' })
        setRows(res?.results || [])
        setPagination({ currentPage: res?.current_page ?? 1, totalPage: res?.total_pages ?? 1, previousPage: res?.previous, nextPage: res?.next, totalRecords: res?.count ?? 0 })
      } else {
        const res = await inventoryReportApi.fetchLedger(companyId, pageSize, page, {
          warehouse: wh.id, item: item.id, date_from: dateFrom, date_to: dateTo,
        })
        setRows(res?.results || [])
        setPagination({ currentPage: res?.current_page ?? 1, totalPage: res?.total_pages ?? 1, previousPage: res?.previous, nextPage: res?.next, totalRecords: res?.count ?? 0 })
      }
    } catch (e) {
      showToast(e.message || 'Failed to load ledger data.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, wh, item, page, pageSize, dateFrom, dateTo])

  useEffect(() => { load() }, [load])

  // Period summary from the current leaf rows
  const summary = useMemo(() => {
    if (!item) return null
    let inQty = 0, outQty = 0, inVal = 0, outVal = 0
    rows.forEach((r) => {
      inQty += Number(r.quantity_in || 0); outQty += Number(r.quantity_out || 0)
      if (Number(r.quantity_in) > 0) inVal += Number(r.total_cost || 0)
      if (Number(r.quantity_out) > 0) outVal += Number(r.total_cost || 0)
    })
    const closing = rows.length ? rows[rows.length - 1] : null
    return { inQty, outQty, inVal, outVal, closingQty: closing?.running_quantity, closingVal: closing?.running_value }
  }, [rows, item])

  const exportCsv = useCallback(() => {
    if (!rows.length) return
    const head = item
      ? ['Date', 'Movement', 'In', 'Out', 'Unit Cost', 'Running Qty', 'Running Value', 'Source']
      : ['Item', 'SKU', 'Status', 'On Hand', 'ATP', 'Value']
    const lines = rows.map((r) => item
      ? [r.date, r.movement_type_display || r.movement_type, r.quantity_in, r.quantity_out, r.unit_cost, r.running_quantity, r.running_value, (sourceLink(r)?.label || '')]
      : [r.item_name, r.item_sku, r.stock_status, r.quantity, r.available_to_promise, r.total_value])
    const csv = [head, ...lines].map((row) => row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `stock-ledger${item ? `-${item.sku || item.id}` : ''}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [rows, item])

  const warehouseOptions = warehouseField.options

  // Columns for the item level and the ledger leaf
  const itemColumns = useMemo(() => [
    {
      key: 'item_name',
      label: 'Item',
      render: (v, r) => (
        <div>
          <div className="fw-semibold text-dark">{v}</div>
          <div className="text-muted font-monospace fs-12">{r.item_sku} · {r.item_category || 'Uncategorized'}</div>
        </div>
      ),
    },
    {
      key: 'stock_status',
      label: 'Status',
      align: 'center',
      render: (v) => <Badge bg={v === 'AVAILABLE' ? 'success' : v === 'QUARANTINE' ? 'warning' : 'danger'}>{v}</Badge>,
    },
    {
      key: 'quantity',
      label: 'On Hand',
      align: 'end',
      render: (v) => <span className="font-monospace">{fmt(v)}</span>,
    },
    {
      key: 'total_value',
      label: 'Value',
      align: 'end',
      render: (v, r) => (
        <div className="text-end">
          <div className="font-monospace fw-bold text-dark">{fmt(v)}</div>
          <div className="text-muted font-monospace fs-12">Avg {fmt(r.average_unit_cost)}</div>
        </div>
      ),
    },
  ], [])

  const ledgerColumns = useMemo(() => [
    {
      key: 'date',
      label: 'Date & Movement',
      render: (v, r) => (
        <div style={{ minWidth: 150 }}>
          <div className="font-monospace fw-semibold fs-12 text-dark">{v ? new Date(v).toLocaleDateString('en-GB') : '—'}</div>
          <Badge bg="light" className="text-dark border fw-semibold fs-10 mt-1">{r.movement_type_display || r.movement_type}</Badge>
          {r.is_reversal && <Badge bg="soft-danger" className="text-danger ms-1 fs-10">REV</Badge>}
        </div>
      ),
    },
    {
      key: 'quantity_in',
      label: 'In / Out',
      align: 'end',
      render: (v, r) => {
        const isIn = Number(r.quantity_in) > 0
        return (
          <div className={`font-monospace fw-bold ${isIn ? 'text-success' : 'text-danger'}`}>
            {isIn ? `+${fmt(r.quantity_in)}` : `-${fmt(r.quantity_out)}`}
            <div className="text-muted fs-11">@ {fmt(r.unit_cost)}</div>
          </div>
        )
      },
    },
    {
      key: 'running_quantity',
      label: 'Running Balance',
      align: 'end',
      render: (v, r) => (
        <div className="text-end">
          <div className="font-monospace fw-bold text-dark">Qty {fmt(v)}</div>
          <div className="text-muted font-monospace fs-11">Val {fmt(r.running_value)}</div>
        </div>
      ),
    },
    {
      key: 'source',
      label: 'Source',
      render: (v, r) => {
        const s = sourceLink(r)
        if (!s && !r.grn_no) return <span className="text-muted">—</span>
        return s
          ? <a href={s.href} target="_blank" rel="noopener noreferrer" className={`badge bg-soft-${s.variant} text-${s.variant} text-decoration-none`}>{s.label}</a>
          : <Badge bg="soft-primary" className="text-primary">{r.grn_no}</Badge>
      },
    },
  ], [])

  const goRoot = () => setPath([])
  const goWarehouse = () => setPath(path.slice(0, 1))

  return (
    <div className="p-3">
      {/* Filters */}
      <FilterContainer activeFilterCount={(dateFrom ? 1 : 0) + (dateTo ? 1 : 0)} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4} className="d-flex">
            <CompanyFilter className="w-100" options={companyOptions} value={companyId} onChange={(e) => onCompanyChange(e.target.value)} placeholder="Select company…" />
          </Col>
          <Col xs={12} sm={6} md={4}>
            <UniversalSearchableDropdown className="w-100" {...warehouseField.dropdownProps} options={warehouseOptions} value={wh?.id || ''} label="Warehouse" onChange={(e, picked) => {
              const w = warehouses.find((x) => String(x.id) === String(e.target.value)) || warehouseField.optionOf(e.target.value) || picked
              setPath(w ? [{ id: w.id, code: w.code, name: w.name }] : [])
              setPage(1)
            }} placeholder="All warehouses" showIcon={false} disabled={!companyId} />
          </Col>
          {item && (
            <>
              <Col xs={6} sm={3} md={2}>
                <Form.Label className="mb-1">Date From</Form.Label>
                <UniversalDatePicker type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} style={{ height: 38 }} />
              </Col>
              <Col xs={6} sm={3} md={2}>
                <Form.Label className="mb-1">Date To</Form.Label>
                <UniversalDatePicker type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} style={{ height: 38 }} />
              </Col>
            </>
          )}
        </Row>
        <Row className="mt-2"><Col xs={12} className="d-flex justify-content-end">
          <AppButton variant="success" size="sm" onClick={exportCsv} disabled={!rows.length} className="d-inline-flex align-items-center gap-1" style={{ height: 36 }}>
            <IconifyIcon icon="solar:download-broken" /> Export CSV
          </AppButton>
        </Col></Row>
      </FilterContainer>

      {/* Info banner */}
      <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
        <span>Pick a <strong>warehouse</strong> to list the stock it holds, then an <strong>item</strong> to open its full stock ledger with running balances. Click a <strong>source reference</strong> to open the originating document.</span>
      </div>

      {/* Breadcrumb */}
      {companyId && (
        <div className="d-flex align-items-center gap-1 text-muted fs-14 bg-light px-2 py-1 rounded border flex-wrap mb-2">
          <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary fs-16" />
          <span role="button" className={wh ? 'text-primary fw-medium' : 'fw-semibold text-dark'} onClick={goRoot}>All Warehouses</span>
          {wh && <><IconifyIcon icon="solar:alt-arrow-right-broken" className="mx-1 fs-12" /><span role="button" className={item ? 'text-primary fw-medium' : 'fw-semibold text-dark'} onClick={goWarehouse}>{wh.code} · {wh.name}</span></>}
          {item && <><IconifyIcon icon="solar:alt-arrow-right-broken" className="mx-1 fs-12" /><span className="fw-semibold text-dark">{item.sku} · {item.name}</span></>}
        </div>
      )}

      {/* Leaf summary card */}
      {item && summary && (
        <Card className="border mb-2"><CardBody className="py-2">
          <div className="d-flex flex-wrap justify-content-between gap-3">
            <div><div className="fw-semibold">{item.name}</div><small className="text-muted font-monospace">{item.sku} · {wh.code}</small></div>
            <div className="d-flex flex-wrap gap-4 text-end">
              <div><small className="text-muted d-block">Total In</small><span className="fw-semibold text-success">{fmt(summary.inQty)}</span></div>
              <div><small className="text-muted d-block">Total Out</small><span className="fw-semibold text-danger">{fmt(summary.outQty)}</span></div>
              <div><small className="text-muted d-block">Closing Qty</small><span className="fw-semibold text-primary">{fmt(summary.closingQty)}</span></div>
              <div><small className="text-muted d-block">Closing Value</small><span className="fw-semibold text-primary">{fmt(summary.closingVal)}</span></div>
            </div>
          </div>
        </CardBody></Card>
      )}

      {/* Body */}
      {!companyId ? (
        <div className="text-center py-5 text-muted">Select a company to begin.</div>
      ) : !wh ? (
        <Row className="g-3">
          {warehouses.length === 0 ? (
            <Col xs={12}><div className="text-center py-5 text-muted">No warehouses found for this company.</div></Col>
          ) : warehouses.map((w) => (
            <Col key={w.id} xs={12} sm={6} lg={4}>
              <Card className="border shadow-none rounded-4 h-100" role="button" onClick={() => { setPath([{ id: w.id, code: w.code, name: w.name }]); setPage(1) }}>
                <CardBody className="p-3 d-flex align-items-center justify-content-between">
                  <div className="d-flex align-items-center gap-2">
                    <div className="bg-soft-primary p-2 rounded-3 text-primary"><IconifyIcon icon="solar:garage-broken" className="fs-22" /></div>
                    <div><div className="fw-semibold text-dark">{w.name}</div><div className="text-muted font-monospace fs-12">{w.code}</div></div>
                  </div>
                  <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-muted fs-18" />
                </CardBody>
              </Card>
            </Col>
          ))}
          {warehousePage.hasMore && (
            <Col xs={12} className="text-center">
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={loadMoreWarehouses}>
                Load more warehouses
              </button>
            </Col>
          )}
        </Row>
      ) : (
        <SmartTableSection
          title={item ? 'Stock Ledger Movements' : 'Items in Warehouse'}
          data={rows}
          columns={item ? ledgerColumns : itemColumns}
          tableLoading={loading}
          pagination={pagination}
          pageSize={pageSize}
          onPageSizeChange={(s) => { setPageSize(s); setPage(1) }}
          onPageChange={setPage}
          company={companyId}
          showSerial
          bordered
          onRowClick={item ? undefined : (r) => { setPath([wh, { id: r.item, sku: r.item_sku, name: r.item_name }]); setPage(1) }}
          emptyText={item ? 'No ledger movements for this item.' : 'No stock held in this warehouse.'}
          selectCompanyText="Select a company."
        />
      )}
    </div>
  )
}

export default StockLedgerReport
