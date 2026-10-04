/**
 * Renders the Nexora User Guide -- one book, in workflow order -- as
 * print-ready HTML for Chromium's page.pdf().
 *
 *   Cover (the workflow drawn as a journey)
 *   About this edition · Contents · The workflow at a glance
 *   For each part: a divider cover with its steps as a chain, then its chapters
 *   Index (A–Z, with page numbers)
 *
 * A chapter follows a conventional software user manual: what the page is for,
 * where it sits in the workflow, the screen with numbered callouts, procedures
 * (Google developer style: one imperative action per step, UI names in bold,
 * the result after the action), every control, every field, FAQs.
 *
 * Page numbers: the first render carries invisible @@markers@@; the builder
 * reads which page each landed on (pdftotext) and renders again with the
 * numbers filled in and the markers gone. Nothing in this file knows pages.
 */

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** Guide text: escaped, with **bold** for UI names -- the same rule as GuideText.jsx. */
const text = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX']

/** Builds the page model once: numbering, ids, serial neighbours and the index entries. */
export function planBook({ book, guides, labelOf }, selected) {
  let chapterNo = 0
  const parts = book.parts.map((part, pi) => {
    const steps = part.chapters.map((key, si) => {
      const included = selected.has(key)
      return {
        key,
        step: si + 1,
        label: labelOf(key),
        written: guides.has(key),
        included,
        number: included ? ++chapterNo : null,
        id: `ch-${slug(key)}`,
      }
    })
    return {
      ...part,
      numeral: ROMAN[pi] || String(pi + 1),
      id: `part-${part.id}`,
      steps,
      included: steps.some((s) => s.included),
    }
  })

  // Serial neighbours across the whole book, written or not: the workflow is
  // the workflow even where the guide is still missing.
  const flat = parts.flatMap((p) => p.steps.map((s) => ({ ...s, part: p })))
  const neighbours = new Map(flat.map((s, i) => [s.key, { previous: flat[i - 1] || null, next: flat[i + 1] || null }]))

  const index = []
  let n = 0
  const add = (term, where, id) => index.push({ term, where, id })
  for (const part of parts.filter((p) => p.included)) {
    add(part.title, `Part ${part.numeral}`, part.id)
    for (const s of part.steps.filter((x) => x.included)) {
      const g = guides.get(s.key)
      add(g.title, `Chapter ${s.number}`, s.id)
      s.marks = { actions: {}, fields: {}, flows: {} }
      for (const a of g.actions || []) add(a.label, g.title, (s.marks.actions[a.anchor] = `ix-${++n}`))
      for (const f of g.fields || []) add(f.label, g.title, (s.marks.fields[f.anchor] = `ix-${++n}`))
      for (const f of g.flows || []) add(f.title, g.title, (s.marks.flows[f.id] = `ix-${++n}`))
    }
  }
  return {
    parts,
    neighbours,
    index,
    chapters: flat.filter((s) => s.included),
    totalSteps: flat.length,
    writtenSteps: flat.filter((s) => s.written).length,
  }
}

/** Every id the builder should find a page for. */
export const markerIds = (plan) => [...new Set(['about', 'contents', 'glance', 'index', ...plan.index.map((e) => e.id)])]

// ---------------------------------------------------------------- cover ----

