'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
// import PageAccessGuard from '@/components/guards/PageAccessGuard' // TEMP: permission gating disabled for design review
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import FilterContainer from '@/components/ui/FilterContainer'
import SmartTableSection from '@/components/table/SmartTableSection'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
// import { usePagePermissions } from '@/hooks/usePermissions' // TEMP: permission gating disabled for design review
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'

import EntityLink from '@/components/planning/EntityLink'
import RagChip from '@/components/planning/RagChip'
import { planningCommonApi } from '../_shared/planningApi'

const PAGE_SIZE = 10

const ProjectsExplorerPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // TEMP (design review): permission gating bypassed.
  // const { loading: permissionsLoading } = usePagePermissions('planning-program', ['view'])
  const permissionsLoading = false

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [projects, setProjects] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [tableLoading, setTableLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [page, setPage] = useState(1)

  const loadProjects = useCallback(async (compId) => {
    if (!compId) return
    setTableLoading(true)
    try {
      const data = await planningCommonApi.getUtils(compId)
      setProjects(data?.projects || [])
    } catch (err) {
      showToast(err.message || 'Failed to load projects.', 'danger')
      setProjects([])
    } finally {
      setTableLoading(false)
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await planningCommonApi.getUtils()
        const list = data?.companies || []
        setCompanies(list)
        if (list.length) {
          const urlCompany = searchParams.get('company_id')
          const target = urlCompany && list.some((c) => String(c.id) === String(urlCompany)) ? urlCompany : String(list[0].id)
          setCompany(target)
          await loadProjects(target)
          if (!urlCompany) patchUrl('company_id', target)
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setProjects([])
      setSearchText('')
      setPage(1)
      await loadProjects(id)
      patchUrl({ company_id: id }, ['search'])
    },
    [loadProjects, patchUrl],
  )

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q) return projects
    return projects.filter(
      (p) => (p.project_name || '').toLowerCase().includes(q) || (p.project_code || '').toLowerCase().includes(q),
    )
  }, [projects, searchText])

  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(
    () => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }),
    [page, filtered.length],
  )

  const openWorkspace = useCallback(
    (row) => router.push(`/planning-forecasting/projects/${row.project_code}?company_id=${company}`),
    [router, company],
  )

  const columns = useMemo(
    () => [
      {
        key: 'project_name',
        label: 'Project',
        whiteSpace: 'normal',
        width: 280,
        render: (value, row) => (
          <div className="d-flex flex-column">
            <EntityLink type="project" id={row.project_code} label={value || row.project_code} plain />
            <small className="text-muted font-monospace">{row.project_code}</small>
          </div>
        ),
      },
      { key: 'health', label: 'Health', align: 'center', width: 120, render: () => <RagChip level="not_planned" /> },
      { key: 'spi', label: 'SPI / CPI', align: 'center', width: 110, render: () => <span className="text-muted">—</span> },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      { key: 'open', label: 'Open Workspace', icon: 'solar:arrow-right-up-broken', variant: 'soft-primary', visible: true, onClick: openWorkspace },
    ],
    [openWorkspace],
  )

  if (permissionsLoading || initLoading) {
    return <LoadingComponent message={permissionsLoading ? 'Checking permissions…' : 'Loading projects…'} />
  }

  return (
    /* TEMP: <PageAccessGuard featureName="planning-program" requiredAction="view"> disabled for design review */
    <>
      <>
        <PageTitle title="Projects" />
        <Row>
          <Col xl={12}>
            <FilterContainer activeFilterCount={0}>
              <Row className="g-2 align-items-end">
                <Col xs={12} sm={6} md={4} lg={3}>
                  <UniversalSearchableDropdown
                    options={companyOptions}
                    value={company}
                    label="Company"
                    onChange={(e) => handleCompanyChange(e.target.value)}
                    placeholder="Select Company"
                    showIcon={false}
                    required
                  />
                </Col>
                <Col className="d-flex justify-content-end align-items-end">
                  <AppButton variant="outline-secondary" size="sm" icon="solar:restart-broken" disabled={!company} onClick={() => setSearchText('')}>
                    Reset
                  </AppButton>
                </Col>
              </Row>
            </FilterContainer>

            <SmartTableSection
              data={paged}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={(v) => { setSearchText(v); setPage(1) }}
              searchPlaceholder="Search projects…"
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              company={company}
              onRowClick={openWorkspace}
              emptyText="No projects found for this company."
              selectCompanyText="Select a company to load projects."
            />
          </Col>
        </Row>
      </>
    </>
  )
}

export default ProjectsExplorerPage
