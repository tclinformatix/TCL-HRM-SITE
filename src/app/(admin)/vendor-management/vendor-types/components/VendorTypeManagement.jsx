'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import LoadingComponent from '@/components/ui/LoadingComponent'
import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { vendorApi } from '../../vendors/utils/vendorApi'
import { toArray } from '../../vendors/utils/helper'
import { useVendorTypeTableConfig, useVendorTypeAttributeTableConfig } from '../hooks/useVendorTypeTableConfig'
import VendorTypeAttributesModal from '../modals/VendorTypeAttributesModal'
import VendorTypeModal from '../modals/VendorTypeModal'
import VendorTypeFilters from './VendorTypeFilters'

const EMPTY_TYPE = { code: '', name: '', description: '', is_active: true }
const EMPTY_ATTR = { key: '', label: '', data_type: 'TEXT', is_required: false, options: '', order: 0 }

const VendorTypeManagement = ({ uiPermissions }) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')

  const [typeForm, setTypeForm] = useState(EMPTY_TYPE)
  const [editingType, setEditingType] = useState(null)
  const [selected, setSelected] = useState(null)

  const [activeType, setActiveType] = useState(null)
  const [attrForm, setAttrForm] = useState(EMPTY_ATTR)

  const typeModal = useModal()
  const attrModal = useModal()
  const deleteConfirm = useModal()
  const debounceRef = useRef(null)

  const companyId = searchParams.get('company') || ''
  const status = searchParams.get('is_active') || ''

  useEffect(() => {
    ;(async () => {
      try {
        const data = await vendorApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadTypes = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const res = await vendorApi.types.fetch(companyId, {
        search: searchText,
        is_active: status,
      })
      setTypes(toArray(res?.results ?? res))
    } catch (err) {
      showToast(err.message || 'Failed to load vendor types', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, searchText, status])

  useEffect(() => { loadTypes() }, [loadTypes])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const onSearchChange = useCallback((value) => {
    setSearchInput(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setSearchText(value), 450)
  }, [])

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
  }, [])

  const openCreate = () => { setEditingType(null); setTypeForm(EMPTY_TYPE); typeModal.show() }

  const openEdit = useCallback((record) => {
    setEditingType(record)
    setTypeForm({
      code: record.code,
name: record.name,
      description: record.description || '',
is_active: record.is_active,
    })
    typeModal.show()
  }, [typeModal])

  const saveType = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingType) {
        await vendorApi.types.update(editingType.id, companyId, typeForm)
        showToast('Vendor type updated', 'success')
      } else {
        await vendorApi.types.create(companyId, typeForm)
        showToast('Vendor type created', 'success')
      }
      typeModal.hide()
      loadTypes()
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const openAttrs = useCallback(async (record) => {
    try {
      setActiveType(await vendorApi.types.detail(record.id, companyId))
      setAttrForm(EMPTY_ATTR)
      attrModal.show()
    } catch (err) {
      showToast(err.message || 'Failed to load type', 'danger')
    }
  }, [companyId, attrModal])

  const refreshActiveType = async () => {
    setActiveType(await vendorApi.types.detail(activeType.id, companyId))
    loadTypes()
  }

  const addAttr = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await vendorApi.types.upsertAttribute(activeType.id, companyId, {
        ...attrForm,
        options: attrForm.options
          ? attrForm.options.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      })
      showToast('Attribute saved', 'success')
      setAttrForm(EMPTY_ATTR)
      await refreshActiveType()
    } catch (err) {
      showToast(err.message || 'Save failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const removeAttr = useCallback(async (attribute) => {
    try {
      await vendorApi.types.deleteAttribute(activeType.id, companyId, attribute.id)
      setActiveType(await vendorApi.types.detail(activeType.id, companyId))
      loadTypes()
    } catch (err) {
      showToast(err.message || 'Delete failed', 'danger')
    }
  }, [activeType, companyId, loadTypes])

  const { columns: attrColumns, actions: attrActions } = useVendorTypeAttributeTableConfig({
    can: uiPermissions, onDelete: removeAttr,
  })

  const onDeleteRequest = useCallback((record) => {
    setSelected(record)
    deleteConfirm.show()
  }, [deleteConfirm])

  const onDeleteConfirm = async () => {
    setSubmitting(true)
    try {
      await vendorApi.types.remove(selected.id, companyId)
      showToast('Vendor type deleted', 'success')
      deleteConfirm.hide()
      loadTypes()
    } catch (err) {
      showToast(err.message || 'Delete failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions } = useVendorTypeTableConfig({
    can: uiPermissions, onAttributes: openAttrs, onEdit: openEdit, onDelete: onDeleteRequest,
  })

  const handleCompanyChange = useCallback((value) => {
    patchUrl({ company: value, is_active: '' })
  }, [patchUrl])

  const handleStatusChange = useCallback((value) => {
    patchUrl({ is_active: value })
  }, [patchUrl])

  const handleRowClick = useCallback((record) => {
    const params = new URLSearchParams({
      company: companyId,
      type_code: record.code,
    })
    router.push(`/vendor-management/vendors?${params.toString()}`)
  }, [companyId, router])

  if (initLoading) {
    return <LoadingComponent subName="Vendor Management" title="Vendor Types" message="Loading companies…" />
  }

  return (
    <>
      <VendorTypeFilters
        companyOptions={companyOptions}
        company={companyId}
        onCompanyChange={handleCompanyChange}
        status={status}
        onStatusChange={handleStatusChange}
        onClearFilters={() => handleStatusChange('')}
        canCreate={uiPermissions.canCreate}
        onCreateClick={openCreate}
      />

      <SmartTableSection
        title="All Vendor Types"
        titleIcon="solar:tag-broken"
        data={types}
        columns={columns}
        actions={actions}
        tableLoading={loading}
        company={companyId}
        searchText={searchInput}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search by Code or Name…"
        onRowClick={handleRowClick}
        rowClassName="entity-list-row cursor-pointer"
        emptyText="No Vendor Types Found."
        selectCompanyText="Select A Company To Load Vendor Types."
      />

      <VendorTypeModal
        show={typeModal.open}
        onHide={typeModal.hide}
        onSubmit={saveType}
        form={typeForm}
        setForm={setTypeForm}
        editing={Boolean(editingType)}
        submitting={submitting}
      />

      <VendorTypeAttributesModal
        show={attrModal.open}
        onHide={attrModal.hide}
        vendorType={activeType}
        company={companyId}
        columns={attrColumns}
        actions={attrActions}
        form={attrForm}
        setForm={setAttrForm}
        onSubmit={addAttr}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteConfirm.open}
        onHide={deleteConfirm.hide}
        onConfirm={onDeleteConfirm}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Delete this vendor type?"
        itemName={selected?.name}
        submitting={submitting}
      />
    </>
  )
}

export default VendorTypeManagement
