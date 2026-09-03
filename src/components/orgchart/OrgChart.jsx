'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './orgChart.scss'

import { Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeNode from './EmployeeNode'
import { buildLayout } from './orgChartLayout'

const NODE_TYPES = { employee: EmployeeNode }

/**
 * Renders the reporting graph returned by
 * `/api/employee/employee-hierarchy/graph/`.
 *
 * Consumes the API payload as-is -- a flat `{nodes, edges}` -- because an
 * employee with several managers has one node and several incoming edges, which
 * no tree structure can express. Used by the hierarchy page, the employee
 * detail Reporting tab and the row-action modal; all three differ only in which
 * graph they hand it.
 */
const OrgChartCanvas = ({
  nodes: rawNodes = [],
  edges: rawEdges = [],
  loading = false,
  focusId = null,
  onFocus,
  onOpenProfile,
  onNodeClick,
  emptyText = 'No reporting lines to display.',
  height = 560,
  showMiniMap = true,
  showLegend = true,
}) => {
  const [orientation, setOrientation] = useState('vertical')
  const [collapsed, setCollapsed] = useState(() => new Set())
  const { fitView } = useReactFlow()

  // A new graph invalidates which nodes were collapsed -- the ids may not even
  // be present any more.
  useEffect(() => {
    setCollapsed(new Set())
  }, [focusId, rawNodes])

  const toggleCollapse = useCallback((id) => {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const { nodes, edges } = useMemo(
    () => buildLayout(rawNodes, rawEdges, { orientation, collapsed, focusId }),
    [rawNodes, rawEdges, orientation, collapsed, focusId]
  )

  // The node component needs the callbacks, and they are not part of the API
  // payload, so they are merged in here rather than baked into the layout.
  const decoratedNodes = useMemo(
    () => nodes.map((node) => ({
      ...node,
      data: { ...node.data, onToggleCollapse: toggleCollapse, onFocus, onOpenProfile, orientation },
    })),
    [nodes, toggleCollapse, onFocus, onOpenProfile, orientation]
  )

  useEffect(() => {
    if (!decoratedNodes.length) return
    const timer = setTimeout(() => fitView({ padding: 0.2, duration: 300 }), 60)
    return () => clearTimeout(timer)
  }, [decoratedNodes, fitView])

  if (loading) {
    return (
      <div
        className="orgchart-canvas d-flex flex-column align-items-center justify-content-center gap-2"
        style={{ height }}
      >
        <Spinner animation="border" variant="primary" />
        <p className="text-secondary mb-0">Building the org chart...</p>
      </div>
    )
  }

  if (!rawNodes.length) {
    return (
      <div
        className="orgchart-canvas d-flex flex-column align-items-center justify-content-center text-center gap-2"
        style={{ height }}
      >
        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-1 text-secondary" />
        <p className="text-secondary mb-0">{emptyText}</p>
      </div>
    )
  }

  return (
    <div className="position-relative" style={{ height }}>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
        {showLegend ? (
          <div className="orgchart-legend d-flex align-items-center gap-3 flex-wrap">
            <span><i className="orgchart-legend__swatch" />Primary line manager</span>
            <span><i className="orgchart-legend__swatch orgchart-legend__swatch--secondary" />Secondary reporting line</span>
          </div>
        ) : <span />}

        <div className="d-flex align-items-center gap-1">
          <AppButton
            variant="outline-secondary"
            size="sm"
            icon={orientation === 'vertical' ? 'solar:sort-horizontal-broken' : 'solar:sort-vertical-broken'}
            onClick={() => setOrientation((o) => (o === 'vertical' ? 'horizontal' : 'vertical'))}
            title={`Switch to a ${orientation === 'vertical' ? 'horizontal' : 'vertical'} layout`}
          >
            {orientation === 'vertical' ? 'Horizontal' : 'Vertical'}
          </AppButton>
          <AppButton
            variant="outline-secondary"
            size="sm"
            icon="solar:maximize-square-broken"
            onClick={() => fitView({ padding: 0.2, duration: 300 })}
            title="Fit the whole chart on screen"
          >
            Fit
          </AppButton>
          {collapsed.size > 0 && (
            <AppButton
              variant="outline-secondary"
              size="sm"
              icon="solar:add-square-broken"
              onClick={() => setCollapsed(new Set())}
              title="Expand every collapsed branch"
            >
              Expand all
            </AppButton>
          )}
        </div>
      </div>

      <ReactFlow
        className="orgchart-canvas"
        nodes={decoratedNodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onNodeClick={(event, node) => onNodeClick?.(node.data)}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        elementsSelectable
        minZoom={0.15}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        fitView
      >
        <Background gap={16} size={1} />
        <Controls showInteractive={false} />
        {showMiniMap && (
          <MiniMap
            pannable
            zoomable
            nodeStrokeWidth={2}
            ariaLabel="Org chart overview"
          />
        )}
      </ReactFlow>
    </div>
  )
}

/**
 * React Flow's hooks require a provider above them, and the provider must not be
 * remounted by the component that uses `useReactFlow`, so it is wrapped here
 * rather than left to each caller to remember.
 */
const OrgChart = (props) => (
  <ReactFlowProvider>
    <OrgChartCanvas {...props} />
  </ReactFlowProvider>
)

export default OrgChart
