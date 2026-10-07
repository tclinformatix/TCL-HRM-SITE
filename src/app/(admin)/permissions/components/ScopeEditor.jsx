'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Spinner, Row, Col } from 'react-bootstrap'

import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

import { directoryApi } from '../utils/permissionApi'

/**
 * Company / location data scope, shared by the role and user detail pages.
 *
 * The staged add-and-remove diff here is the one pattern the old module got
 * right; it is now the standard everywhere in this module rather than the
 * exception.
 *
 * @param {Object} props
 * @param {Function} props.loadScope   - () => current scope payload
 * @param {Function} props.assignScope - (payload) => Promise
 * @param {Function} props.removeScope - (payload) => Promise
 * @param {Object}   props.subjectKey  - e.g. { role_id: 3 } or { user_id: 12 }
 * @param {Array}    [props.protectedCompanyIds] - cannot be removed (own working company)
 * @param {Array}    [props.protectedLocationIds]
 */
const ScopeEditor = ({
  loadScope,
  assignScope,
  removeScope,
  subjectKey,
  canEdit = true,
  protectedCompanyIds = [],
  protectedLocationIds = [],
}) => {
  const [companies, setCompanies] = useState([])
  const [locations, setLocations] = useState([])
  // Every company/location by id, from the unpaginated scope options. The lists above are
  // paged, so a selected entry (the working location, say) can sit on a page not loaded yet.
  const [allCompanies, setAllCompanies] = useState([])
  const [allLocations, setAllLocations] = useState([])
  const [companyPage, setCompanyPage] = useState(1)
  const [locationPage, setLocationPage] = useState(1)
  const [companyHasMore, setCompanyHasMore] = useState(false)
  const [locationHasMore, setLocationHasMore] = useState(false)
  const [companyLoadingMore, setCompanyLoadingMore] = useState(false)
  const [locationLoadingMore, setLocationLoadingMore] = useState(false)

  const [originalCompanyIds, setOriginalCompanyIds] = useState([])
  const [originalLocationIds, setOriginalLocationIds] = useState([])
  const [selectedCompanyIds, setSelectedCompanyIds] = useState([])
  const [selectedLocationIds, setSelectedLocationIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [companySearching, setCompanySearching] = useState(false)
  const [locationSearching, setLocationSearching] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [options, scopeData] = await Promise.all([directoryApi.getScopeOptions(), loadScope()])

      setCompanies(options?.companies ?? [])
      setLocations(options?.locations ?? [])
      setAllCompanies(options?.companies ?? [])
      setAllLocations(options?.locations ?? [])
      setLoadError('')

      const rows = Array.isArray(scopeData) ? scopeData : (scopeData?.results ?? [])
      // A subject can have more than one scope row; the same id in two of them
      // must not be sent twice.
      const currentCompanies = [...new Set(rows.flatMap((row) => (row.companies || []).map(String)))]
      const currentLocations = [...new Set(rows.flatMap((row) => (row.locations || []).map(String)))]

      setOriginalCompanyIds(currentCompanies)
      setOriginalLocationIds(currentLocations)
      setSelectedCompanyIds(currentCompanies)
      setSelectedLocationIds(currentLocations)

      // Fetch companies
      const companyRes = await directoryApi.getCompanies({ page: 1 })
      const companyList = Array.isArray(companyRes) ? companyRes : (companyRes?.results ?? [])
      setCompanies(companyList)
      setCompanyPage(1)
      setCompanyHasMore(Boolean(companyRes?.next))

      // If there are already selected companies from scope, fetch locations for them; otherwise locations start empty
      if (currentCompanies.length > 0) {
        const locationRes = await directoryApi.getLocations({
          page: 1,
          company_id: currentCompanies.length === 1 ? currentCompanies[0] : currentCompanies,
        })
        const locationList = Array.isArray(locationRes) ? locationRes : (locationRes?.results ?? [])
        setLocations(locationList)
        setLocationPage(1)
        setLocationHasMore(Boolean(locationRes?.next))
      } else {
        setLocations([])
        setLocationPage(1)
        setLocationHasMore(false)
      }
    } catch (err) {
      // Stay on an explicit error rather than two empty lists: empty reads as
      // "no scope set", and saving from that state would be a guess.
      setLoadError(err.message || 'Failed to load data scope.')
    } finally {
      setLoading(false)
    }
  }, [loadScope])

  useEffect(() => {
    load()
  }, [load])

  // Refetch locations when selected companies change
  const fetchLocationsForCompanies = useCallback(async (companyIds) => {
    if (!companyIds || companyIds.length === 0) {
      setLocations([])
      setLocationPage(1)
      setLocationHasMore(false)
      setSelectedLocationIds([])
      return
    }

    setLocationSearching(true)
    try {
      const params = {
        page: 1,
        company_id: companyIds.length === 1 ? companyIds[0] : companyIds,
      }
      const res = await directoryApi.getLocations(params)
      const list = Array.isArray(res) ? res : (res?.results ?? [])
      setLocations(list)
      setLocationPage(1)
      setLocationHasMore(Boolean(res?.next))
    } catch (err) {
      console.error('Failed to fetch locations for companies:', err)
    } finally {
      setLocationSearching(false)
    }
  }, [])

  const handleLoadMoreCompanies = async () => {
    if (companyLoadingMore || !companyHasMore) return
    setCompanyLoadingMore(true)
    try {
      const nextPage = companyPage + 1
      const res = await directoryApi.getCompanies({ page: nextPage })
      const list = Array.isArray(res) ? res : (res?.results ?? [])
      setCompanies((prev) => {
        const existingIds = new Set(prev.map((c) => String(c.id)))
        const filteredNew = list.filter((c) => !existingIds.has(String(c.id)))
        return [...prev, ...filteredNew]
      })
      setCompanyPage(nextPage)
      setCompanyHasMore(Boolean(res?.next))
    } catch (err) {
      showToast('Failed to load more companies.', 'danger')
    } finally {
      setCompanyLoadingMore(false)
    }
  }

  const handleLoadMoreLocations = async () => {
    if (locationLoadingMore || !locationHasMore || selectedCompanyIds.length === 0) return
    setLocationLoadingMore(true)
    try {
      const nextPage = locationPage + 1
      const params = {
        page: nextPage,
        company_id: selectedCompanyIds.length === 1 ? selectedCompanyIds[0] : selectedCompanyIds,
      }
      const res = await directoryApi.getLocations(params)
      const list = Array.isArray(res) ? res : (res?.results ?? [])
      setLocations((prev) => {
        const existingIds = new Set(prev.map((l) => String(l.id)))
        const filteredNew = list.filter((l) => !existingIds.has(String(l.id)))
        return [...prev, ...filteredNew]
      })
      setLocationPage(nextPage)
      setLocationHasMore(Boolean(res?.next))
    } catch (err) {
      showToast('Failed to load more locations.', 'danger')
    } finally {
      setLocationLoadingMore(false)
    }
  }

  const handleCompanySearch = async (query) => {
    setCompanySearching(true)
    try {
      const params = { page: 1 }
      if (query && query.trim()) params.search = query.trim()
      const res = await directoryApi.getCompanies(params)
      const list = Array.isArray(res) ? res : (res?.results ?? [])
      setCompanies(list)
      setCompanyPage(1)
      setCompanyHasMore(Boolean(res?.next))
    } catch (err) {
      console.error('Failed to search companies:', err)
    } finally {
      setCompanySearching(false)
    }
  }

  const handleLocationSearch = async (query) => {
    if (selectedCompanyIds.length === 0) return
    setLocationSearching(true)
    try {
      const params = {
        page: 1,
        company_id: selectedCompanyIds.length === 1 ? selectedCompanyIds[0] : selectedCompanyIds,
      }
      if (query && query.trim()) params.search = query.trim()
      const res = await directoryApi.getLocations(params)
      const list = Array.isArray(res) ? res : (res?.results ?? [])
      setLocations(list)
      setLocationPage(1)
      setLocationHasMore(Boolean(res?.next))
    } catch (err) {
      console.error('Failed to search locations:', err)
    } finally {
      setLocationSearching(false)
    }
  }

  const handleCompanyToggle = (id) => {
    const strId = String(id)
    const nextSelected = selectedCompanyIds.includes(strId)
      ? selectedCompanyIds.filter((x) => x !== strId)
      : [...selectedCompanyIds, strId]
    setSelectedCompanyIds(nextSelected)
    fetchLocationsForCompanies(nextSelected)
  }

  const handleCompanySelectAll = (ids, select) => {
    setSelectedCompanyIds((prev) => {
      const set = new Set(prev)
      ids.forEach((id) => (select ? set.add(String(id)) : set.delete(String(id))))
      const nextSelected = Array.from(set)
      fetchLocationsForCompanies(nextSelected)
      return nextSelected
    })
  }

  // The loaded page plus any selected entry it does not contain, so the "Selected" group
  // always shows what is ticked instead of a count with nothing under it until Load More.
  const withSelected = (list, selectedIds, all) => {
    const loadedIds = new Set(list.map((item) => String(item.id)))
    const missing = all.filter(
      (item) => selectedIds.includes(String(item.id)) && !loadedIds.has(String(item.id)),
    )
    return missing.length ? [...list, ...missing] : list
  }

  const companyItems = useMemo(
    () =>
      withSelected(companies || [], selectedCompanyIds, allCompanies).map((company) => ({
        id: String(company.id),
        name: company.name || company.short_name || `Company #${company.id}`,
        subtitle: company.short_name && company.short_name !== company.name ? company.short_name : '',
        showIdBadge: false,
        badgeText: protectedCompanyIds.map(String).includes(String(company.id))
          ? 'Working company'
          : company.company_type_display || company.company_type || undefined,
        badgeVariant: protectedCompanyIds.map(String).includes(String(company.id)) ? 'primary' : 'muted',
      })),
    [companies, selectedCompanyIds, allCompanies, protectedCompanyIds],
  )

  // Locations are fetched per company, so the list has nothing to offer until one is ticked.
  const hasCompaniesSelected = selectedCompanyIds.length > 0

  // `locations` is already fetched per ticked company, and the list endpoint
  // does not return a company id to filter on client-side.
  const locationItems = useMemo(
    () =>
      withSelected(locations, selectedLocationIds, allLocations).map((location) => ({
        id: String(location.id),
        name: location.name || `Location #${location.id}`,
        subtitle: location.company_name || location.city || '',
        badgeText: protectedLocationIds.map(String).includes(String(location.id))
          ? 'Working location'
          : location.location_type_display || location.location_type || undefined,
        badgeVariant: protectedLocationIds.map(String).includes(String(location.id)) ? 'primary' : 'muted',
      })),
    [locations, selectedLocationIds, allLocations, protectedLocationIds],
  )

  const diff = useMemo(() => {
    const protectedC = protectedCompanyIds.map(String)
    const protectedL = protectedLocationIds.map(String)
    return {
      companiesToAdd: selectedCompanyIds.filter((id) => !originalCompanyIds.includes(id)),
      // A user must keep access to their own working company/location, so those
      // are never included in a removal even if unticked.
      companiesToRemove: originalCompanyIds.filter(
        (id) => !selectedCompanyIds.includes(id) && !protectedC.includes(id),
      ),
      locationsToAdd: selectedLocationIds.filter((id) => !originalLocationIds.includes(id)),
      locationsToRemove: originalLocationIds.filter(
        (id) => !selectedLocationIds.includes(id) && !protectedL.includes(id),
      ),
    }
  }, [
    selectedCompanyIds,
    selectedLocationIds,
    originalCompanyIds,
    originalLocationIds,
    protectedCompanyIds,
    protectedLocationIds,
  ])

  const changeCount =
    diff.companiesToAdd.length +
    diff.companiesToRemove.length +
    diff.locationsToAdd.length +
    diff.locationsToRemove.length

  const apply = async () => {
    setSubmitting(true)
    try {
      if (diff.companiesToAdd.length || diff.locationsToAdd.length) {
        await assignScope({
          ...subjectKey,
          company_ids: diff.companiesToAdd,
          location_ids: diff.locationsToAdd,
        })
      }
      if (diff.companiesToRemove.length || diff.locationsToRemove.length) {
        await removeScope({
          ...subjectKey,
          company_ids: diff.companiesToRemove,
          location_ids: diff.locationsToRemove,
        })
      }
      showToast('Data scope updated.', 'success')
      setConfirmOpen(false)
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to update data scope.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const toggle = (setter) => (id) =>
    setter((prev) =>
      prev.includes(String(id)) ? prev.filter((x) => x !== String(id)) : [...prev, String(id)],
    )

  const selectAll = (setter) => (ids, select) =>
    setter((prev) => {
      const set = new Set(prev)
      ids.forEach((id) => (select ? set.add(id) : set.delete(id)))
      return Array.from(set)
    })

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" className="me-2" />
        <span className="text-muted fs-13">Loading data scope…</span>
      </div>
    )
  }

  if (loadError) {
    return (
      <InfoAlert variant="danger" icon="solar:danger-triangle-broken">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <span>{loadError}</span>
          <AppButton variant="soft-danger" size="sm" icon="solar:refresh-broken" onClick={load}>
            Try again
          </AppButton>
        </div>
      </InfoAlert>
    )
  }

  return (
    <>
      <Card className="border-0 shadow-sm">
        <CardHeader className="py-2 bg-transparent border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span className="fw-semibold text-dark fs-14 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:map-point-broken" className="fs-18 text-primary" />
              Data Scope
              {changeCount > 0 && (
                <Badge bg="warning" className="bg-opacity-10 text-warning fs-12 fw-semibold">
                  {changeCount} unsaved
                </Badge>
              )}
            </span>
            {changeCount > 0 && canEdit && (
              <div className="d-flex gap-2">
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  onClick={() => {
                    setSelectedCompanyIds(originalCompanyIds)
                    setSelectedLocationIds(originalLocationIds)
                  }}>
                  Discard
                </AppButton>
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:diskette-broken"
                  onClick={() => setConfirmOpen(true)}>
                  Apply ({changeCount})
                </AppButton>
              </div>
            )}
          </div>
        </CardHeader>
        <CardBody>
          <p className="text-muted fs-12 mb-3">
            Which companies and locations the records are visible for. This is separate from what
            actions can be performed — that is the Permissions tab.
          </p>

          <Row className="g-3">
            <Col md={6}>
              <SearchableCheckboxList
                label="Companies"
                items={companyItems}
                selectedIds={selectedCompanyIds}
                onToggle={handleCompanyToggle}
                onSelectAll={handleCompanySelectAll}
                onSearchChange={handleCompanySearch}
                hasMore={companyHasMore}
                onLoadMore={handleLoadMoreCompanies}
                loadingMore={companyLoadingMore}
                loading={companySearching}
                placeholder="Search companies…"
                emptyText="No companies found."
                disabled={!canEdit}
                showIdBadge={false}
                maxHeight="220px"
              />
            </Col>

            <Col md={6}>
              <SearchableCheckboxList
                label={hasCompaniesSelected ? 'Locations in the selected companies' : 'Locations'}
                items={locationItems}
                selectedIds={selectedLocationIds}
                onToggle={toggle(setSelectedLocationIds)}
                onSelectAll={selectAll(setSelectedLocationIds)}
                onSearchChange={handleLocationSearch}
                hasMore={locationHasMore}
                onLoadMore={handleLoadMoreLocations}
                loadingMore={locationLoadingMore}
                loading={locationSearching}
                placeholder={hasCompaniesSelected ? 'Search locations…' : 'Select a company first…'}
                emptyText={hasCompaniesSelected ? 'No locations found for selected company.' : 'Please select at least one company to view locations.'}
                disabled={!canEdit || !hasCompaniesSelected}
                showIdBadge={false}
                maxHeight="260px"
              />
            </Col>
          </Row>
        </CardBody>
      </Card>

      <ActionConfirmModal
        show={confirmOpen}
        onHide={() => setConfirmOpen(false)}
        onConfirm={apply}
        actionName="Apply"
        variant="primary"
        submitting={submitting}
        // Scope can be ticked back on; claiming otherwise devalues the warning.
        irreversible={false}
        message="Update data scope?">
        <div className="mt-3 fs-13">
          {(diff.companiesToAdd.length > 0 || diff.locationsToAdd.length > 0) && (
            <div className="mb-2 text-success">
              <span className="fw-semibold text-uppercase fs-12">New access to grant: </span>
              {diff.companiesToAdd.length} compan
              {diff.companiesToAdd.length === 1 ? 'y' : 'ies'}, {diff.locationsToAdd.length} location
              {diff.locationsToAdd.length === 1 ? '' : 's'}
            </div>
          )}
          {(diff.companiesToRemove.length > 0 || diff.locationsToRemove.length > 0) && (
            <div className="text-danger">
              <span className="fw-semibold text-uppercase fs-12">Access to revoke: </span>
              {diff.companiesToRemove.length} compan
              {diff.companiesToRemove.length === 1 ? 'y' : 'ies'}, {diff.locationsToRemove.length} location
              {diff.locationsToRemove.length === 1 ? '' : 's'}
            </div>
          )}
        </div>
      </ActionConfirmModal>
    </>
  )
}

export default ScopeEditor
