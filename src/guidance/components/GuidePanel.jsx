'use client'

/**
 * The page guide: a side panel with what the page is for, what each control
 * does, what each field means, step-by-step walkthroughs and FAQs.
 *
 * Non-modal on purpose (no backdrop, no focus trap, page still scrolls): the
 * point of a guide is to read it while using the page, and "Show me" has to be
 * able to point at things behind it. That makes it a WAI-ARIA non-modal
 * dialog; Esc and the close button still dismiss it and focus returns to the
 * help button.
 */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Accordion, Badge, Form, Nav, Offcanvas } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { findMenuItem } from '@/helpers/Menu'
import { useGuidance } from '../GuidanceContext'
import { workflowPosition } from '../book'
import GuideText from '../GuideText'

const TABS = [
  { key: 'overview', label: 'Overview', icon: 'solar:book-2-broken' },
  { key: 'actions', label: 'Actions', icon: 'solar:cursor-broken' },
  { key: 'fields', label: 'Fields', icon: 'solar:text-field-broken' },
  { key: 'flows', label: 'How to', icon: 'solar:routing-2-broken' },
  { key: 'faqs', label: 'FAQ', icon: 'solar:chat-round-dots-broken' },
]

const matches = (q, ...texts) => texts.some((t) => t && t.toLowerCase().includes(q))

const ShowMe = ({ onClick, label }) => (
  <AppButton variant="soft-primary" size="sm" icon="solar:target-broken" onClick={onClick} aria-label={`Show ${label} on the page`}>
    Show me
  </AppButton>
)

const ActionItem = ({ action, onShow }) => (
  <li className="guide-item">
    <div className="d-flex align-items-start justify-content-between gap-2">
      <div className="min-w-0">
        <div className="fw-semibold text-body-emphasis">{action.label}</div>
        <GuideText as="p" className="mb-1 text-muted fs-13" text={action.does} />
        {action.permission && (
          <Badge bg="light" text="dark" className="border fw-normal">
            Needs “{action.permission}” permission
          </Badge>
        )}
      </div>
      <ShowMe onClick={onShow} label={action.label} />
    </div>
  </li>
)

const FieldItem = ({ field, onShow }) => (
  <li className="guide-item">
    <div className="d-flex align-items-start justify-content-between gap-2">
      <div className="min-w-0">
        <div className="fw-semibold text-body-emphasis d-flex align-items-center gap-2 flex-wrap">
          {field.label}
          {field.required && <Badge bg="danger-subtle" text="danger" className="fw-normal">Required</Badge>}
        </div>
        <GuideText as="p" className="mb-1 text-muted fs-13" text={field.meaning} />
        <dl className="guide-field-meta mb-0">
          {field.format && (<><dt>Format</dt><dd><GuideText text={field.format} /></dd></>)}
          {field.example && (<><dt>Example</dt><dd><code>{field.example}</code></dd></>)}
          {field.rules && (<><dt>Rules</dt><dd><GuideText text={field.rules} /></dd></>)}
        </dl>
      </div>
      <ShowMe onClick={onShow} label={field.label} />
    </div>
  </li>
)

const FlowCard = ({ flow, onStart }) => (
  <div className="guide-flow">
    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
      <div>
        <div className="fw-semibold text-body-emphasis">{flow.title}</div>
        {flow.summary && <GuideText as="p" className="mb-0 text-muted fs-13" text={flow.summary} />}
      </div>
      <AppButton variant="primary" size="sm" icon="solar:play-circle-broken" onClick={onStart}>
        Walk me through
      </AppButton>
    </div>
    <ol className="guide-steps mb-0">
      {flow.steps.map((step, i) => (
        <li key={i}>
          <span className="fw-medium">{step.title}</span>
          <GuideText as="div" className="text-muted fs-12" text={step.text} />
        </li>
      ))}
    </ol>
  </div>
)

const LoadingState = () => (
  <div className="placeholder-glow" aria-busy="true" aria-live="polite">
    <span className="visually-hidden">Loading guide…</span>
    {[80, 95, 60, 90, 70].map((w, i) => (
      <span key={i} className="placeholder col-12 mb-2 rounded" style={{ width: `${w}%`, height: 14 }} />
    ))}
  </div>
)

