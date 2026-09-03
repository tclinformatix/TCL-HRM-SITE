'use client'

import { memo, useEffect, useState } from 'react'
import { Handle, Position } from '@xyflow/react'
import Image from 'next/image'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { initialsOf, NODE_HEIGHT, NODE_WIDTH } from './orgChartLayout'

/**
 * Photo, or initials.
 *
 * Two separate failures have to produce the same fallback: the API returning no
 * photo at all, and a photo URL that does not load. The second is not
 * hypothetical -- employee photos are served from the API host, which is not
 * always reachable from where the app is being viewed, and a broken-image icon
 * in every node is a worse chart than initials in every node. Mirrors the
 * `EmployeeAvatar` fallback in `useEmployeeTableConfig`.
 */
const NodeAvatar = ({ photo, name, employeeId }) => {
  const [failed, setFailed] = useState(false)

  useEffect(() => { setFailed(false) }, [photo])

  if (!photo || failed) {
    return <span className="orgchart-avatar__initials">{initialsOf(name || employeeId)}</span>
  }

  return (
    <Image
      src={photo}
      alt=""
      width={40}
      height={40}
      className="rounded-circle object-fit-cover"
      onError={() => setFailed(true)}
      unoptimized
    />
  )
}

/**
 * One employee card on the org chart.
 *
 * Photos are optional and frequently absent, so the avatar always has an
 * initials fallback -- the API returns `photo: null` rather than a broken URL,
 * which is what the previous chart got wrong in the other direction.
 */
const EmployeeNode = ({ data, isConnectable }) => {
  const {
    id,
    name,
    photo,
    designation,
    department,
    status,
    relation,
    isFocus,
    direct_reports: directReports = 0,
    total_reports: totalReports = 0,
    isCollapsed,
    hiddenReports = 0,
    onToggleCollapse,
    onFocus,
    onOpenProfile,
    orientation = 'vertical',
  } = data

  const vertical = orientation === 'vertical'
  const isInactive = status && status !== 'Active'

  const relationClass =
    isFocus ? 'orgchart-node--focus'
      : relation === 'manager' ? 'orgchart-node--manager'
        : 'orgchart-node--report'

  return (
    <div
      className={`orgchart-node ${relationClass} ${isInactive ? 'orgchart-node--inactive' : ''}`}
      style={{ width: NODE_WIDTH, minHeight: NODE_HEIGHT }}
      role="group"
      aria-label={`${name || id}${designation ? `, ${designation}` : ''}`}
    >
      <Handle
        type="target"
        position={vertical ? Position.Top : Position.Left}
        isConnectable={isConnectable}
        className="orgchart-handle"
      />

      <div className="d-flex align-items-center gap-2 p-2">
        <div className="orgchart-avatar flex-shrink-0">
          <NodeAvatar photo={photo} name={name} employeeId={id} />
        </div>

        <div className="flex-grow-1 min-w-0">
          <div className="orgchart-node__name text-truncate" title={name || id}>
            {name || id}
          </div>
          <div className="orgchart-node__meta text-truncate" title={designation || ''}>
            {designation || 'No designation'}
          </div>
          <div className="orgchart-node__meta orgchart-node__meta--muted text-truncate" title={department || ''}>
            {id}{department ? ` · ${department}` : ''}
          </div>
        </div>
      </div>

      <div className="orgchart-node__footer d-flex align-items-center justify-content-between gap-1 px-2 pb-1">
        <span className="orgchart-node__counts" title={`${directReports} direct, ${totalReports} total`}>
          <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />
          {directReports}
          {totalReports > directReports ? ` / ${totalReports}` : ''}
        </span>

        <span className="d-inline-flex gap-1">
          {/* The way out of the chart and into the person's record. Without an
              explicit control here there is no discoverable route from a node to
              the employee profile at all. */}
          {onOpenProfile && (
            <button
              type="button"
              className="orgchart-node__action"
              title={`Open ${name || id}'s profile`}
              aria-label={`Open profile for ${name || id}`}
              onClick={(event) => {
                event.stopPropagation()
                onOpenProfile(id)
              }}
            >
              <IconifyIcon icon="solar:user-broken" />
            </button>
          )}
          <button
            type="button"
            className="orgchart-node__action"
            title="Centre the chart on this employee"
            aria-label={`Focus on ${name || id}`}
            onClick={(event) => {
              event.stopPropagation()
              onFocus?.(id)
            }}
          >
            <IconifyIcon icon="solar:target-broken" />
          </button>

          {directReports > 0 && (
            <button
              type="button"
              className="orgchart-node__action"
              title={isCollapsed ? `Show ${hiddenReports} hidden report(s)` : 'Hide reports'}
              aria-label={isCollapsed ? `Expand ${name || id}` : `Collapse ${name || id}`}
              aria-expanded={!isCollapsed}
              onClick={(event) => {
                event.stopPropagation()
                onToggleCollapse?.(id)
              }}
            >
              <IconifyIcon icon={isCollapsed ? 'solar:add-square-broken' : 'solar:minus-square-broken'} />
              {isCollapsed && hiddenReports > 0 && (
                <span className="orgchart-node__badge">{hiddenReports}</span>
              )}
            </button>
          )}
        </span>
      </div>

      <Handle
        type="source"
        position={vertical ? Position.Bottom : Position.Right}
        isConnectable={isConnectable}
        className="orgchart-handle"
      />
    </div>
  )
}

export default memo(EmployeeNode)
