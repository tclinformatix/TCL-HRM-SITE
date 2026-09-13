import dagre from '@dagrejs/dagre'

/**
 * Turns the API's flat `{nodes, edges}` payload into positioned React Flow
 * elements.
 *
 * The API deliberately returns a graph rather than a tree, because an employee
 * with two managers has to appear once with two incoming edges. dagre is what
 * makes that layout-able: it handles a node with multiple parents, which a
 * hand-rolled tree walk cannot.
 */

export const NODE_WIDTH = 240
export const NODE_HEIGHT = 104

export const DIRECTIONS = {
  vertical: 'TB',
  horizontal: 'LR',
}

/**
 * @param {Array} nodes  raw nodes from the API
 * @param {Array} edges  raw edges from the API
 * @param {Object} options
 * @param {'vertical'|'horizontal'} [options.orientation]
 * @param {Set<string>} [options.collapsed]  ids whose subtrees are hidden
 * @param {string} [options.focusId]
 */
export const buildLayout = (nodes = [], edges = [], options = {}) => {
  const { orientation = 'vertical', collapsed = new Set(), focusId = null } = options

  const { visibleNodes, visibleEdges, hiddenCounts } = applyCollapse(nodes, edges, collapsed)

  const rankdir = DIRECTIONS[orientation] || DIRECTIONS.vertical
  const graph = new dagre.graphlib.Graph()
  graph.setDefaultEdgeLabel(() => ({}))
  graph.setGraph({
    rankdir,
    // Generous separation: these nodes carry a photo, a name, a designation and
    // a department, so the default spacing overlaps them badly.
    nodesep: orientation === 'vertical' ? 40 : 28,
    ranksep: orientation === 'vertical' ? 80 : 120,
    marginx: 40,
    marginy: 40,
  })

  visibleNodes.forEach((node) => {
    graph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  })
  visibleEdges.forEach((edge) => {
    graph.setEdge(edge.source, edge.target)
  })

  dagre.layout(graph)

  const flowNodes = visibleNodes.map((node) => {
    const positioned = graph.node(node.id)
    return {
      id: node.id,
      type: 'employee',
      // dagre reports a centre point; React Flow positions from the top-left.
      position: {
        x: (positioned?.x ?? 0) - NODE_WIDTH / 2,
        y: (positioned?.y ?? 0) - NODE_HEIGHT / 2,
      },
      data: {
        ...node,
        isFocus: node.is_focus || node.id === focusId,
        isCollapsed: collapsed.has(node.id),
        hiddenReports: hiddenCounts[node.id] || 0,
      },
      sourcePosition: orientation === 'vertical' ? 'bottom' : 'right',
      targetPosition: orientation === 'vertical' ? 'top' : 'left',
    }
  })

  const flowEdges = visibleEdges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: 'smoothstep',
    // A secondary reporting line is a real relationship but not the line of
    // record, so it reads as a dashed edge. Solid vs dashed is the whole visual
    // difference between "reports to" and "also reports to".
    animated: false,
    style: {
      strokeWidth: edge.is_primary ? 2 : 1.5,
      strokeDasharray: edge.is_primary ? undefined : '6 4',
    },
    data: { hierarchyLevel: edge.hierarchy_level, isPrimary: edge.is_primary },
  }))

  return { nodes: flowNodes, edges: flowEdges }
}

/**
 * Hide the subtree under every collapsed node, and count what was hidden so the
 * node can say "+12" rather than silently swallowing them.
 */
const applyCollapse = (nodes, edges, collapsed) => {
  if (!collapsed.size) {
    return { visibleNodes: nodes, visibleEdges: edges, hiddenCounts: {} }
  }

  const childrenOf = new Map()
  edges.forEach((edge) => {
    if (!childrenOf.has(edge.source)) childrenOf.set(edge.source, [])
    childrenOf.get(edge.source).push(edge.target)
  })

  const hidden = new Set()
  const hiddenCounts = {}

  collapsed.forEach((rootId) => {
    const queue = [...(childrenOf.get(rootId) || [])]
    const seen = new Set()
    while (queue.length) {
      const current = queue.shift()
      if (seen.has(current)) continue
      seen.add(current)
      hidden.add(current)
      queue.push(...(childrenOf.get(current) || []))
    }
    hiddenCounts[rootId] = seen.size
  })

  // A node reachable from a visible manager stays on screen even if some other
  // collapsed branch also reached it -- otherwise collapsing one manager would
  // make a shared report vanish from under a manager that is still expanded.
  const reachable = new Set()
  const roots = nodes
    .map((node) => node.id)
    .filter((id) => !hidden.has(id) && !edges.some((edge) => edge.target === id))
  const queue = [...roots]
  while (queue.length) {
    const current = queue.shift()
    if (reachable.has(current)) continue
    reachable.add(current)
    if (collapsed.has(current)) continue
    queue.push(...(childrenOf.get(current) || []))
  }

  const visibleIds = new Set(
    nodes.map((node) => node.id).filter((id) => !hidden.has(id) || reachable.has(id))
  )

  return {
    visibleNodes: nodes.filter((node) => visibleIds.has(node.id)),
    visibleEdges: edges.filter(
      (edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)
    ),
    hiddenCounts,
  }
}

/** Initials for an employee with no photo. */
export const initialsOf = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
