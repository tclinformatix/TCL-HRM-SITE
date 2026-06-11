'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import BankFilters from './BankFilters'
import BankModal from '../modals/BankModal'
import BranchesModal from '../modals/BranchesModal'
import { bankApi } from '../utils/bankApi'
import { toArray, parsePagination, EMPTY_PAGINATION, toOpt, BANK_STATUS_OPTIONS, STATUS_COLORS } from '../utils/helper'

const BankTab = ({ companyOptions = [], uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = searchParams.get('company') || ''
  const [status, setStatus] = useState('')
  const [banks, setBanks] = useState([])
  const [page, setPage] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  const bankModal = useModal()
  const branchesModal = useModal()

  const fetchBanks = useCallback(
    async (pageNo = 1) => {
      if (!company) {
        setBanks([])
        return
      }
      setLoading(true)
      try {
        const data = await bankApi.banks.fetch({ company, status, page: pageNo })
        setBanks(toArray(data))
        setPage(parsePagination(data))
      } catch (err) {
        showAlert(err.message || 'Failed to fetch banks', 'danger')
      } finally {
        setLoading(false)
      }
    },
    [company, status, showAlert],
  )

  useEffect(() => {
    fetchBanks(1)
  }, [fetchBanks])

  const openCreate = () => {
    setSelected(null)
    setMode('create')
    setModalError('')
    bankModal.show()
  }
  const openEdit = (row) => {
    setSelected(row)
    setMode('edit')
    setModalError('')
    bankModal.show()
  }

  const handleSave = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (mode === 'create') {
        await bankApi.banks.create(payload)
        showAlert('Bank created', 'success')
      } else {
        await bankApi.banks.update(selected.id, payload)
        showAlert('Bank updated', 'success')
      }
      bankModal.hide()
      fetchBanks(page.currentPage)
    } catch (err) {
      setModalError(err.message || 'Failed to save bank')
    } finally {
      setSubmitting(false)
    }
  }

  const columns = useMemo(
    () => [
      { key: 'name', label: 'Bank', render: (v) => <span className="fw-semibold">{v || '—'}</span> },
      { key: 'short_name', label: 'Short Name', render: (v) => v || '—' },
      { key: 'swift_code', label: 'SWIFT', render: (v) => <small className="text-muted">{v || '—'}</small> },
      { key: 'country', label: 'Country', render: (v) => v || '—' },
      { key: 'status', label: 'Status', render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v}</Badge> },
    ],
    [],
  )

  const actions = useMemo(
    () =>
      [
        {
          key: 'edit',
          label: 'Edit Bank',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          visible: uiPermissions.canUpdate,
          onClick: openEdit,
        },
        {
          key: 'branches',
          label: 'Manage Branches',
          icon: 'solar:map-point-broken',
          variant: 'soft-secondary',
          onClick: (r) => {
            setSelected(r)
            branchesModal.show()
          },
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions], // eslint-disable-line react-hooks/exhaustive-deps
  )

  return (
    <div className="p-3">
      <BankFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={(id) => { setStatus(''); patchUrl({ company: id }) }}
        statusOptions={toOpt(BANK_STATUS_OPTIONS, (o) => o.value, (o) => o.label)}
        status={status}
        onStatusChange={setStatus}
        createLabel="Add Bank"
        onCreate={openCreate}
        canCreate={uiPermissions.canCreate}
      />

      {!company && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view and manage its banks.</span>
        </div>
      )}

      <Card className="border mb-2">
        <CardBody className="p-0">
          <TableView
            data={banks}
            columns={columns}
            actions={actions}
            loading={loading}
            bordered
            srStartsFrom={Number((page.currentPage - 1) * 10)}
            emptyText={company ? 'No banks found for the selected filters.' : 'Select a company to load banks.'}
          />
        </CardBody>
      </Card>

      <PaginationBar info={page} onPage={(p) => fetchBanks(p)} />

      <BankModal
        show={bankModal.open}
        mode={mode}
        bank={selected}
        companyId={company}
        onHide={bankModal.hide}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
      />
      <BranchesModal show={branchesModal.open} bank={selected} onHide={branchesModal.hide} showAlert={showAlert} />
    </div>
  )
}

export default BankTab