/** The cover: the book's parts as stations on one winding road. */
function cover({ book, plan, edition, logos }) {
  const parts = plan.parts
  const perRow = 5
  const rows = Math.ceil(parts.length / perRow)
  const x0 = 32
  const x1 = 178
  const yTop = 152
  const rowGap = rows > 1 ? Math.min(40, 96 / (rows - 1)) : 0
  const pts = parts.map((p, i) => {
    const r = Math.floor(i / perRow)
    const c = i % perRow
    const t = c / (perRow - 1)
    const x = r % 2 === 0 ? x0 + t * (x1 - x0) : x1 - t * (x1 - x0)
    return { x, y: yTop + r * rowGap, p }
  })
  let d = `M ${pts[0].x - 20} ${pts[0].y} L ${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    if (a.y === b.y) d += ` L ${b.x} ${b.y}`
    else {
      const ex = a.x + (a.x > 105 ? 1 : -1) * 18
      d += ` C ${ex} ${a.y}, ${ex} ${b.y}, ${b.x} ${b.y}`
    }
  }
  const last = pts[pts.length - 1]
  const flagX = last.x + (pts.length > 1 && last.x < pts[pts.length - 2].x ? -14 : 14)
  d += ` L ${flagX} ${last.y}`

  const stations = pts
    .map(({ x, y, p }) => {
      const on = p.steps.some((s) => s.written)
      return `
      <g>
        ${on ? `<circle cx="${x}" cy="${y}" r="8" fill="${p.color}" fill-opacity=".28"/>` : ''}
        <circle cx="${x}" cy="${y}" r="5.2" fill="${on ? p.color : '#1e1b4b'}" stroke="${on ? '#fff' : 'rgba(255,255,255,.55)'}" stroke-width="${on ? 0.9 : 0.5}" ${on ? '' : 'stroke-dasharray="1.2 1"'}/>
        <text x="${x}" y="${y + 1.3}" text-anchor="middle" class="cv-num">${p.numeral}</text>
        <text x="${x}" y="${y + 11}" text-anchor="middle" class="cv-lbl${on ? ' on' : ''}">${esc(p.short || p.title)}</text>
      </g>`
    })
    .join('')

  const pct = Math.round((plan.writtenSteps / plan.totalSteps) * 100)
  return `
  <section class="cover">
    <svg class="cover-art" viewBox="0 0 210 297" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="cvbg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#1e1b4b"/><stop offset=".55" stop-color="#312e81"/><stop offset="1" stop-color="#5b21b6"/>
        </linearGradient>
        <radialGradient id="cvglow1" cx=".88" cy=".1" r=".55"><stop offset="0" stop-color="#818cf8" stop-opacity=".6"/><stop offset="1" stop-color="#818cf8" stop-opacity="0"/></radialGradient>
        <radialGradient id="cvglow2" cx=".05" cy=".98" r=".6"><stop offset="0" stop-color="#22d3ee" stop-opacity=".3"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
        <pattern id="cvdots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".35" fill="#fff" fill-opacity=".09"/></pattern>
        <linearGradient id="cvroad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a5b4fc"/><stop offset="1" stop-color="#f0abfc"/></linearGradient>
      </defs>
      <rect width="210" height="297" fill="url(#cvbg)"/>
      <rect width="210" height="297" fill="url(#cvglow1)"/>
      <rect width="210" height="297" fill="url(#cvglow2)"/>
      <rect width="210" height="297" fill="url(#cvdots)"/>
      <g opacity=".14" fill="none" stroke="#fff" stroke-width=".3">
        <circle cx="178" cy="40" r="22"/><circle cx="178" cy="40" r="32"/><circle cx="178" cy="40" r="44"/>
      </g>
      <path d="${d}" fill="none" stroke="#0f0d2e" stroke-opacity=".4" stroke-width="7.5" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="url(#cvroad)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 2.2"/>
      <g transform="translate(${flagX} ${last.y})"><path d="M0 0 V-9 L6 -7 L0 -5" fill="#f0abfc" stroke="#f0abfc" stroke-width=".4"/></g>
      <g transform="translate(${pts[0].x - 20} ${pts[0].y})"><circle r="1.6" fill="#a5b4fc"/></g>
      ${stations}
    </svg>
    <div class="cover-text">
      <img class="cv-logo" src="${logos.nexoraLight}" alt="Nexora" />
      <h1 class="cv-title">User Guide</h1>
      <p class="cv-sub">${esc(book.subtitle)}</p>
      <p class="cv-hint">Follow the road. Every stop is a part of this book, in the order you will use Nexora — from setting up your company to closing the books.</p>
    </div>
    <div class="cover-foot">
      <div><span>Edition</span><b>${esc(edition)}</b></div>
      <div><span>Chapters</span><b>${plan.chapters.length}</b></div>
      <div><span>Workflow covered</span><b>${plan.writtenSteps} of ${plan.totalSteps} steps · ${pct}%</b></div>
      <div class="cv-org"><span>A product of</span><img src="${logos.tcl}" alt="TCL Informatix Ltd." /></div>
    </div>
  </section>`
}

// ---------------------------------------------------- front matter pages ----

function about({ plan, guides, edition, generatedAt, mark }) {
  const rows = plan.chapters
    .map((c) => {
      const g = guides.get(c.key)
      return `<tr><td>${c.number}</td><td>${esc(g.title)}</td><td>Part ${c.part.numeral}</td><td>v${g.version}</td><td>${esc(g.updated)}</td></tr>`
    })
    .join('')
  return `
  <section class="front" id="about">${mark('about')}
    <h1>About this guide</h1>
    <p class="lead">This is one book for all of Nexora. It follows the order a company actually works in: set up the organisation, decide who can do what, define pay, bring people in, and then run the day-to-day — attendance, payroll, projects, buying, stock and accounts. Read a part from its first step, or jump straight to the page you are on.</p>
    <h2>How to read it</h2>
    <ul class="howto">
      <li><b>Parts</b> are stages of the workflow. Each opens with a cover that shows its steps in order; steps not documented yet are marked <em>later edition</em>.</li>
      <li><b>Chapters</b> are pages of Nexora. Each one shows where it sits in the workflow: what comes before it and what to do next.</li>
      <li>Numbers on a screenshot <span class="badge">1</span> match the rows of the table under it.</li>
      <li>Names of buttons, tabs and fields are in <b>bold</b>. Some buttons appear only if your role has the permission shown in the <em>Controls</em> table.</li>
      <li>Looking for one field or button? Use the <a href="#index">Index</a> at the back, the bookmarks panel of your PDF reader, or search (Ctrl + F).</li>
      <li>Inside Nexora, the <span class="qmark">?</span> next to a page title (or <kbd>Shift</kbd> + <kbd>?</kbd>) opens the same guide, with walkthroughs that point at the screen.</li>
    </ul>
    <h2>This edition</h2>
    <p class="muted">Edition ${esc(edition)}, generated ${esc(generatedAt)}. It covers ${plan.writtenSteps} of the ${plan.totalSteps} steps in the Nexora workflow. Each new edition adds chapters in their place in the workflow, so the order you learn in never changes.</p>
    <table class="ed"><thead><tr><th>Ch.</th><th>Chapter</th><th>Part</th><th>Guide</th><th>Reviewed</th></tr></thead><tbody>${rows}</tbody></table>
  </section>`
}

function contents({ plan, pageNumbers, mark }) {
  const pg = (id) => `<span class="pg">${pageNumbers[id] || ''}</span>`
  const parts = plan.parts
    .map((p) => {
      if (!p.included) {
        return `<li class="toc-part off"><span class="row"><span class="num" style="--c:${p.color}">${p.numeral}</span><span class="t">${esc(p.title)}</span></span><span class="later">later edition</span></li>`
      }
      const chapters = p.steps
        .filter((s) => s.included)
        .map((s) => `<li class="toc-ch"><a href="#${s.id}"><span class="cn">${s.number}</span>${esc(s.label)}</a>${pg(s.id)}</li>`)
        .join('')
      return `<li class="toc-part"><a class="row" href="#${p.id}"><span class="num" style="--c:${p.color}">${p.numeral}</span><span class="t">${esc(p.title)}</span></a>${pg(p.id)}<ol>${chapters}</ol></li>`
    })
    .join('')
  return `
  <section class="front" id="contents">${mark('contents')}
    <h1>Contents</h1>
    <ol class="toc">
      <li class="toc-front"><a href="#about">About this guide</a>${pg('about')}</li>
      <li class="toc-front"><a href="#glance">The workflow at a glance</a>${pg('glance')}</li>
      ${parts}
      <li class="toc-front"><a href="#index">Index</a>${pg('index')}</li>
    </ol>
  </section>`
}

function glance({ plan, pageNumbers, mark }) {
  const rows = plan.parts
    .map((p) => {
      const done = p.steps.filter((s) => s.written).length
      const pct = Math.round((done / p.steps.length) * 100)
      const title = p.included ? `<a href="#${p.id}">${esc(p.title)}</a>` : esc(p.title)
      const page = p.included && pageNumbers[p.id] ? `<span class="gl-pg">p. ${pageNumbers[p.id]}</span>` : ''
      return `
      <li class="gl-row${p.included ? '' : ' off'}" style="--c:${p.color}">
        <span class="gl-num">${p.numeral}</span>
        <div class="gl-body">
          <div class="gl-title"><span>${title}${page}</span><span class="gl-meta"><span class="gl-bar"><span style="width:${Math.max(pct, 2)}%"></span></span>${done} / ${p.steps.length} steps</span></div>
          <div class="gl-sum">${esc(p.summary)}</div>
        </div>
      </li>`
    })
    .join('')
  return `
  <section class="front glance" id="glance">${mark('glance')}
    <h1>The workflow at a glance</h1>
    <p class="lead">Nexora from start to finish. Each part builds on the ones before it.</p>
    <ol class="gl">${rows}</ol>
  </section>`
}

// ------------------------------------------------------------- dividers ----

/** A part's cover page: its place in the book and its steps as a chain. */
function divider(part, { pageNumbers, mark, logos }) {
  const two = part.steps.length > 12
  const steps = part.steps
    .map((s) => {
      const where = s.included
        ? `<a class="dv-pg" href="#${s.id}">Ch. ${s.number}${pageNumbers[s.id] ? ` · p. ${pageNumbers[s.id]}` : ''}</a>`
        : `<span class="dv-later">${s.written ? 'not in this print' : 'later edition'}</span>`
      return `<li class="${s.included ? 'on' : ''}"><span class="dv-dot">${s.step}</span><span class="dv-lbl">${esc(s.label)}</span>${where}</li>`
    })
    .join('')
  return `
  <section class="divider" id="${part.id}" style="--c:${part.color}">${mark(part.id)}
    <svg class="dv-art" viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true">
      <rect width="210" height="297" fill="#fff"/>
      <rect width="210" height="74" fill="${part.color}"/>
      <path d="M0 74 C 60 92, 150 56, 210 78 L210 0 L0 0 Z" fill="${part.color}"/>
      <path d="M0 80 C 70 98, 140 62, 210 86" fill="none" stroke="${part.color}" stroke-opacity=".25" stroke-width="1.2"/>
      <g fill="#fff" fill-opacity=".08"><circle cx="186" cy="18" r="30"/><circle cx="160" cy="58" r="14"/></g>
    </svg>
    <div class="dv-numeral" aria-hidden="true">${part.numeral}</div>
    <span class="dv-logo"><img src="${logos.nexoraDark}" alt="Nexora" /></span>
    <div class="dv-head">
      <div class="dv-kicker">Part ${part.numeral} · ${part.steps.length} steps</div>
      <h1 class="dv-title">${esc(part.title)}</h1>
    </div>
    <div class="dv-inner">
      <p class="dv-sum">${esc(part.summary)}</p>
      <div class="dv-flow-h">The workflow, in order</div>
      <ol class="dv-flow${two ? ' two' : ''}">${steps}</ol>
    </div>
  </section>`
}

// -------------------------------------------------------------- chapter ----

function legendTable(guide, legend) {
  if (!legend.length) return ''
  const byAnchor = new Map([...(guide.actions || []), ...(guide.fields || [])].map((i) => [i.anchor, i]))
  const rows = legend
    .map(({ n, anchor }) => {
      const item = byAnchor.get(anchor)
      if (!item) return ''
      const required = item.required ? ' <span class="req">Required</span>' : ''
      return `<tr><td class="num"><span class="badge">${n}</span></td><td class="name">${esc(item.label)}${required}</td><td>${text(item.does || item.meaning)}</td></tr>`
    })
    .join('')
  return `<table class="legend"><thead><tr><th>#</th><th>Element</th><th>What it does / means</th></tr></thead><tbody>${rows}</tbody></table>`
}

