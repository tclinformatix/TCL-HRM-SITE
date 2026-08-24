import { useMemo } from 'react'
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
              className="badge badge-soft-primary border border-primary border-opacity-25 rounded-pill px-2.5 py-1 fw-semibold"
              style={{ fontSize: '11.5px', letterSpacing: '0.2px' }}
            >
              Unread
            </span>
          ) : (
            <span
              className="badge badge-soft-secondary border border-secondary border-opacity-25 rounded-pill px-2.5 py-1 fw-medium"
              style={{ fontSize: '11.5px' }}
            >
              Read
            </span>
          ),
      },
      {
        key: 'title',
        label: 'Notification',
        width: 540,
        render: (_, row) => {
          const notif = row.notification || {}
          const isUnread = !row.read

          return (
            <div className="py-1.5">
              <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                {notif.company_name && (
                  <span
                    className="badge badge-soft-secondary border border-secondary border-opacity-25 fw-medium px-2 py-0.5 rounded"
                    style={{ fontSize: '11px' }}
                  >
                    {notif.company_name}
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
                    className={`text-decoration-none ${isUnread ? 'fw-bold text-body-emphasis' : 'fw-medium text-body'} hover-primary`}
                    style={{ fontSize: '14px' }}
                  >
                    {notif.title}
                  </a>
                ) : (
                  <span
                    className={`${isUnread ? 'fw-bold text-body-emphasis' : 'fw-medium text-body'}`}
                    style={{ fontSize: '14px' }}
                  >
                    {notif.title}
                  </span>
                )}
              </div>
              {notif.description && (
                <div
                  className="text-body-secondary text-truncate mt-1"
                  style={{ fontSize: '12.5px', lineHeight: '1.5', maxWidth: '540px' }}
                  title={notif.description}
                >
                  {notif.description}
                </div>
              )}
            </div>
          )
        },
      },
      {
        key: 'created_at',
        label: 'Date & Time',
        width: 170,
        render: (_, row) => {
          const rawDate = getItemDate(row)
          const formatted = formatValidDateTime(rawDate)
          const formattedRead = formatValidDateTime(row.read_at)

          return (
            <div className="py-1">
              {formatted ? (
                <div>
                  <div className="text-body-emphasis fw-semibold" style={{ fontSize: '13px' }}>
                    {formatted.date}
                  </div>
                  {formatted.time && (
                    <div className="text-body-secondary mt-0.5" style={{ fontSize: '12px' }}>
                      {formatted.time}
                    </div>
                  )}
                </div>
              ) : row.time_ago ? (
                <div className="text-body-emphasis fw-medium" style={{ fontSize: '13px' }}>
                  {row.time_ago} ago
                </div>
              ) : (
                <span className="text-body-secondary">—</span>
              )}
              {formattedRead && (
                <div
                  className="badge badge-soft-success border border-success border-opacity-25 mt-1.5 d-inline-block px-1.5 py-0.5 rounded"
                  style={{ fontSize: '11px', fontWeight: 500 }}
                  title={`Read on: ${formattedRead.full}`}
                >
                  Read: {formattedRead.date}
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
