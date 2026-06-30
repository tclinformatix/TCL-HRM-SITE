'use client'

import { useMemo } from 'react'
import InfoAlert from '@/components/ui/InfoAlert'

/**
 * DependencyNetwork — lightweight SVG node-edge view of task dependencies (FS/SS/FF/SF).
 * Lays nodes out in dependency "levels" (longest-path depth) and draws edges between them.
 * Flags cycles by reporting any nodes it couldn't level (frontend doc `00 §7`).
 *
 * @param {Array} tasks        - [{ id, task_name, wbs_code, is_critical_path }]
 * @param {Array} dependencies - [{ predecessor, successor, dependency_type, lag_days }]
 */
const DependencyNetwork = ({ tasks = [], dependencies = [] }) => {
  const { nodes, edges, hasCycle } = useMemo(() => {
    const taskById = {}
    tasks.forEach((t) => (taskById[String(t.id)] = t))
    const succ = {}
    const indeg = {}
    tasks.forEach((t) => { indeg[String(t.id)] = 0; succ[String(t.id)] = [] })
    dependencies.forEach((d) => {
      const p = String(d.predecessor)
      const s = String(d.successor)
      if (succ[p] && indeg[s] !== undefined) { succ[p].push(s); indeg[s] += 1 }
    })
    // Kahn longest-path leveling
    const level = {}
    const queue = Object.keys(indeg).filter((k) => indeg[k] === 0)
    queue.forEach((k) => (level[k] = 0))
    const indegCopy = { ...indeg }
    let processed = 0
    const q = [...queue]
    while (q.length) {
      const n = q.shift()
      processed += 1
      succ[n].forEach((m) => {
        level[m] = Math.max(level[m] ?? 0, (level[n] ?? 0) + 1)
        indegCopy[m] -= 1
        if (indegCopy[m] === 0) q.push(m)
      })
    }
    const cyc = processed < tasks.length

    // group by level
    const byLevel = {}
    tasks.forEach((t) => {
      const id = String(t.id)
      const lv = level[id] ?? 0
      ;(byLevel[lv] = byLevel[lv] || []).push(id)
    })
    const colW = 200
    const rowH = 64
    const pos = {}
    Object.entries(byLevel).forEach(([lv, ids]) => {
      ids.forEach((id, i) => { pos[id] = { x: Number(lv) * colW + 20, y: i * rowH + 20 } })
    })
    const nodeList = tasks.map((t) => ({ ...t, id: String(t.id), ...(pos[String(t.id)] || { x: 20, y: 20 }) }))
    const edgeList = dependencies
      .map((d) => ({ from: pos[String(d.predecessor)], to: pos[String(d.successor)], type: d.dependency_type, lag: d.lag_days }))
      .filter((e) => e.from && e.to)
    return { nodes: nodeList, edges: edgeList, hasCycle: cyc }
  }, [tasks, dependencies])

  if (tasks.length === 0) return <InfoAlert variant="info" className="mb-0">No tasks to map.</InfoAlert>
  if (dependencies.length === 0) return <InfoAlert variant="info" className="mb-0">No dependencies defined yet.</InfoAlert>

  const width = Math.max(...nodes.map((n) => n.x), 0) + 200
  const height = Math.max(...nodes.map((n) => n.y), 0) + 80
  const NODE_W = 160
  const NODE_H = 34

  return (
    <div>
      {hasCycle && <InfoAlert variant="danger">A dependency cycle was detected — some tasks could not be ordered. Review the links.</InfoAlert>}
      <div style={{ overflowX: 'auto', border: '1px solid var(--bs-border-color)', borderRadius: 6 }}>
        <svg width={width} height={height} style={{ minWidth: '100%' }}>
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L7,3 L0,6 Z" fill="#8a929d" />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const x1 = e.from.x + NODE_W
            const y1 = e.from.y + NODE_H / 2
            const x2 = e.to.x
            const y2 = e.to.y + NODE_H / 2
            const mx = (x1 + x2) / 2
            return (
              <g key={i}>
                <path d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} fill="none" stroke="#8a929d" strokeWidth="1.5" markerEnd="url(#arrow)" />
                <text x={mx} y={(y1 + y2) / 2 - 4} fontSize="9" fill="#8a929d" textAnchor="middle">{e.type}{e.lag ? ` +${e.lag}d` : ''}</text>
              </g>
            )
          })}
          {nodes.map((n) => (
            <g key={n.id}>
              <rect x={n.x} y={n.y} width={NODE_W} height={NODE_H} rx="6"
                fill={n.is_critical_path ? '#fdecea' : '#ffffff'}
                stroke={n.is_critical_path ? '#e96767' : '#604ae3'} strokeWidth="1.5" />
              <text x={n.x + 8} y={n.y + 21} fontSize="11" fill="#212529">
                {(n.wbs_code ? n.wbs_code + ' ' : '') + (n.task_name || '')}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}

export default DependencyNetwork