function chapter(step, guide, shots, { plan, mark, pageNumbers }) {
  const { number: no, id, part } = step
  const nb = plan.neighbours.get(step.key)
  const neighbour = (s, dir) => {
    const head = dir === 'prev' ? 'Before this' : 'Next step'
    if (!s) return `<div class="wf-${dir} none"><span>${head}</span>${dir === 'prev' ? 'This is where Nexora starts' : 'This is the last step'}</div>`
    const label = esc(s.label)
    const ref = s.included ? `<a href="#${s.id}">${label}</a>` : `${label} <i>· later edition</i>`
    const pg = s.included && pageNumbers[s.id] ? ` <b>p. ${pageNumbers[s.id]}</b>` : ''
    return `<div class="wf-${dir}"><span>${head}</span>${ref}${pg}</div>`
  }
  const track = part.steps
    .map((s) => `<span class="${s.step < step.step ? 'done' : s.step === step.step ? 'here' : ''}"></span>`)
    .join('')

  const sections = (guide.sections || []).map((s) => `<h3>${esc(s.title)}</h3><p>${text(s.body)}</p>`).join('')

  const screens = (shots?.screens || [])
    .map(
      (s, i) => `
      <figure class="screen">
        <figcaption><span class="fig">Figure ${no}.${i + 1}</span> ${esc(s.title)}${s.caption ? ` — ${text(s.caption)}` : ''}</figcaption>
        <img src="${esc(s.image)}" alt="${esc(s.title)}" />
      </figure>
      ${legendTable(guide, s.legend)}`
    )
    .join('')

  const flows = (guide.flows || [])
    .map((flow, fi) => {
      const images = shots?.flows?.[flow.id] || []
      const steps = flow.steps
        .map(
          (st, i) => `
          <li class="step">
            <div class="step-title">${esc(st.title)}</div>
            <p>${text(st.text)}</p>
            ${st.result ? `<p class="result"><b>Result:</b> ${text(st.result)}</p>` : ''}
            ${images[i] ? `<img class="step-img" src="${esc(images[i])}" alt="${esc(st.title)}" />` : ''}
          </li>`
        )
        .join('')
      const pathLine = flow.steps.map((s) => `<span>${esc(s.title)}</span>`).join('<i>→</i>')
      return `
        <section class="flow" id="${id}-flow-${slug(flow.id)}">${mark(step.marks.flows[flow.id])}
          <h3>${no}.3.${fi + 1} ${esc(flow.title)}</h3>
          ${flow.summary ? `<p>${text(flow.summary)}</p>` : ''}
          <div class="flow-path">${pathLine}</div>
          <ol class="steps">${steps}</ol>
        </section>`
    })
    .join('')

  const actions = (guide.actions || []).length
    ? `<table class="grid"><colgroup><col style="width:28%"><col><col style="width:18%"></colgroup>
        <thead><tr><th>Control</th><th>What it does</th><th>Needs permission</th></tr></thead><tbody>${guide.actions
          .map(
            (a) =>
              `<tr><td class="name">${mark(step.marks.actions[a.anchor])}${esc(a.label)}</td><td>${text(a.does)}</td><td>${a.permission ? `<code>${esc(a.permission)}</code>` : '—'}</td></tr>`
          )
          .join('')}</tbody></table>`
    : ''

  const groups = new Map()
  for (const f of guide.fields || []) {
    const g = f.group || 'Fields'
    if (!groups.has(g)) groups.set(g, [])
    groups.get(g).push(f)
  }
  const fields = [...groups.entries()]
    .map(
      ([g, list]) => `
      <h4>${esc(g)}</h4>
      <table class="grid dict"><colgroup><col style="width:24%"><col style="width:36%"><col style="width:20%"><col style="width:20%"></colgroup>
        <thead><tr><th>Field</th><th>Meaning</th><th>Format &amp; example</th><th>Rules</th></tr></thead>
        <tbody>${list
          .map(
            (f) => `<tr>
              <td class="name">${mark(step.marks.fields[f.anchor])}${esc(f.label)}${f.required ? ' <span class="req">Required</span>' : ''}</td>
              <td>${text(f.meaning)}</td>
              <td>${f.format ? text(f.format) : ''}${f.example ? `<div class="ex">e.g. <code>${esc(f.example)}</code></div>` : ''}</td>
              <td>${f.rules ? text(f.rules) : ''}</td>
            </tr>`
          )
          .join('')}</tbody>
      </table>`
    )
    .join('')

  const faqs = (guide.faqs || []).map((f) => `<dt>${esc(f.q)}</dt><dd>${text(f.a)}</dd>`).join('')
  const n = (guide.flows || []).length ? 4 : 3

  return `
  <article class="chapter" id="${id}" style="--c:${part.color}">${mark(id)}
    <header class="ch-head">
      <div class="ch-kicker"><span class="ch-part">Part ${part.numeral} · ${esc(part.title)}</span><span>Step ${step.step} of ${part.steps.length}</span></div>
      <h1><span class="chnum">${no}</span>${esc(guide.title)}</h1>
      <div class="ch-track">${track}</div>
      <p class="lead">${text(guide.summary)}</p>
      <div class="wf">${neighbour(nb.previous, 'prev')}${neighbour(nb.next, 'next')}</div>
      <dl class="meta">
        ${guide.audience ? `<div><dt>Who uses it</dt><dd>${esc(guide.audience)}</dd></div>` : ''}
        <div><dt>In Nexora</dt><dd><code>${esc(guide.route || '')}</code></dd></div>
        <div><dt>Guide</dt><dd>v${guide.version} · reviewed ${esc(guide.updated)}</dd></div>
      </dl>
    </header>
    <h2>${no}.1 Overview</h2>
    ${sections}
    <h2>${no}.2 The screen</h2>
    ${screens || '<p class="muted">No screenshot in this edition.</p>'}
    ${flows ? `<h2 class="break">${no}.3 How to</h2>${flows}` : ''}
    <h2 class="break">${no}.${n} Controls</h2>
    ${actions}
    ${fields ? `<h2>${no}.${n + 1} Field dictionary</h2>${fields}` : ''}
    ${faqs ? `<h2>${no}.${n + 2} Frequently asked questions</h2><dl class="faq">${faqs}</dl>` : ''}
  </article>`
}

