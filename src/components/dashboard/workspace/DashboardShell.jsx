'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody, Col, Form, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageTitle from '@/components/ui/PageTitle'
import ApprovalCenterPanel from './ApprovalCenterPanel'
import useDashboardManifest from './useDashboardManifest'
import Boundary from './WidgetBoundary'

/**
 * The analytics workspace's chrome.
 *
 * One route renders every tab. Which tabs exist is decided entirely by the
 * backend manifest, computed from the caller's permission set -- the shell has
 * no tab list of its own and cannot draw one the user is not entitled to. That
 * is the difference between this and three separate pages that each re-derived
 * "should this person be here" in their own way.
 *
 * State that must survive a refresh lives in the URL (`?tab=`, `?company=`,
 * `?location=`), so a link to a filtered view is a link to that view and
 * pressing F5 does not drop you back on someone's default. Switching tabs is a
 * shallow URL patch, never a navigation: widgets keep their cached data and the
 * page does not flash.
 *
 * @param {function} [renderTab]  ({tab, filters, tabs, scope, approvals}) => ReactNode
 * @param {string}   [title]
 * @param {string}   [lockedTab]  render only this tab and draw no tab strip
 * @param {'top'|'tab'} [approvalsPlacement]
 */
const DashboardShell = ({ renderTab, title, lockedTab, approvalsPlacement = 'top' }) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const urlTab = searchParams.get('tab') || ''
  const urlCompany = searchParams.get('company') || ''
  const urlLocation = searchParams.get('location') || ''

  const {
    tabs, approvals, scope, defaultTab, status, error, isLoading, isRefreshing,
    refetch, saveDefaultTab, savingPreference,
  } = useDashboardManifest({ company: urlCompany, location: urlLocation })

  const [savedTab, setSavedTab] = useState('')
  useEffect(() => setSavedTab(defaultTab), [defaultTab])

  const patchUrl = useCallback(
    (changes) => {
      const next = new URLSearchParams(searchParams.toString())
      Object.entries(changes).forEach(([name, value]) => {
        if (value === '' || value === null || value === undefined) next.delete(name)
        else next.set(name, String(value))
      })
      // `scroll: false` because a tab change is not a page change; jumping the
      // viewport to the top on every click is the behaviour this shell exists to
      // replace.
      router.replace(`${pathname}?${next.toString()}`, { scroll: false })
    },
    [router, pathname, searchParams],
  )

  const activeTab = useMemo(() => {
    if (!tabs.length) return null
    // A route that names its own tab wins over everything: the sidebar entry it
    // came from IS the choice, so honouring `?tab=` there would let a stale
    // query string put another area's content under this page's heading.
    if (lockedTab) return tabs.find((tab) => tab.key === lockedTab) || null
    // A URL naming a tab this user cannot see falls back rather than showing an
    // empty frame -- shared links outlive the permissions they were made under.
    return tabs.find((tab) => tab.key === urlTab)
      || tabs.find((tab) => tab.key === defaultTab)
      || tabs[0]
  }, [tabs, urlTab, defaultTab, lockedTab])

  const companies = scope?.companies || []

  // With one company in scope there is nothing to choose, so the selector below
  // is hidden -- and until this existed, that left every tab needing a company
  // (the ERP ones do: a ledger and a purchase book belong to one company) asking
  // the user to pick one with no control on screen to pick it with. The single
  // company IS the selection. Kept out of the URL deliberately: writing it there
  // on mount would push a history entry nobody asked for, and it is derived, not
  // chosen.
  const selectedCompany = useMemo(
    () => urlCompany || (companies.length === 1 ? String(companies[0].id) : ''),
    [urlCompany, companies],
  )

  const locations = useMemo(() => {
    const all = scope?.locations || []
    if (!selectedCompany) return all
    return all.filter((entry) => String(entry.company_id) === String(selectedCompany))
  }, [scope, selectedCompany])

  const filters = useMemo(
    () => ({ company: selectedCompany, location: urlLocation }),
    [selectedCompany, urlLocation],
  )

  // Which scope controls to draw is the ACTIVE TAB's decision, not the shell's.
  // Every tab already declares the filters it honours, and drawing one it does
  // not is worse than useless: the employee workspace answers only for the
  // caller, so a location dropdown above it offered to narrow a population of
  // one and changed nothing when used.
  const tabFilters = activeTab?.filters || []
  const showCompany = tabFilters.includes('company') && companies.length > 1
  const showLocation = tabFilters.includes('location') && locations.length > 1

  // The page is named after what is on it. One route serves every tab, so a
  // fixed title would put "Analytics Workspace" above the employee's own page.
  const pageTitle = title || activeTab?.label || 'Analytics Workspace'

  const onSaveDefault = async () => {
    if (!activeTab) return
    const ok = await saveDefaultTab(activeTab.key)
    if (ok) setSavedTab(activeTab.key)
  }

  // `tabs.length` is the test for "can this render", not the query status: a
  // refetch in flight over a manifest we already hold must not take the page
  // down. An error or a denial only reaches here when there is nothing to show.
  const lockedAndDenied = Boolean(lockedTab) && status === 'ready' && tabs.length && !activeTab

  if (isLoading || (!tabs.length && (status === 'forbidden' || status === 'error'))
      || (status === 'ready' && !tabs.length) || lockedAndDenied) {
    return (
      <>
        <PageTitle title={title || 'Analytics Workspace'} />
        <Boundary
          status={isLoading ? 'loading' : status === 'ready' ? 'ready' : status}
          error={error}
          isEmpty={status === 'ready' && (!tabs.length || lockedAndDenied)}
          emptyMessage={lockedAndDenied
            ? 'This dashboard is not available to you'
            : 'No dashboards are available to you'}
          emptyHint="Ask your administrator to grant access to an analytics area."
          minHeight={320}
          onRetry={refetch}
        />
      </>
    )
  }

  return (
    <>
      <PageTitle title={pageTitle} />

      {/* The tab strip only exists on the combined page. Every area now has its
          own route and its own sidebar entry, so on those a strip of eight
          buttons would be a second navigation competing with the first. The
          scope selectors below still render, because a route still has filters. */}
      {(!lockedTab || showCompany || showLocation) && (
      <Card className="mb-3">
        <CardBody className="p-0">
          {!lockedTab && (
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap px-3 pt-2">
            <ul className="nav nav-tabs border-0 flex-nowrap overflow-auto" style={{ scrollbarWidth: 'thin' }}>
              {tabs.map((tab) => (
                <li className="nav-item" key={tab.key}>
                  <button
                    type="button"
                    className={`nav-link d-flex align-items-center gap-1 text-nowrap ${
                      activeTab?.key === tab.key ? 'active' : ''
                    }`}
                    // Changing tab clears nothing else: company, location and
                    // date stay put, because the same question asked of another
                    // module is the commonest reason to switch.
                    onClick={() => patchUrl({ tab: tab.key })}
                    title={tab.description || tab.label}>
                    {tab.icon && <IconifyIcon icon={tab.icon} />}
                    {tab.label}
                    {tab.service === 'erp' && (
                      <span className="text-muted" style={{ fontSize: '0.6rem' }}>ERP</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>

            <div className="d-flex align-items-center gap-2 pb-2">
              {isRefreshing && <Spinner animation="border" size="sm" className="text-muted" />}
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none p-0"
                disabled={savingPreference || !activeTab || savedTab === activeTab?.key}
                onClick={onSaveDefault}
                title="Open this tab by default, on any device">
                <IconifyIcon
                  icon={savedTab === activeTab?.key ? 'solar:pin-bold' : 'solar:pin-linear'}
                  className="me-1"
                />
                {savedTab === activeTab?.key ? 'Default tab' : 'Set as default'}
              </button>
            </div>
          </div>
          )}

          {(showCompany || showLocation) && (
            <div className="border-top px-3 py-2">
              <Row className="g-2 align-items-center">
                {showCompany && (
                  <Col xs={12} sm={6} md={3}>
                    <Form.Select
                      size="sm"
                      value={urlCompany}
                      // Changing company invalidates the chosen location: a
                      // location id from the old company would silently scope
                      // every widget to nothing.
                      onChange={(event) => patchUrl({ company: event.target.value, location: '' })}>
                      <option value="">All companies</option>
                      {companies.map((entry) => (
                        <option key={entry.id} value={entry.id}>{entry.name}</option>
                      ))}
                    </Form.Select>
                  </Col>
                )}
                {showLocation && (
                  <Col xs={12} sm={6} md={3}>
                    <Form.Select
                      size="sm"
                      value={urlLocation}
                      onChange={(event) => patchUrl({ location: event.target.value })}>
                      <option value="">All locations</option>
                      {locations.map((entry) => (
                        <option key={entry.id} value={entry.id}>{entry.name}</option>
                      ))}
                    </Form.Select>
                  </Col>
                )}
              </Row>
            </div>
          )}
        </CardBody>
      </Card>
      )}

      {/* Chrome by default: what is blocked on you is the first thing you should
          see whichever area you are looking at -- and now the place you can
          clear it from, rather than a list of links to seven other pages.
          A page that wants it lower down asks for `approvalsPlacement="tab"`
          and receives it, so the panel is never rendered twice. */}
      {approvalsPlacement === 'top' && (
        <ApprovalCenterPanel approvals={approvals} filters={filters} allowActions />
      )}

      {activeTab && renderTab
        ? renderTab({
            tab: activeTab,
            filters,
            tabs,
            scope,
            approvals: approvalsPlacement === 'tab' ? approvals : null,
          })
        : activeTab && (
            <Boundary
              status="ready"
              isEmpty
              minHeight={220}
              emptyMessage={`${activeTab.label} is not built yet`}
              emptyHint="This tab is defined in the manifest and its widgets arrive in a later phase."
            />
          )}
    </>
  )
}

export default DashboardShell
