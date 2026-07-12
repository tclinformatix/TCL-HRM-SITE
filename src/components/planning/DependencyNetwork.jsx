'use client'

import { useMemo } from 'react'
import InfoAlert from '@/components/ui/InfoAlert'

/**
 * DependencyNetwork — lightweight SVG node-edge view of task dependencies (FS/SS/FF/SF).
 * Lays nodes out in dependency "levels" (longest-path depth) and draws edges between them.
 * Flags cycles by reporting any nodes it couldn't level.
 *
 * @param {Array} tasks        - [{ id, task_name, wbs_code, is_critical_path, task_type }]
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
    const colW = 280
    const rowH = 80
    const pos = {}
    Object.entries(byLevel).forEach(([lv, ids]) => {
      ids.forEach((id, i) => { pos[id] = {
 x: Number(lv) * colW + 30,
y: i * rowH + 30 
} })
    })
    const nodeList = tasks.map((t) => ({
 ...t,
id: String(t.id),
...(pos[String(t.id)] || {
 x: 30,
y: 30 
}) 
}))
    const edgeList = dependencies
      .map((d) => ({
 from: pos[String(d.predecessor)],
to: pos[String(d.successor)],
type: d.dependency_type,
lag: d.lag_days 
}))
      .filter((e) => e.from && e.to)
    return {
 nodes: nodeList,
edges: edgeList,
hasCycle: cyc 
}
  }, [tasks, dependencies])

  if (tasks.length === 0) return <InfoAlert variant="info" className="mb-0">No tasks to map.</InfoAlert>
  if (dependencies.length === 0) return <InfoAlert variant="info" className="mb-0">No dependencies defined yet.</InfoAlert>

  const width = Math.max(...nodes.map((n) => n.x), 0) + 240
  const height = Math.max(...nodes.map((n) => n.y), 0) + 100
  const NODE_W = 200
  const NODE_H = 48

  const truncate = (str, len = 22) => {
    if (!str) return ''
    return str.length > len ? str.slice(0, len) + '…' : str
  }

  const getNodeColors = (n) => {
    if (n.is_critical_path) {
      return {
        bg: '#fef2f2', // light red
        border: '#fca5a5',
        text: '#991b1b',
        wbs: '#ef4444',
      }
    }
    if (n.task_type === 'summary') {
      return {
        bg: '#fffbeb', // light amber
        border: '#fde68a',
        text: '#78350f',
        wbs: '#f59e0b',
      }
    }
    if (n.task_type === 'milestone' || n.is_milestone) {
      return {
        bg: '#f0fdf4', // light green
        border: '#bbf7d0',
        text: '#166534',
        wbs: '#22c55e',
      }
    }
    return {
      bg: '#f5f6fe', // light indigo/purple
      border: '#c7d2fe',
      text: '#1e1b4b',
      wbs: '#6366f1',
    }
  }

  return (
    <div>
      <style>{`
        .dependency-node {
          transition: transform 0.15s ease-in-out, filter 0.15s ease-in-out;
        }
        .dependency-node:hover {
          filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.08));
          transform: translateY(-2px);
        }
        .dependency-edge-path {
          transition: stroke 0.15s ease-in-out, stroke-width 0.15s ease-in-out;
        }
        .dependency-edge-group:hover .dependency-edge-path {
          stroke: var(--bs-primary, #604ae3) !important;
          stroke-width: 2px !important;
        }
      `}</style>
      {hasCycle && <InfoAlert variant="danger">A dependency cycle was detected — some tasks could not be ordered. Review the links.</InfoAlert>}
      <div style={{
 overflowX: 'auto',
border: '1px solid var(--bs-border-color)',
borderRadius: 6,
backgroundColor: '#f8fafc' 
}}>
        <svg width={width} height={height} style={{
 minWidth: '100%',
display: 'block' 
}}>
          <defs>
            <pattern id="dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="#e2e8f0" />
            </pattern>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L7,3 L0,6 Z" fill="#94a3b8" />
            </marker>
          </defs>

          {/* Canvas Dot Grid Background */}
          <rect width="100%" height="100%" fill="url(#dot-grid)" />

          {/* Connections (Edges) */}
          {edges.map((e, i) => {
            const x1 = e.from.x + NODE_W
            const y1 = e.from.y + NODE_H / 2
            const x2 = e.to.x
            const y2 = e.to.y + NODE_H / 2
            const mx = (x1 + x2) / 2
            const my = (y1 + y2) / 2

            const label = e.type + (e.lag ? ` +${e.lag}d` : '')
            const pillW = label.length * 6 + 12

            return (
              <g key={i} className="dependency-edge-group">
                {/* Curved Connector Line */}
                <path
                  d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  className="dependency-edge-path"
                  markerEnd="url(#arrow)"
                />
                {/* White Background Pill for Label */}
                <rect
                  x={mx - pillW / 2}
                  y={my - 8}
                  width={pillW}
                  height={16}
                  rx="4"
                  fill="#ffffff"
                  stroke="#cbd5e1"
                  strokeWidth="1"
                />
                {/* Type + Lag Text */}
                <text
                  x={mx}
                  y={my + 3}
                  fontSize="9"
                  fontWeight="600"
                  fill="#475569"
                  fontFamily="var(--bs-font-sans-serif)"
                  textAnchor="middle"
                >
                  {label}
                </text>
              </g>
            )
          })}

          {/* Cards (Nodes) */}
          {nodes.map((n) => {
            const colors = getNodeColors(n)
            return (
              <g key={n.id} className="dependency-node" style={{ cursor: 'pointer' }}>
                <defs>
                  <clipPath id={`clip-${n.id}`}>
                    <rect x={n.x} y={n.y} width={NODE_W} height={NODE_H} rx="6" />
                  </clipPath>
                </defs>
                {/* Main Card Shape */}
                <rect
                  x={n.x}
                  y={n.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx="6"
                  fill={colors.bg}
                  stroke={colors.border}
                  strokeWidth="1.5"
                />
                {/* Left Colored Accent Stripe (Rounded corners clipped perfectly) */}
                <rect
                  x={n.x}
                  y={n.y}
                  width="6"
                  height={NODE_H}
                  fill={colors.wbs}
                  clipPath={`url(#clip-${n.id})`}
                />
                {/* WBS Code */}
                <text
                  x={n.x + 14}
                  y={n.y + 16}
                  fontSize="9"
                  fontWeight="700"
                  fill={colors.wbs}
                  fontFamily="var(--bs-font-monospace)"
                >
                  {n.wbs_code || '—'}
                </text>
                {/* Task Name */}
                <text
                  x={n.x + 14}
                  y={n.y + 32}
                  fontSize="11"
                  fontWeight="600"
                  fill={colors.text}
                  fontFamily="var(--bs-font-sans-serif)"
                >
                  {truncate(n.task_name)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export default DependencyNetwork