// ---------------------------------------------------------------- index ----

function indexPage({ plan, pageNumbers, mark }) {
  const groups = new Map()
  for (const e of plan.index) {
    const k = e.term.trim().toLowerCase()
    if (!groups.has(k)) groups.set(k, { term: e.term.trim(), refs: [] })
    groups.get(k).refs.push(e)
  }
  const sorted = [...groups.values()].sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
  const letters = new Map()
  for (const g of sorted) {
    const L = /[a-z]/i.test(g.term[0]) ? g.term[0].toUpperCase() : '#'
    if (!letters.has(L)) letters.set(L, [])
    letters.get(L).push(g)
  }
  const body = [...letters.entries()]
    .map(
      ([L, list]) => `
      <section class="ix-letter" id="ix-${L}"><h3>${L}</h3>
        ${list
          .map((g) => {
            const refs = g.refs
              .map((r) => `<a href="#${r.id}">${esc(r.where)}${pageNumbers[r.id] ? ` <b>${pageNumbers[r.id]}</b>` : ''}</a>`)
              .join('; ')
            return `<div class="ix-e"><span class="ix-t">${esc(g.term)}</span> <span class="ix-r">${refs}</span></div>`
          })
          .join('')}
      </section>`
    )
    .join('')
  const jump = [...letters.keys()].map((L) => `<a href="#ix-${L}">${L}</a>`).join('')
  return `
  <section class="index" id="index">${mark('index')}
    <h1>Index</h1>
    <p class="muted">Parts, pages, buttons, fields and procedures from A to Z. Bold numbers are page numbers, and every entry is a link.</p>
    <div class="ix-jump">${jump}</div>
    <div class="ix-cols">${body}</div>
  </section>`
}

// ----------------------------------------------------------------- book ----

export function renderBook({ data, plan, shots, css, edition, generatedAt, logos, pageNumbers = {}, markers = true }) {
  const mark = (id) => (markers && id ? `<span class="pgmark">@@${id}@@</span>` : '')
  const ctx = { plan, pageNumbers, mark, logos }
  const body = plan.parts
    .filter((p) => p.included)
    .map(
      (p) =>
        divider(p, ctx) +
        p.steps
          .filter((s) => s.included)
          .map((s) => chapter({ ...s, part: p }, data.guides.get(s.key), shots[s.key], ctx))
          .join('')
    )
    .join('')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(data.book.title)}</title>
<style>${css}</style>
</head>
<body>
  ${cover({ book: data.book, plan, edition, logos })}
  ${about({ plan, guides: data.guides, edition, generatedAt, mark })}
  ${contents(ctx)}
  ${glance(ctx)}
  ${body}
  ${indexPage(ctx)}
</body>
</html>`
}
