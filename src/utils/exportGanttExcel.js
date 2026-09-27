/**
 * Export a project schedule as a working Excel model — not a screenshot of one.
 *
 * The point of "in Excel" is that the numbers keep working after they leave the
 * app. So durations, remaining days, forecast finishes, the weighted percent
 * complete and the Gantt bars themselves are all FORMULAS over the date cells:
 * change a finish date in the sheet and the duration, the roll-up and the bar
 * all move with it. A dump of pre-computed strings would look the same and be
 * dead on arrival.
 *
 * Three sheets:
 *   Schedule      the WBS as an outline (Excel's own grouping, so summaries
 *                 collapse), with formula columns and conditional formats.
 *   Gantt         a date grid whose bars are conditional-format rules bound to
 *                 the Schedule sheet's dates, plus a TODAY() marker column.
 *   Dependencies  predecessor → successor with type and lag.
 *
 * exceljs is loaded on demand; it is large and only matters to someone who
 * actually clicked Download.
 */

const HEADER_FILL = 'FF1F3864'
const SUMMARY_FILL = 'FFEAEFF7'
const BAR_FILL = 'FF7D6DFA'
const DONE_FILL = 'FF16A34A'
const TODAY_FILL = 'FFFFE08A'
const LATE_FONT = 'FFC2410C'

const asDate = (v) => {
  if (!v) return null
  const d = v instanceof Date ? v : new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

// Everything here works in UTC. `new Date('2026-07-24')` is UTC midnight and
// exceljs writes a Date by its UTC value, so building period columns with local
// getters put every header one day early east of Greenwich.
const startOfDay = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))

/** Column letter for a 1-based index (28 → 'AB'). */
const colLetter = (n) => {
  let s = ''
  let x = n
  while (x > 0) {
    const r = (x - 1) % 26
    s = String.fromCharCode(65 + r) + s
    x = Math.floor((x - 1) / 26)
  }
  return s
}

/** Period starts covering [min, max] at day / week / month granularity. */
const buildPeriods = (min, max, granularity) => {
  const out = []
  const cur = startOfDay(min)
  if (granularity === 'month') cur.setUTCDate(1)
  if (granularity === 'week') cur.setUTCDate(cur.getUTCDate() - ((cur.getUTCDay() + 6) % 7)) // back to Monday

  // A schedule spanning years would otherwise produce thousands of columns;
  // past the cap the grid coarsens rather than becoming unusable.
  const MAX_PERIODS = 200
  while (cur <= max && out.length < MAX_PERIODS) {
    out.push(new Date(cur))
    if (granularity === 'day') cur.setUTCDate(cur.getUTCDate() + 1)
    else if (granularity === 'week') cur.setUTCDate(cur.getUTCDate() + 7)
    else cur.setUTCMonth(cur.getUTCMonth() + 1)
  }
  return out
}

/** Pick the granularity that keeps the grid inside a sensible column count. */
const pickGranularity = (min, max) => {
  const days = (max - min) / 86400000
  if (days <= 90) return 'day'
  if (days <= 730) return 'week'
  return 'month'
}

/**
 * Order tasks parent-before-child and carry each one's depth, so the sheet can
 * use Excel's outline levels and the summary formulas can address a contiguous
 * child block.
 */
const flattenTree = (tasks) => {
  const byId = new Map(tasks.map((t) => [String(t.id), t]))
  const children = new Map()
  const roots = []
  tasks.forEach((t) => {
    const parent = t.parent_task ? String(t.parent_task) : null
    if (parent && byId.has(parent)) {
      if (!children.has(parent)) children.set(parent, [])
      children.get(parent).push(t)
    } else {
      roots.push(t)
    }
  })
  const bySort = (a, b) =>
    String(a.wbs_code || '').localeCompare(String(b.wbs_code || ''), undefined, { numeric: true })

  const out = []
  const walk = (list, depth) => {
    ;[...list].sort(bySort).forEach((t) => {
      out.push({ task: t, depth })
      walk(children.get(String(t.id)) || [], depth + 1)
    })
  }
  walk(roots, 0)
  return out
}

