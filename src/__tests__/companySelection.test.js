import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement, useReducer } from 'react'
import { createRoot } from 'react-dom/client'
import useUrlCompany from '@/hooks/useUrlCompany'
import useUrlFilter from '@/hooks/useUrlFilter'
import useModuleFilters from '@/hooks/useModuleFilters'
import { projectTypeApi } from '@/app/(admin)/project-management/project-types/utils/projectTypeApi'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

// A router that, like Next's, applies a URL change only after a delay.
const nav = vi.hoisted(() => ({ params: new URLSearchParams(), replaces: [], rerender: () => {}, router: null }))
vi.mock('next/navigation', () => ({
  usePathname: () => '/page',
  useSearchParams: () => nav.params,
  useRouter: () => nav.router,
}))

const COMPANIES = [{ id: 'tcl' }, { id: 'agro' }]
let seen
let select
let root

const Tab = ({ company, onCompanyChange }) => {
  const { handleCompanyChange } = useModuleFilters({
    selectedCompany: company, setSelectedCompany: onCompanyChange, filterKeys: ['status'],
  })
  select = handleCompanyChange
  return null
}

const Page = () => {
  const [, rerender] = useReducer((n) => n + 1, 0)
  nav.rerender = rerender
  const patchUrl = useUrlFilter()
  const { companyId, loading } = useUrlCompany(async () => COMPANIES)
  if (loading) return null
  if (seen[seen.length - 1] !== companyId) seen.push(companyId)
  return createElement(Tab, { company: companyId, onCompanyChange: (id) => patchUrl({ company: id }, ['page', 'status']) })
}

const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(5000) })

const open = async (query) => {
  nav.params = new URLSearchParams(query)
  root = createRoot(document.createElement('div'))
  await act(async () => root.render(createElement(Page)))
  await settle()
}

beforeEach(() => {
  vi.useFakeTimers()
  seen = []
  nav.replaces = []
  nav.router = {
    replace: (url) => {
      nav.replaces.push(url)
      setTimeout(() => {
        nav.params = new URLSearchParams(url.split('?')[1] || '')
        nav.rerender()
      }, 100)
    },
  }
})

afterEach(async () => {
  if (root) await act(async () => root.unmount())
  root = null
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useUrlCompany', () => {
  it('changes company once and stays there', async () => {
    await open('company=agro')
    await act(async () => select('tcl'))
    await settle()
    expect(seen).toEqual(['agro', 'tcl'])
    expect(nav.replaces.length).toBeLessThanOrEqual(2)
  })

  it.each(['', 'company=unknown'])('picks the first company for "%s"', async (query) => {
    await open(query)
    expect(seen).toEqual(['tcl'])
    expect(nav.replaces).toEqual(['/page?company=tcl'])
  })
})

describe('projectTypeApi.get', () => {
  it('sends the search useFetchList passes at the top level', async () => {
    const fetchMock = vi.fn(async () => new Response('{"results":[]}'))
    vi.stubGlobal('fetch', fetchMock)
    await projectTypeApi.get({ companyId: 'agro', page: 1, pageSize: 10, search: 'resid' })
    const query = new URL(fetchMock.mock.calls[0][0], 'http://x').searchParams
    expect(query.get('search')).toBe('resid')
    expect(query.get('company_id')).toBe('agro')
  })
})