const GuidePanel = () => {
  const g = useGuidance()
  const [tab, setTab] = useState('overview')
  const [query, setQuery] = useState('')
  const guide = g.guide
  const q = query.trim().toLowerCase()

  const counts = useMemo(
    () => ({
      actions: guide?.actions?.length || 0,
      fields: guide?.fields?.length || 0,
      flows: guide?.flows?.length || 0,
      faqs: guide?.faqs?.length || 0,
    }),
    [guide]
  )

  const results = useMemo(() => {
    if (!guide || !q) return null
    return {
      actions: (guide.actions || []).filter((a) => matches(q, a.label, a.does)),
      fields: (guide.fields || []).filter((f) => matches(q, f.label, f.meaning, f.format, f.rules, f.group)),
      flows: (guide.flows || []).filter((f) => matches(q, f.title, f.summary, ...f.steps.map((s) => s.title + ' ' + s.text))),
      faqs: (guide.faqs || []).filter((f) => matches(q, f.q, f.a)),
    }
  }, [guide, q])

  const fieldGroups = useMemo(() => {
    const groups = new Map()
    for (const f of guide?.fields || []) {
      const name = f.group || 'Fields'
      if (!groups.has(name)) groups.set(name, [])
      groups.get(name).push(f)
    }
    return [...groups.entries()]
  }, [guide])

  const related = useMemo(
    () => (guide?.related || []).map((key) => findMenuItem(MENU_ITEMS, key)).filter((item) => item?.url),
    [guide]
  )

  const isUpdated = guide && g.seenVersion > 0 && g.seenVersion < guide.version

  // Where this page sits in the Nexora User Guide's workflow (book.js).
  const position = useMemo(() => {
    const pos = guide && workflowPosition(guide.key)
    if (!pos) return null
    const item = (key) => (key ? findMenuItem(MENU_ITEMS, key.split('/')[0]) : null)
    return { ...pos, previousItem: item(pos.previous), nextItem: item(pos.next) }
  }, [guide])

  const renderActions = (list) => (
    <ul className="guide-list">{list.map((a) => <ActionItem key={a.anchor} action={a} onShow={() => g.showAnchor(a)} />)}</ul>
  )
  const renderFields = (list) => (
    <ul className="guide-list">{list.map((f) => <FieldItem key={f.anchor} field={f} onShow={() => g.showAnchor(f)} />)}</ul>
  )
  const renderFlows = (list) => list.map((f) => <FlowCard key={f.id} flow={f} onStart={() => g.startFlow(f.id)} />)
  const renderFaqs = (list) => (
    <Accordion flush alwaysOpen className="guide-faq">
      {list.map((f, i) => (
        <Accordion.Item eventKey={String(i)} key={i}>
          <Accordion.Header>{f.q}</Accordion.Header>
          <Accordion.Body><GuideText as="p" className="mb-0 fs-13" text={f.a} /></Accordion.Body>
        </Accordion.Item>
      ))}
    </Accordion>
  )

  let body
  if (g.status === 'loading' || (g.status === 'idle' && g.panelOpen)) body = <LoadingState />
  else if (g.status === 'error')
    body = (
      <div className="text-center py-5">
        <p className="text-muted">The guide could not be loaded. Check your connection and try again.</p>
        <AppButton variant="primary" icon="solar:restart-broken" onClick={g.retry}>Try again</AppButton>
      </div>
    )
  else if (guide && results) {
    const total = results.actions.length + results.fields.length + results.flows.length + results.faqs.length
    body = total === 0 ? (
      <p className="text-muted text-center py-4 mb-0">Nothing in this guide matches “{query}”.</p>
    ) : (
      <>
        {results.flows.length > 0 && <section><h6 className="guide-h">How to</h6>{renderFlows(results.flows)}</section>}
        {results.actions.length > 0 && <section><h6 className="guide-h">Actions</h6>{renderActions(results.actions)}</section>}
        {results.fields.length > 0 && <section><h6 className="guide-h">Fields</h6>{renderFields(results.fields)}</section>}
        {results.faqs.length > 0 && <section><h6 className="guide-h">FAQ</h6>{renderFaqs(results.faqs)}</section>}
      </>
    )
  } else if (guide) {
    body = {
      overview: (
        <>
          <GuideText as="p" className="fs-14" text={guide.summary} />
          {guide.audience && (
            <p className="text-muted fs-13"><IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />{guide.audience}</p>
          )}
          {position && (
            <section className="guide-workflow mb-3" aria-label="Where this page sits in the workflow">
              <div className="guide-workflow-head">
                <span className="guide-workflow-dot" style={{ background: position.part.color }} />
                Part {position.partNumber} · {position.part.title}
                <span className="ms-auto">Step {position.step} of {position.steps}</span>
              </div>
              <div className="guide-workflow-track" aria-hidden="true">
                {position.part.chapters.map((k, i) => (
                  <span key={k} className={i + 1 < position.step ? 'done' : i + 1 === position.step ? 'here' : ''} style={i + 1 === position.step ? { background: position.part.color } : undefined} />
                ))}
              </div>
              <div className="guide-workflow-links">
                {position.previousItem?.url ? (
                  <Link href={position.previousItem.url} onClick={g.closePanel}>← {position.previousItem.label}</Link>
                ) : <span />}
                {position.nextItem?.url && (
                  <Link href={position.nextItem.url} onClick={g.closePanel}>Next: {position.nextItem.label} →</Link>
                )}
              </div>
            </section>
          )}
          {(guide.sections || []).map((s, i) => (
            <section key={i} className="mb-3">
              <h6 className="guide-h">{s.title}</h6>
              <GuideText as="p" className="fs-13 mb-0" text={s.body} />
            </section>
          ))}
          {counts.flows > 0 && (
            <section className="mb-3">
              <h6 className="guide-h">Walkthroughs</h6>
              <div className="d-flex flex-column gap-2">
                {guide.flows.map((f) => (
                  <button key={f.id} type="button" className="guide-quick-start" onClick={() => g.startFlow(f.id)}>
                    <IconifyIcon icon="solar:play-circle-broken" className="fs-18 text-primary" />
                    <span>{f.title}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {related.length > 0 && (
            <section>
              <h6 className="guide-h">Related pages</h6>
              <ul className="list-unstyled mb-0">
                {related.map((item) => (
                  <li key={item.key}><Link href={item.url} onClick={g.closePanel}>{item.label}</Link></li>
                ))}
              </ul>
            </section>
          )}
        </>
      ),
      actions: renderActions(guide.actions || []),
      fields: fieldGroups.map(([name, list]) => (
        <section key={name} className="mb-3">
          {fieldGroups.length > 1 && <h6 className="guide-h">{name}</h6>}
          {renderFields(list)}
        </section>
      )),
      flows: renderFlows(guide.flows || []),
      faqs: renderFaqs(guide.faqs || []),
    }[tab]
  }

  return (
    <Offcanvas
      show={g.panelOpen}
      onHide={g.closePanel}
      placement="end"
      backdrop={false}
      scroll
      enforceFocus={false}
      // Focus goes back to the help button on close -- except when a
      // walkthrough takes over, which focuses its own step card.
      restoreFocus={!g.tour}
      className="guide-panel"
      aria-labelledby="guide-panel-title"
    >
      <Offcanvas.Header closeButton closeLabel="Close guide" className="border-bottom">
        <div className="min-w-0">
          <div className="text-muted fs-11 text-uppercase fw-semibold d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:question-circle-broken" /> Page guide{guide?.module ? ` · ${guide.module}` : ''}
          </div>
          <Offcanvas.Title id="guide-panel-title" as="h5" className="mb-0 text-truncate">
            {guide?.title || 'Guide'}
          </Offcanvas.Title>
          {isUpdated && <Badge bg="info-subtle" text="info" className="mt-1 fw-normal">Updated since you last read it</Badge>}
        </div>
      </Offcanvas.Header>

      {guide && (
        <div className="guide-toolbar">
          <Form.Control
            type="search"
            size="sm"
            placeholder="Search this guide…"
            aria-label="Search this guide"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <AppButton
            variant={g.hints ? 'primary' : 'soft-secondary'}
            size="sm"
            icon="solar:info-square-broken"
            onClick={g.toggleHints}
            aria-pressed={g.hints}
            title="Put a ? on every field and button this guide explains"
          >
            Hints
          </AppButton>
        </div>
      )}

      {guide && !q && (
        <Nav variant="underline" activeKey={tab} onSelect={(k) => setTab(k)} className="guide-tabs" role="tablist">
          {TABS.filter((t) => t.key === 'overview' || counts[t.key] > 0).map((t) => (
            <Nav.Item key={t.key}>
              <Nav.Link eventKey={t.key} role="tab" aria-selected={tab === t.key}>
                {t.label}
                {counts[t.key] > 0 && <span className="guide-count">{counts[t.key]}</span>}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>
      )}

      <Offcanvas.Body className="guide-body">{body}</Offcanvas.Body>

      {guide && (
        <div className="guide-footer">
          Reviewed {guide.updated} · v{guide.version}
        </div>
      )}
    </Offcanvas>
  )
}

export default GuidePanel