/**
 * Build the workbook. Separate from the download so the sheet layout, the
 * formulas and the conditional formats can be asserted in a test without a DOM.
 */
export const buildGanttWorkbook = async ({
  tasks = [],
  dependencies = [],
  milestones = [],
  schedule = {},
  projectCode = '',
}) => {
  const rows = flattenTree(tasks).filter(({ task }) => asDate(task.planned_start))
  if (rows.length === 0) throw new Error('No datable tasks to export.')

  const ExcelJS = (await import('exceljs')).default || (await import('exceljs'))
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Nexora ERP — Planning & Forecasting'
  wb.created = new Date()

  // ─── Sheet 1: Schedule ────────────────────────────────────────────────────
  const ws = wb.addWorksheet('Schedule', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 4 }],
    properties: { outlineLevelRow: 0 },
  })

  ws.mergeCells('A1:K1')
  ws.getCell('A1').value = `${projectCode ? `${projectCode} — ` : ''}${schedule.title || 'Project schedule'}${schedule.version ? ` (v${schedule.version})` : ''}`
  ws.getCell('A1').font = { bold: true, size: 14 }
  ws.mergeCells('A2:K2')
  ws.getCell('A2').value = `Exported ${new Date().toLocaleString()} · durations, roll-ups and bars are live formulas`
  ws.getCell('A2').font = { size: 9, color: { argb: 'FF6B7280' } }

  const HEAD = [
    ['WBS', 10], ['Task', 42], ['Type', 13], ['Start', 12], ['Finish', 12],
    ['Duration (d)', 12], ['Progress', 10], ['Status', 14],
    ['Remaining (d)', 13], ['Forecast finish', 14], ['Predecessors', 22],
  ]
  const HEADER_ROW = 4
  const head = ws.getRow(HEADER_ROW)
  HEAD.forEach(([label, width], i) => {
    const cell = head.getCell(i + 1)
    cell.value = label
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    cell.alignment = { vertical: 'middle', horizontal: i >= 3 ? 'center' : 'left', wrapText: true }
    ws.getColumn(i + 1).width = width
  })
  head.height = 24

  const predNames = new Map()
  const byId = new Map(tasks.map((t) => [String(t.id), t]))
  dependencies.forEach((d) => {
    const succ = String(d.successor)
    const pred = byId.get(String(d.predecessor))
    if (!pred) return
    const label = `${pred.wbs_code || ''} ${pred.task_name || ''}`.trim() +
      (d.dependency_type ? ` (${d.dependency_type}${Number(d.lag_days) ? `${Number(d.lag_days) > 0 ? '+' : ''}${d.lag_days}d` : ''})` : '')
    if (!predNames.has(succ)) predNames.set(succ, [])
    predNames.get(succ).push(label)
  })

  const firstDataRow = HEADER_ROW + 1
  const rowOf = new Map()
  rows.forEach(({ task }, i) => rowOf.set(String(task.id), firstDataRow + i))

  rows.forEach(({ task, depth }, i) => {
    const r = firstDataRow + i
    const row = ws.getRow(r)
    const isSummary = task.task_type === 'summary'
    const start = asDate(task.planned_start)
    const finish = asDate(task.planned_end) || start

    row.getCell(1).value = task.wbs_code || ''
    row.getCell(2).value = task.task_name || ''
    row.getCell(2).alignment = { indent: depth }
    row.getCell(3).value = (task.task_type || 'task').replace(/_/g, ' ')
    row.getCell(4).value = start
    row.getCell(5).value = finish

    // Duration from the dates, not a stored number: an edited finish date
    // must move the duration, or the sheet contradicts itself. NETWORKDAYS,
    // not E-D+1: every duration in the schedule is a count of WORKING days, so
    // calendar arithmetic here would print 8 beside the app's 6 for the same
    // task. It assumes a Mon-Fri week, which is what the default site calendar
    // is; a project on an unusual week can add its own holiday range.
    row.getCell(6).value = { formula: `IF(OR(D${r}="",E${r}=""),"",NETWORKDAYS(D${r},E${r}))` }
    row.getCell(7).value = (Number(task.progress_percentage) || 0) / 100
    row.getCell(8).value = (task.status || '').replace(/_/g, ' ')
    row.getCell(9).value = { formula: `IF(F${r}="","",ROUND(F${r}*(1-G${r}),0))` }
    // Finished work keeps its actual finish; work in flight is projected from
    // today by whatever is left of it -- in working days, to match column F.
    row.getCell(10).value = { formula: `IF(G${r}>=1,E${r},IF(I${r}="","",MAX(E${r},WORKDAY(TODAY(),I${r}))))` }
    row.getCell(11).value = (predNames.get(String(task.id)) || []).join(', ')

    row.getCell(4).numFmt = 'dd-mmm-yyyy'
    row.getCell(5).numFmt = 'dd-mmm-yyyy'
    row.getCell(10).numFmt = 'dd-mmm-yyyy'
    row.getCell(7).numFmt = '0%'
    row.getCell(6).alignment = { horizontal: 'center' }
    row.getCell(9).alignment = { horizontal: 'center' }

    if (depth > 0) row.outlineLevel = Math.min(depth, 7)
    if (isSummary) {
      for (let c = 1; c <= HEAD.length; c += 1) {
        row.getCell(c).font = { bold: true }
        row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUMMARY_FILL } }
      }
    }
  })

  const lastDataRow = firstDataRow + rows.length - 1

  // Roll-up. Weighted by duration, which is what "percent complete" means on a
  // programme — a two-day task at 100% is not worth a 120-day task at 100%.
  const totalRow = ws.getRow(lastDataRow + 1)
  totalRow.getCell(2).value = 'PROGRAMME'
  totalRow.getCell(4).value = { formula: `MIN(D${firstDataRow}:D${lastDataRow})` }
  totalRow.getCell(5).value = { formula: `MAX(E${firstDataRow}:E${lastDataRow})` }
  totalRow.getCell(6).value = { formula: `NETWORKDAYS(D${lastDataRow + 1},E${lastDataRow + 1})` }
  totalRow.getCell(7).value = {
    formula: `IF(SUM(F${firstDataRow}:F${lastDataRow})=0,0,SUMPRODUCT(F${firstDataRow}:F${lastDataRow},G${firstDataRow}:G${lastDataRow})/SUM(F${firstDataRow}:F${lastDataRow}))`,
  }
  totalRow.getCell(10).value = { formula: `MAX(J${firstDataRow}:J${lastDataRow})` }
  totalRow.getCell(4).numFmt = 'dd-mmm-yyyy'
  totalRow.getCell(5).numFmt = 'dd-mmm-yyyy'
  totalRow.getCell(10).numFmt = 'dd-mmm-yyyy'
  totalRow.getCell(7).numFmt = '0%'
  for (let c = 1; c <= HEAD.length; c += 1) {
    totalRow.getCell(c).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    totalRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
  }

  ws.autoFilter = { from: { row: HEADER_ROW, column: 1 }, to: { row: HEADER_ROW, column: HEAD.length } }

  ws.addConditionalFormatting({
    ref: `G${firstDataRow}:G${lastDataRow}`,
    rules: [{ type: 'dataBar', cfvo: [{ type: 'num', value: 0 }, { type: 'num', value: 1 }], color: { argb: BAR_FILL } }],
  })
  // Anything whose forecast finish runs past its planned finish is the thing a
  // reader opened the file to find.
  ws.addConditionalFormatting({
    ref: `A${firstDataRow}:K${lastDataRow}`,
    rules: [{
      type: 'expression',
      formulae: [`AND($J${firstDataRow}<>"",$J${firstDataRow}>$E${firstDataRow})`],
      style: { font: { color: { argb: LATE_FONT }, bold: true } },
    }],
  })

  // ─── Sheet 2: Gantt ───────────────────────────────────────────────────────
  const allDates = rows.flatMap(({ task }) => [asDate(task.planned_start), asDate(task.planned_end)]).filter(Boolean)
  const min = new Date(Math.min(...allDates))
  const max = new Date(Math.max(...allDates))
  const granularity = pickGranularity(min, max)
  const periods = buildPeriods(min, max, granularity)

  const gs = wb.addWorksheet('Gantt', { views: [{ state: 'frozen', xSplit: 3, ySplit: 4 }] })
  gs.mergeCells('A1:C1')
  gs.getCell('A1').value = `${projectCode || ''} Gantt — ${granularity} columns`
  gs.getCell('A1').font = { bold: true, size: 13 }
  gs.mergeCells('A2:C2')
  gs.getCell('A2').value = 'Bars are conditional formats over the Schedule sheet dates — edit a date there and the bar moves.'
  gs.getCell('A2').font = { size: 9, color: { argb: 'FF6B7280' } }

  const GH = [['WBS', 10], ['Task', 38], ['Progress', 9]]
  const ghead = gs.getRow(HEADER_ROW)
  GH.forEach(([label, width], i) => {
    const c = ghead.getCell(i + 1)
    c.value = label
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    gs.getColumn(i + 1).width = width
  })
  const TIMELINE_START = GH.length + 1
  periods.forEach((d, i) => {
    const col = TIMELINE_START + i
    const c = ghead.getCell(col)
    // A real date, not a label: every bar rule compares against this cell.
    c.value = d
    c.numFmt = granularity === 'month' ? 'mmm-yy' : 'dd-mmm'
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 8 }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    c.alignment = { textRotation: 90, horizontal: 'center' }
    gs.getColumn(col).width = granularity === 'day' ? 3.2 : 5
  })
  ghead.height = 58

  rows.forEach(({ task, depth }, i) => {
    const r = firstDataRow + i
    const src = rowOf.get(String(task.id))
    const row = gs.getRow(r)
    row.getCell(1).value = task.wbs_code || ''
    row.getCell(2).value = task.task_name || ''
    row.getCell(2).alignment = { indent: depth }
    // Live links back, so the two sheets can never disagree.
    row.getCell(3).value = { formula: `Schedule!G${src}` }
    row.getCell(3).numFmt = '0%'
    if (depth > 0) row.outlineLevel = Math.min(depth, 7)
    if (task.task_type === 'summary') {
      for (let c = 1; c <= 3; c += 1) {
        row.getCell(c).font = { bold: true }
        row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUMMARY_FILL } }
      }
    }
  })

  const firstCol = colLetter(TIMELINE_START)
  const lastCol = colLetter(TIMELINE_START + periods.length - 1)
  const gridRef = `${firstCol}${firstDataRow}:${lastCol}${lastDataRow}`
  const periodDays = granularity === 'day' ? 1 : granularity === 'week' ? 7 : 31

  gs.addConditionalFormatting({
    ref: gridRef,
    rules: [
      // Order matters: the completed portion must win over the plain bar, and
      // the today marker must win over both.
      {
        type: 'expression',
priority: 1,
        // Whichever column's period contains today, at any granularity.
        formulae: [`AND(${firstCol}$${HEADER_ROW}<=TODAY(),${firstCol}$${HEADER_ROW}+${periodDays - 1}>=TODAY())`],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: TODAY_FILL } } },
      },
      {
        type: 'expression',
priority: 2,
        formulae: [
          `AND(${firstCol}$${HEADER_ROW}>=Schedule!$D${firstDataRow},${firstCol}$${HEADER_ROW}<=Schedule!$E${firstDataRow},` +
          `${firstCol}$${HEADER_ROW}<=Schedule!$D${firstDataRow}+(Schedule!$E${firstDataRow}-Schedule!$D${firstDataRow})*Schedule!$G${firstDataRow})`,
        ],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: DONE_FILL } } },
      },
      {
        type: 'expression',
priority: 3,
        formulae: [
          `AND(${firstCol}$${HEADER_ROW}+${periodDays - 1}>=Schedule!$D${firstDataRow},${firstCol}$${HEADER_ROW}<=Schedule!$E${firstDataRow})`,
        ],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: BAR_FILL } } },
      },
    ],
  })

  // ─── Sheet 3: Dependencies ────────────────────────────────────────────────
  if (dependencies.length) {
    const ds = wb.addWorksheet('Dependencies', { views: [{ state: 'frozen', ySplit: 1 }] })
    ds.columns = [
      { header: 'Predecessor', key: 'p', width: 38 },
      { header: 'Type', key: 't', width: 8 },
      { header: 'Successor', key: 's', width: 38 },
      { header: 'Lag (d)', key: 'l', width: 9 },
      { header: 'Slack check (d)', key: 'k', width: 16 },
    ]
    ds.getRow(1).eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    })
    dependencies.forEach((d, i) => {
      const pred = byId.get(String(d.predecessor))
      const succ = byId.get(String(d.successor))
      if (!pred || !succ) return
      const pr = rowOf.get(String(d.predecessor))
      const sr = rowOf.get(String(d.successor))
      const r = i + 2
      ds.getRow(r).values = [
        `${pred.wbs_code || ''} ${pred.task_name || ''}`.trim(),
        d.dependency_type || 'FS',
        `${succ.wbs_code || ''} ${succ.task_name || ''}`.trim(),
        Number(d.lag_days) || 0,
      ]
      // Negative slack means the successor starts before its predecessor
      // finishes — a link the schedule is already violating.
      if (pr && sr) {
        ds.getCell(`E${r}`).value = { formula: `Schedule!D${sr}-Schedule!E${pr}-D${r}-1` }
        ds.getCell(`E${r}`).alignment = { horizontal: 'center' }
      }
    })
    const last = dependencies.length + 1
    if (last > 1) {
      ds.addConditionalFormatting({
        ref: `A2:E${last}`,
        rules: [{
          type: 'expression',
          formulae: ['$E2<0'],
          style: { font: { color: { argb: LATE_FONT }, bold: true } },
        }],
      })
    }
  }

  // ─── Sheet 4: Milestones ──────────────────────────────────────────────────
  if (milestones.length) {
    const ms = wb.addWorksheet('Milestones', { views: [{ state: 'frozen', ySplit: 1 }] })
    ms.columns = [
      { header: 'Milestone', key: 'n', width: 38 },
      { header: 'Type', key: 't', width: 16 },
      { header: 'Target', key: 'd', width: 14 },
      { header: 'Status', key: 's', width: 14 },
      { header: 'Days from today', key: 'x', width: 16 },
    ]
    ms.getRow(1).eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    })
    milestones.forEach((m, i) => {
      const r = i + 2
      ms.getRow(r).values = [
        m.name || '', (m.milestone_type || '').replace(/_/g, ' '),
        asDate(m.target_date), (m.status || '').replace(/_/g, ' '),
      ]
      ms.getCell(`C${r}`).numFmt = 'dd-mmm-yyyy'
      ms.getCell(`E${r}`).value = { formula: `IF(C${r}="","",C${r}-TODAY())` }
      ms.getCell(`E${r}`).alignment = { horizontal: 'center' }
    })
  }

  return wb
}

export const exportGanttWorkbook = async ({ fileName = 'schedule', ...args }) => {
  const wb = await buildGanttWorkbook(args)
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${fileName}.xlsx`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
