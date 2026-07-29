'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import { useModal } from '@/hooks/useModalView'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { reasonAccountApi } from './utils/reasonAccountApi'
import ReasonAccountTable from './components/ReasonAccountTable'
import ReasonAccountModal from './components/ReasonAccountModal'

/**
 * Adjustment Reason Accounts
 * ==========================
 * Routes each stock-adjustment reason to its own gain/loss account, so Finance sees
 * "Inventory Loss — Theft" apart from "Inventory Loss — Damage" in the trial balance.
 * Reasons left unmapped keep posting to the item category adjustment account.
 *
 * Gated by its own `adjustment-reason-accounts` feature — GL routing is a finance
 * configuration decision, grantable independently of raising stock adjustments.
 */
const AdjustmentReasonAccountsPage = () => {
  const [apiError, setApiError] = useState(null)

  const { loading: permissionsLoading, can } = useModulePermissions('adjustment-reason-accounts', [
    'view', 'create', 'update', 'delete',
  ])

  const [accounts, setAccounts] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeRow, setActiveRow] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const editModal = useModal()
  const deleteModal = useModal()

  // `utils.companies` is already scoped to the companies this user may see
  // (UserAccessServiceUtils.get_user_company), so auto-selecting the first entry lands
  // on the user's own company rather than leaving the page inert behind a picker.
  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(
    () => reasonAccountApi.getUtils().then((r) => r?.companies || []),
    {
      onError: (err) => {
        if (err.status === 404 || err.status === 500) setApiError(err)
        else showToast(err.message || 'Failed to load companies.', 'danger')
      },
    }
  )

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const accountOptions = useMemo(
    () => accounts.map((a) => ({ value: a.id, label: `${a.code} - ${a.name}` })),
    [accounts]
  )

  const loadRows = useCallback(async (companyId) => {
    if (!companyId) {
      setRows([])
      setAccounts([])
      return
    }
    setLoading(true)
    try {
      const [utils, list] = await Promise.all([
        reasonAccountApi.getUtils(companyId),
        reasonAccountApi.list(companyId),
      ])
      setAccounts(utils?.accounts || [])
      setRows(list?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load reason mappings.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRows(company)
  }, [company, loadRows])

  const handleEdit = (row) => {
    setActiveRow(row)
    editModal.show()
  }

  const handleRemove = (row) => {
    setActiveRow(row)
    deleteModal.show()
  }

  const handleConfirmRemove = async () => {
    if (!activeRow?.id) return
    setDeleting(true)
    try {
      await reasonAccountApi.remove(activeRow.id)
      showToast(`${activeRow.reason_code_display} mapping removed.`, 'success')
      deleteModal.hide()
      await loadRows(company)
    } catch (err) {
      showToast(err.message || 'Failed to remove the mapping.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const mappedCount = rows.filter((r) => r.gl_account).length

  return (
    <PageAccessGuard featureName="adjustment-reason-accounts" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Adjustment Reason Accounts"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading…'}
      >
        <PageTitle title="Adjustment Reason Accounts" />

        <FilterContainer activeFilterCount={0}>
          <Row className="g-2 align-items-stretch">
            <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
              <UniversalSearchableDropdown
                className="h-100 w-100 d-flex flex-column"
                options={companyOptions}
                value={company}
                label="Company"
                onChange={(e) => handleCompanyChange(e.target.value)}
                placeholder="Select Company"
                showIcon={false}
                required
                truncateLength={30}
              />
            </Col>
          </Row>
        </FilterContainer>

        {!company && (
          <Card className="mt-3">
            <Card.Body className="text-center text-muted py-5">
              <IconifyIcon icon="solar:buildings-3-broken" className="fs-24 d-block mb-2" />
              No company is available for your account, so there is nothing to configure. Ask an
              administrator to grant you access to a company.
            </Card.Body>
          </Card>
        )}

        {company && (
          <Card className="mt-3">
            <Card.Header className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <h5 className="mb-0 fs-15 fw-semibold">Reason → GL Account</h5>
                <div className="fs-12 text-muted mt-1">
                  Unmapped reasons post to the item category adjustment account, which is the
                  behaviour that applied before reason codes existed.
                </div>
              </div>
              <span className="fs-12 text-muted">
                {mappedCount} of {rows.length} reasons mapped
              </span>
            </Card.Header>
            <Card.Body className="p-0">
              {loading ? (
                <div className="text-center text-muted py-5">Loading…</div>
              ) : (
                <ReasonAccountTable
                  rows={rows}
                  canUpdate={can.create || can.update}
                  onEdit={handleEdit}
                  onRemove={handleRemove}
                />
              )}
            </Card.Body>
          </Card>
        )}

        <ReasonAccountModal
          show={editModal.open}
          onHide={editModal.hide}
          row={activeRow}
          companyId={company}
          accountOptions={accountOptions}
          onSaved={() => loadRows(company)}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          onConfirm={handleConfirmRemove}
          title="Remove Reason Mapping"
          message="This reason will fall back to the item category adjustment account. Journals already posted are unaffected."
          itemName={activeRow?.reason_code_display || ''}
          submitting={deleting}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AdjustmentReasonAccountsPage
