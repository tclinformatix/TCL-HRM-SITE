import { useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { getAbsoluteUrl } from '@/utils/url'

export const getItemDate = (row) => {
  if (!row) return null
  return (
    row.created_at ||
    row.created_on ||
    row.timestamp ||
    row.date ||
    row.notification?.created_at ||
    row.notification?.created_at_formatted ||
    row.notification?.created_on ||
    row.notification?.timestamp ||
    row.notification?.date ||
    null
  )
}

export const getNotificationConfig = (type = '', title = '', desc = '') => {
  const combined = `${title || ''} ${type || ''} ${desc || ''}`.toLowerCase()

  if (combined.includes('salary') || combined.includes('payroll') || combined.includes('bonus') || combined.includes('appraisal')) {
    return {
      icon: 'solar:wallet-money-bold-duotone',
      color: 'success',
      bg: 'rgba(16, 185, 129, 0.08)',
      textColor: '#059669',
      borderColor: 'rgba(16, 185, 129, 0.22)',
      label: combined.includes('salary') ? 'Salary' : 'Payroll',
    }
  }
  if (combined.includes('loan') || combined.includes('advance')) {
    return {
      icon: 'solar:card-2-bold-duotone',
      color: 'primary',
      bg: 'rgba(99, 102, 241, 0.08)',
      textColor: '#6366f1',
      borderColor: 'rgba(99, 102, 241, 0.22)',
      label: combined.includes('loan') ? 'Loan' : 'Advance',
    }
  }
  if (combined.includes('regularization') || combined.includes('attendance') || combined.includes('leave') || combined.includes('shift')) {
    return {
      icon: 'solar:calendar-mark-bold-duotone',
      color: 'warning',
      bg: 'rgba(245, 158, 11, 0.08)',
      textColor: '#d97706',
      borderColor: 'rgba(245, 158, 11, 0.22)',
      label: combined.includes('leave') ? 'Leave' : combined.includes('regularization') ? 'Regularize' : 'Attendance',
    }
  }
  if (combined.includes('approved') || combined.includes('success')) {
    return {
      icon: 'solar:check-circle-bold-duotone',
      color: 'success',
      bg: 'rgba(16, 185, 129, 0.08)',
      textColor: '#059669',
      borderColor: 'rgba(16, 185, 129, 0.22)',
      label: 'Approved',
    }
  }
  if (combined.includes('rejected') || combined.includes('denied') || combined.includes('failed') || combined.includes('cancel')) {
    return {
      icon: 'solar:close-circle-bold-duotone',
      color: 'danger',
      bg: 'rgba(239, 68, 68, 0.08)',
      textColor: '#dc2626',
      borderColor: 'rgba(239, 68, 68, 0.22)',
      label: 'Rejected',
    }
  }
  if (combined.includes('warning') || combined.includes('pending') || combined.includes('action required')) {
    return {
      icon: 'solar:danger-triangle-bold-duotone',
      color: 'warning',
      bg: 'rgba(245, 158, 11, 0.08)',
      textColor: '#d97706',
      borderColor: 'rgba(245, 158, 11, 0.22)',
      label: 'Action Req',
    }
  }
  if (combined.includes('announcement') || combined.includes('notice') || combined.includes('broadcast')) {
    return {
      icon: 'solar:megaphone-bold-duotone',
      color: 'primary',
      bg: 'rgba(139, 92, 246, 0.08)',
      textColor: '#7c3aed',
      borderColor: 'rgba(139, 92, 246, 0.22)',
      label: 'Notice',
    }
  }
  if (combined.includes('reminder')) {
    return {
      icon: 'solar:clock-circle-bold-duotone',
      color: 'secondary',
      bg: 'rgba(100, 116, 139, 0.08)',
      textColor: '#475569',
      borderColor: 'rgba(100, 116, 139, 0.22)',
      label: 'Reminder',
    }
  }

  return {
    icon: 'solar:bell-bing-bold-duotone',
    color: 'info',
    bg: 'rgba(59, 130, 246, 0.08)',
    textColor: '#2563eb',
    borderColor: 'rgba(59, 130, 246, 0.22)',
    label: 'Notice',
  }
}

export const parseDateToTimestamp = (dateStr) => {
  if (!dateStr) return null
  if (typeof dateStr !== 'string') {
    const d = new Date(dateStr)
    return isNaN(d.getTime()) ? null : d.getTime()
  }

  const dmyMatch = dateStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/)
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10)
    const month = parseInt(dmyMatch[2], 10) - 1
    const year = parseInt(dmyMatch[3], 10)
    const d = new Date(year, month, day)
    return isNaN(d.getTime()) ? null : d.getTime()
  }

  const d = new Date(dateStr)
  if (!isNaN(d.getTime())) {
    return d.getTime()
  }
  return null
}

export const formatValidDateTime = (dateStr) => {
  if (!dateStr) return null
  const ts = parseDateToTimestamp(dateStr)
  if (!ts) {
    if (typeof dateStr === 'string' && /\d{4}/.test(dateStr)) {
      return { date: dateStr, time: '', full: dateStr }
    }
    return null
  }
  const d = new Date(ts)
  const dateFormatted = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const hasTimeInfo = typeof dateStr === 'string' && (dateStr.includes('T') || dateStr.includes(':'))
  const hours = d.getHours()
  const minutes = d.getMinutes()
  const isMidnight = hours === 0 && minutes === 0

  const timeFormatted = hasTimeInfo && !isMidnight
    ? d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
    : ''

  return { date: dateFormatted, time: timeFormatted, full: `${dateFormatted}${timeFormatted ? ` ${timeFormatted}` : ''}` }
}

export const useNotificationTableConfig = ({
  onMarkAsRead,
  onRowActionClick,
} = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'status',
        label: 'Status',
        width: 95,
        align: 'center',
        render: (_, row) =>
          !row.read ? (
            <span
              className="badge rounded-pill fw-semibold"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'rgba(99, 102, 241, 0.12)',
                color: '#4f46e5',
                border: '1px solid rgba(99, 102, 241, 0.25)',
                padding: '4px 10px',
                fontSize: '11px',
              }}
            >
              <span
                className="rounded-circle"
                style={{
                  width: '6px',
                  height: '6px',
                  backgroundColor: '#4f46e5',
                  boxShadow: '0 0 0 2px rgba(99, 102, 241, 0.25)',
                  flexShrink: 0,
                }}
              />
              <span>Unread</span>
            </span>
          ) : (
            <span
              className="badge rounded-pill fw-medium"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'rgba(100, 116, 139, 0.07)',
                color: '#64748b',
                border: '1px solid rgba(100, 116, 139, 0.15)',
                padding: '4px 10px',
                fontSize: '11px',
              }}
            >
              <IconifyIcon icon="solar:check-circle-bold-duotone" className="text-success" style={{ fontSize: '14px', flexShrink: 0 }} />
              <span>Read</span>
            </span>
          ),
      },
      {
        key: 'type',
        label: 'Type',
        width: 125,
        render: (_, row) => {
          const config = getNotificationConfig(row.notification?.notification_type, row.notification?.title, row.notification?.description)
          return (
            <span
              className="badge rounded-pill text-uppercase fw-semibold"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: config.bg,
                color: config.textColor,
                border: `1px solid ${config.borderColor}`,
                padding: '4px 10px',
                fontSize: '10.5px',
                letterSpacing: '0.3px',
              }}
            >
              <IconifyIcon icon={config.icon} style={{ fontSize: '14px', flexShrink: 0 }} />
              <span>{config.label}</span>
            </span>
          )
        },
      },
      {
        key: 'title',
        label: 'Notification',
        width: 420,
        render: (_, row) => {
          const notif = row.notification || {}
          const config = getNotificationConfig(notif.notification_type, notif.title, notif.description)
          const isUnread = !row.read

          return (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '4px 0' }}>
              {/* Category Icon Capsule */}
              <div
                className="rounded-3"
                style={{
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: '2px',
                  backgroundColor: config.bg,
                  color: config.textColor,
                  border: `1px solid ${config.borderColor}`,
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                }}
              >
                <IconifyIcon icon={config.icon} style={{ fontSize: '18px' }} />
              </div>

              {/* Content Details */}
              <div className="flex-grow-1 min-w-0">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                  {notif.company_name && (
                    <span
                      className="badge rounded-pill fw-medium"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        backgroundColor: 'rgba(100, 116, 139, 0.08)',
                        color: '#475569',
                        border: '1px solid rgba(100, 116, 139, 0.16)',
                        padding: '3px 8px',
                        fontSize: '10.5px',
                      }}
                    >
                      <IconifyIcon icon="solar:buildings-2-broken" style={{ fontSize: '12px', color: '#64748b', flexShrink: 0 }} />
                      <span>{notif.company_name}</span>
                    </span>
                  )}
                  {notif.link ? (
                    <a
                      href={getAbsoluteUrl(notif.link)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation()
                        onRowActionClick?.(row)
                      }}
                      className={`text-decoration-none ${isUnread ? 'fw-bold text-dark' : 'fw-semibold text-secondary'} hover-primary`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '13.5px',
                        transition: 'color 0.15s ease',
                      }}
                    >
                      <span>{notif.title}</span>
                      <IconifyIcon icon="solar:arrow-right-up-broken" className="text-primary" style={{ fontSize: '13px', flexShrink: 0 }} />
                    </a>
                  ) : (
                    <span
                      className={`${isUnread ? 'fw-bold text-dark' : 'fw-semibold text-secondary'}`}
                      style={{ fontSize: '13.5px' }}
                    >
                      {notif.title}
                    </span>
                  )}
                </div>
                {notif.description && (
                  <div
                    className="text-muted text-truncate"
                    style={{ fontSize: '12px', maxWidth: '420px', lineHeight: '1.45' }}
                    title={notif.description}
                  >
                    {notif.description}
                  </div>
                )}
              </div>
            </div>
          )
        },
      },
      {
        key: 'created_by',
        label: 'Sender',
        width: 140,
        render: (_, row) =>
          row.notification?.created_by_name ? (
            <div
              className="rounded-pill border"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'rgba(100, 116, 139, 0.04)',
                borderColor: 'rgba(100, 116, 139, 0.12)',
                padding: '3px 8px',
              }}
            >
              <div
                className="rounded-circle d-flex align-items-center justify-content-center bg-primary text-white fw-bold"
                style={{ width: '20px', height: '20px', fontSize: '10px', flexShrink: 0 }}
              >
                {row.notification.created_by_name.charAt(0).toUpperCase()}
              </div>
              <span className="text-dark fs-12 fw-medium text-truncate" style={{ maxWidth: '95px' }} title={row.notification.created_by_name}>
                {row.notification.created_by_name}
              </span>
            </div>
          ) : (
            <span
              className="badge rounded-pill text-muted fw-medium border"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: 'rgba(100, 116, 139, 0.05)',
                borderColor: 'rgba(100, 116, 139, 0.12)',
                padding: '4px 10px',
                fontSize: '11px',
              }}
            >
              <IconifyIcon icon="solar:cpu-bolt-broken" className="text-muted" style={{ fontSize: '13px', flexShrink: 0 }} />
              <span>System</span>
            </span>
          ),
      },
      {
        key: 'created_at',
        label: 'Date & Time',
        width: 165,
        render: (_, row) => {
          const rawDate = getItemDate(row)
          const formatted = formatValidDateTime(rawDate)
          const formattedRead = formatValidDateTime(row.read_at)

          return (
            <div className="fs-12">
              {formatted ? (
                <div>
                  <div
                    className="text-dark fw-semibold"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <IconifyIcon icon="solar:calendar-date-broken" className="text-muted" style={{ fontSize: '14px', flexShrink: 0 }} />
                    <span>{formatted.date}</span>
                  </div>
                  {formatted.time && (
                    <div
                      className="text-muted fs-11"
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}
                    >
                      <IconifyIcon icon="solar:clock-circle-broken" className="text-muted" style={{ fontSize: '12px', flexShrink: 0 }} />
                      <span>{formatted.time}</span>
                    </div>
                  )}
                </div>
              ) : row.time_ago ? (
                <div
                  className="text-dark"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <IconifyIcon icon="solar:clock-circle-broken" className="text-muted" style={{ fontSize: '13px', flexShrink: 0 }} />
                  <span>{row.time_ago} ago</span>
                </div>
              ) : (
                <span className="text-muted">—</span>
              )}
              {formattedRead && (
                <div
                  className="text-success fs-10 rounded"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    backgroundColor: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.18)',
                    padding: '2px 6px',
                    marginTop: '4px',
                  }}
                  title={`Read on: ${formattedRead.full}`}
                >
                  <IconifyIcon icon="solar:check-read-bold-duotone" style={{ fontSize: '12px', flexShrink: 0 }} />
                  <span>Read: {formattedRead.date}</span>
                </div>
              )}
            </div>
          )
        },
      },
    ],
    [onRowActionClick],
  )

  const actions = useMemo(
    () => [
      {
        key: 'mark_as_read',
        label: 'Mark as Read',
        icon: 'solar:check-read-broken',
        variant: 'soft-success',
        title: 'Mark as Read',
        visible: (row) => !row.read,
        onClick: (row) => onMarkAsRead?.([row.id]),
      },
      {
        key: 'open_link',
        label: 'Open',
        icon: 'solar:link-broken',
        variant: 'soft-primary',
        title: 'Open Link',
        visible: (row) => Boolean(row.notification?.link),
        onClick: (row) => onRowActionClick?.(row),
      },
    ],
    [onMarkAsRead, onRowActionClick],
  )

  return { columns, actions }
}

export default useNotificationTableConfig
