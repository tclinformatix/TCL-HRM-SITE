'use client'

import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * The house capsule idiom: `d-flex flex-wrap gap-2` of soft badges
 * (see the Item "Type Flags" block in inventory-management/item/[id]).
 * Pass `onRemove` to make each capsule dismissible.
 */
export const CapsuleList = ({
  items = [],
  variant = 'primary',
  icon,
  onRemove,
  emptyText = '—',
  className = '',
}) => {
  if (!items.length) return <span className="text-muted">{emptyText}</span>

  return (
    <div className={`d-flex flex-wrap gap-2 ${className}`}>
      {items.map((c) => {
        const v = c.variant || variant
        return (
          <Badge
            key={c.key}
            bg={`soft-${v}`}
            className={`text-${v} d-inline-flex align-items-center gap-1 fw-semibold`}
            style={{ fontSize: '11px', letterSpacing: '0.2px' }}
            title={c.title || c.label}
          >
            {(c.icon || icon) && <IconifyIcon icon={c.icon || icon} className="fs-12" />}
            <span>{c.label}</span>
            {onRemove && (
              <IconifyIcon
                icon="solar:close-circle-broken"
                className="fs-14 cursor-pointer"
                role="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onRemove(c)
                }}
              />
            )}
          </Badge>
        )
      })}
    </div>
  )
}

/** Map a capability record (from the API) to a capsule descriptor. */
export const capabilityToCapsule = (c) => {
  const VARIANTS = {
    ITEM: 'primary',
    SERVICE: 'info',
    ITEM_CATEGORY: 'success',
    ITEM_SUBCATEGORY: 'success',
    CUSTOM: 'secondary',
  }
  const ICONS = {
    ITEM: 'solar:box-broken',
    SERVICE: 'solar:settings-broken',
    ITEM_CATEGORY: 'solar:folder-broken',
    ITEM_SUBCATEGORY: 'solar:folder-broken',
    CUSTOM: 'solar:tag-broken',
  }
  const label =
    c.target_label ||
    c.item_name ||
    c.item_category_name ||
    c.item_sub_category_name ||
    c.custom_label ||
    '—'
  return {
    key: c.id,
    label,
    variant: VARIANTS[c.capability_type] || 'secondary',
    icon: ICONS[c.capability_type],
    title: `${c.capability_type}: ${label}`,
    raw: c,
  }
}

export default CapsuleList
