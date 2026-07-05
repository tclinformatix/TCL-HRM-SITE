'use client'

import { useState, useEffect, useCallback } from 'react'
import { Table, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { budgetCategoryApi } from '../../utils/budgetApi'
import BudgetCategoryModal from '../modals/BudgetCategoryModal'

export default function CategoriesView({ companyId, can }) {
  const modal = useModal()
  const [seeding, setSeeding] = useState(false)
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState([])

  const loadCategories = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const d = await budgetCategoryApi.list(companyId)
      setCategories(d?.results || d || [])
    } catch (err) {
      showToast(err.message || 'Failed to load categories', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const seed = async () => {
    setSeeding(true)
    try {
      await budgetCategoryApi.seedDefaults(companyId)
      showToast('Default categories seeded.', 'success')
      loadCategories()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setSeeding(false)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-4 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Loading categories...
      </div>
    )
  }

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.create && <AppButton variant="soft-secondary" size="sm" icon="solar:magic-stick-3-broken" loading={seeding} onClick={seed}>Seed Defaults</AppButton>}
        {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>New Category</AppButton>}
      </div>
      {categories.length === 0 ? <span className="text-muted small">No categories. Seed defaults or create one.</span> : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Name</th>
              <th>Code</th>
              <th>Cost Nature</th>
              <th>Parent</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="fw-medium">{c.name}</td>
                <td className="font-monospace small">{c.code || '—'}</td>
                <td className="text-uppercase">{c.cost_nature}</td>
                <td>{c.parent_name || '—'}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <BudgetCategoryModal show={modal.open} onHide={modal.hide} companyId={companyId} categories={categories} onSuccess={loadCategories} />
    </>
  )
}
