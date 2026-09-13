'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Spinner, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import { useChequeBookTableConfig } from '../hooks/useChequeBookTableConfig'
import ChequeBookModal from '../modals/ChequeBookModal'
import ChequeLeavesModal from '../modals/ChequeLeavesModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import AppButton from '@/components/ui/AppButton'
import ResetButton from '@/components/ui/buttons/ResetButton'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import { chequeApi } from '../utils/chequeApi'

const BOOK_STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'CLOSED', label: 'Closed' },
]

const ChequeBookTableSection = ({
  companyId,
  companyOptions,
  onCompany,
  bankAccount,
  bankAccounts,
  bankAccountOptions,
  onBank,
  uiPermissions,
  showAlert,
}) => {
  const [showModal, setShowModal] = useState(false)
  const [editBook, setEditBook] = useState(null)
  const [leavesBook, setLeavesBook] = useState(null)
  const [bookToClose, setBookToClose] = useState(null)
  const [busy, setBusy] = useState(false)

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['status'],
    defaultPageSize: 20,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyUUID, size, pageNum, filters) => {
    const res = await chequeApi.books.fetch({
      bank_account: bankAccount || undefined,
      company_id: companyUUID,
      status: filters.status || undefined,
      search: filters.search || undefined,
      page: pageNum,
      page_size: size,
    })
    return res
  }, [bankAccount])

  const {
    dataList: items,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchChequeBooks,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch cheque books.',
  })

  useEffect(() => {
    if (companyId) {
      fetchChequeBooks(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchChequeBooks])

  const fetchData = useCallback(() => {
    if (companyId) {
      fetchChequeBooks(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchChequeBooks])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Cheque Book',
    selectedCompany: companyId,
    urlCompanyKey: 'company',
    historyApiFn: chequeApi.books.getHistory,
    modelHistoryApiFn: chequeApi.books.getModelHistory,
  })

  const confirmClose = async () => {
    try {
      setBusy(true)
      await chequeApi.books.close(bookToClose.id)
      showAlert('Cheque book closed', 'success')
      setBookToClose(null)
      fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const { columns, actions } = useChequeBookTableConfig({
    canUpdate: uiPermissions.canUpdate,
    canAuditView: uiPermissions.canAuditView,
    setLeavesBook,
    setEditBook,
    setBookToClose,
    handleShowRecordHistory: recordActions.recordHistoryModal.show,
  })

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  }

  const filterFieldMeta = [{ key: 'status', label: 'Status', options: BOOK_STATUSES }]

  const appliedFilters = useMemo(() => {
    const list = []
    if (bankAccount) {
      list.push({
        key: 'bank',
        label: 'Bank Account',
        value: bankAccountOptions?.find((o) => String(o.value) === String(bankAccount))?.label ?? bankAccount,
      })
    }
    filterFieldMeta
      .filter(({ key }) => activeFilters[key] !== '' && activeFilters[key] !== null && activeFilters[key] !== undefined)
      .forEach(({ key, label, options }) => {
        list.push({
          key,
          label,
          value: options.find((o) => String(o.value) === String(activeFilters[key]))?.label ?? activeFilters[key],
        })
      })
    return list
  }, [activeFilters, bankAccount, bankAccountOptions])

  const activeFilterCount = appliedFilters.length

  const handleRemoveFilter = (key) => {
    if (key === 'bank') {
      onBank?.('')
    } else {
      handleFilterChange(key, '')
    }
  }

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({ bank: '', status: '', search: '', page: '1' })
  }, [patchUrl, setSearchText])

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={false}
      subName="Accounting"
      title="Cheque Books"
    >
      <div className="px-3 pt-2">
        <FilterContainer
          sticky={false}
          activeFilterCount={activeFilterCount}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
        >
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={(e) => onCompany?.(e.target.value)}
                placeholder="Select company..."
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Bank Account"
                options={bankAccountOptions}
                value={bankAccount}
                onChange={(e) => onBank?.(e.target.value)}
                placeholder="All bank accounts"
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Status"
                options={BOOK_STATUSES}
                value={activeFilters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                placeholder="All statuses"
                showIcon={false}
              />
            </Col>
          </Row>
          <Row className="mt-2" data-filter-actions="true">
            <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
              <ResetButton
                onClick={handleClearFilters}
                disabled={activeFilterCount === 0}
              />
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={recordActions.modelHistoryModal.show}
              />
              {uiPermissions.canCreate && (
                <AppButton
                  pill
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditBook(null)
                    setShowModal(true)
                  }}
                  icon="solar:plus-broken"
                >
                  Add Cheque Book
                </AppButton>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Cheque Books"
          titleIcon="solar:notebook-broken"
          company={companyId}
          data={items}
          columns={columns}
          actions={actions}
          can={tablePermissions}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          onRowClick={(r) => setLeavesBook(r)}
          rowClassName="entity-list-row cursor-pointer"
          emptyText={bankAccount ? 'No cheque books found.' : 'Pick a bank account above to view cheque books.'}
        />
      </div>

      <ChequeBookModal
        show={showModal || !!editBook}
        book={editBook}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => {
          setShowModal(false)
          setEditBook(null)
        }}
        onSaved={() => {
          setShowModal(false)
          setEditBook(null)
          fetchData()
        }}
        showAlert={showAlert}
      />

      <ChequeLeavesModal book={leavesBook} onHide={() => setLeavesBook(null)} showAlert={showAlert} />

      <Modal show={!!bookToClose} onHide={() => setBookToClose(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <IconifyIcon icon="solar:lock-keyhole-broken" className="me-2" />
            Close Cheque Book
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Close cheque book <strong>{bookToClose?.cheque_book_no}</strong>? Remaining available leaves ({bookToClose?.available_count ?? 0}) will no
          longer be usable for new cheques. This cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="secondary" onClick={() => setBookToClose(null)} disabled={busy}>
            Cancel
          </AppButton>
          <AppButton variant="danger" onClick={confirmClose} disabled={busy}>
            {busy ? (
              <>
                <Spinner animation="border" size="sm" />
                Closing…
              </>
            ) : (
              'Close Book'
            )}
          </AppButton>
        </Modal.Footer>
      </Modal>

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default ChequeBookTableSection
