'use client'

import React, { useEffect, useState, useMemo } from 'react'
import { Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLayoutContext } from '@/context/useLayoutContext'
import { attendanceRecordApi } from '../utils/attendanceRecordApi'

/**
 * Last-resort parser for the punch block when it only exists as prose.
 *
 * The detail endpoint now returns the punches as data, so this runs only when that
 * call failed or the record predates it. It accepts BOTH note formats: the original
 * `Total punches: 4 ... ALL punches: ['09:00:00 AM', ...]` and the current
 * `4 punch(es) (3 in, 1 out) ... All punches: 09 Mar 09:00:00 AM, ...`. Matching only
 * the first is what left this modal reporting "Total Punches: 0" with an empty log.
 */
export const parseBioTimeNotes = (rawNotes) => {
  if (!rawNotes || typeof rawNotes !== 'string') {
    return {
      isBioTime: false,
      totalPunches: 0,
      firstCheckIn: null,
      lastCheckOut: null,
      shiftStart: null,
      shiftEnd: null,
      punches: [],
    }
  }

  const isBioTime = /BioTime|Total punches:|Shift Starts|All punches:|punch\(es\)/i.test(rawNotes)

  // 1. Total punches — "Total punches: 4" (legacy) or "4 punch(es)" (current)
  const totalMatch =
    rawNotes.match(/Total punches:\s*(\d+)/i) || rawNotes.match(/(\d+)\s*punch\(es\)/i)
  const totalPunches = totalMatch ? parseInt(totalMatch[1], 10) : 0

  // 2. IN & OUT
  const inMatch = rawNotes.match(/\bIN:\s*([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\s*(?:AM|PM|am|pm)?)/)
  const outMatch = rawNotes.match(/\bOUT:\s*([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\s*(?:AM|PM|am|pm)?)/)
  let firstCheckIn = inMatch ? inMatch[1].trim() : null
  let lastCheckOut = outMatch ? outMatch[1].trim() : null

  // 3. Shift window — "Shift Starts - X, Shift Ends - Y" (legacy) or
  //    "Shift|Night shift|24-hour shift <start> to <end>" (current)
  const cleanShiftTime = (str) => {
    if (!str) return null
    return str.replace(/\s*\+\d{2}(?::\d{2})?/, '').trim()
  }

  let shiftStart = null
  let shiftEnd = null
  const legacyStart = rawNotes.match(/Shift Starts\s*-\s*([^,\n]+)/i)
  const legacyEnd = rawNotes.match(/Shift Ends\s*-\s*([^,\n.]+)/i)
  if (legacyStart || legacyEnd) {
    shiftStart = legacyStart ? cleanShiftTime(legacyStart[1]) : null
    shiftEnd = legacyEnd ? cleanShiftTime(legacyEnd[1]) : null
  } else {
    const spanMatch = rawNotes.match(
      /(?:24-hour shift|Night shift|Shift)\s+(\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}\s*[AP]M)\s+to\s+(\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}\s*[AP]M)/i,
    )
    if (spanMatch) {
      shiftStart = cleanShiftTime(spanMatch[1])
      shiftEnd = cleanShiftTime(spanMatch[2])
    }
  }

  // 4. All punches — bracketed list (legacy) or a comma-separated line (current)
  let punches = []
  const bracketMatch = rawNotes.match(/All punches:\s*(\[[^\]]*\])/i)
  if (bracketMatch) {
    try {
      punches = JSON.parse(bracketMatch[1].replace(/'/g, '"'))
    } catch {
      const extracted = bracketMatch[1].match(/['"]([^'"]+)['"]/g)
      if (extracted) {
        punches = extracted.map((p) => p.replace(/['"]/g, '').trim())
      }
    }
  } else {
    const lineMatch = rawNotes.match(/All punches:\s*([^\n]+)/i)
    if (lineMatch) {
      punches = lineMatch[1]
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
    }
  }

  return {
    isBioTime,
    totalPunches: totalPunches || punches.length,
    firstCheckIn,
    lastCheckOut,
    shiftStart,
    shiftEnd,
    punches,
  }
}

/**
 * Resolves explicit punch direction ('IN' | 'OUT' | null) from a recorded BioTime punch_state.
 * Never infers direction from array order so duplicate check-ins or single check-outs are not mislabeled.
 */
export const resolvePunchDirection = (state) => {
  if (!state || typeof state !== 'string') return null
  const normalized = state.trim()
  if (!normalized) return null
  if (/^(?:check|clock|overtime)?[\s_-]*in$/i.test(normalized)) return 'IN'
  if (/^(?:check|clock|overtime)?[\s_-]*out$/i.test(normalized)) return 'OUT'
  return null
}

/**
 * The punch view, preferring the structured payload over the note text.
 *
 * `detailData.punches` is the authoritative list — it is read from stored punches
 * using the shift that owns them, so an overnight shift's early-morning exit belongs
 * to the shift that started the previous evening rather than to the next day.
 */
export const buildPunchView = (detailData, rawNotes) => {
  if (detailData && Array.isArray(detailData.punches)) {
    const punches = detailData.punches.map((punch, idx) => ({
      key: punch.sequence ?? idx + 1,
      time: punch.time,
      detail: [punch.date_time, punch.punch_state, punch.location, punch.terminal]
        .filter(Boolean)
        .join(' • '),
      location: punch.location,
      terminal: punch.terminal,
      state: punch.punch_state,
    }))

    return {
      structured: true,
      hasPunchData:
        punches.length > 0 || !!detailData.check_in_time || !!detailData.check_out_time,
      totalPunches: detailData.total_punches ?? punches.length,
      firstCheckIn: detailData.first_check_in || detailData.check_in_time || null,
      lastCheckOut: detailData.last_check_out || detailData.check_out_time || null,
      shiftStart: detailData.shift?.start_time || null,
      shiftEnd: detailData.shift?.end_time || null,
      shiftAssumed: detailData.shift?.source === 'default',
      // The punch times this day accepts, from the attendance settings' punch window.
      punchWindow: detailData.shift?.punch_window_start && detailData.shift?.punch_window_end
        ? `${detailData.shift.punch_window_start} – ${detailData.shift.punch_window_end}`
        : null,
      shiftKind: detailData.shift?.is_24_hour_shift
        ? '24-hour shift'
        : detailData.shift?.is_night_shift
          ? 'Night shift'
          : null,
      punches,
    }
  }

  const parsed = parseBioTimeNotes(rawNotes)
  return {
    structured: false,
    hasPunchData: parsed.isBioTime,
    totalPunches: parsed.totalPunches,
    firstCheckIn: parsed.firstCheckIn,
    lastCheckOut: parsed.lastCheckOut,
    shiftStart: parsed.shiftStart,
    shiftEnd: parsed.shiftEnd,
    shiftAssumed: false,
    shiftKind: null,
    punches: parsed.punches.map((time, idx) => ({
      key: idx + 1,
      time,
      detail: '',
      location: '',
      terminal: '',
      state: '',
    })),
  }
}

const NotesModal = ({
  show,
  onHide,
  selectedNotesObj = { notes: '', remarks: '', recordId: null, display_notes: '', manually_attendance_notes: '' },
}) => {
  const [detailData, setDetailData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const { theme } = useLayoutContext()
  const isDark = theme === 'dark'

  const recordId = selectedNotesObj?.recordId || selectedNotesObj?.id

  // Fetch record detail if recordId provided and modal is shown
  useEffect(() => {
    let isMounted = true

    if (show && recordId) {
      setDetailData(null)
      setDetailError('')
      setLoading(true)
      attendanceRecordApi
        .getDetail(recordId)
        .then((res) => {
          if (isMounted && res) {
            setDetailData(res)
          }
        })
        .catch((err) => {
          if (isMounted) {
            setDetailError(err?.message || 'Unable to load latest device punch logs; showing summary notes.')
          }
        })
        .finally(() => {
          if (isMounted) setLoading(false)
        })
    } else {
      setDetailData(null)
      setDetailError('')
      setLoading(false)
    }

    return () => {
      isMounted = false
    }
  }, [show, recordId])

  // Resolve notes text & remarks from direct prop or detail response
  const rawNotes = useMemo(() => {
    return (
      detailData?.diplay_notes ||
      detailData?.display_notes ||
      detailData?.notes ||
      selectedNotesObj?.display_notes ||
      selectedNotesObj?.diplay_notes ||
      selectedNotesObj?.notes ||
      ''
    )
  }, [detailData, selectedNotesObj])

  const manualRemarks = useMemo(() => {
    return (
      detailData?.manually_attendance_notes ||
      selectedNotesObj?.manually_attendance_notes ||
      selectedNotesObj?.remarks ||
      ''
    )
  }, [detailData, selectedNotesObj])

  const punchView = useMemo(() => buildPunchView(detailData, rawNotes), [detailData, rawNotes])

  // Dynamic colors for theme
  const cardBg = isDark ? '#1e293b' : '#ffffff'
  const cardBorder = isDark ? '#334155' : '#e5dbff'
  const innerBg = isDark ? '#0f172a' : '#ffffff'
  const innerBorder = isDark ? '#334155' : '#edf2f7'
  const mutedBg = isDark ? '#0f172a' : '#fafbfc'
  const mutedBorder = isDark ? '#334155' : '#edf2f7'
  const titleColor = isDark ? '#f8fafc' : '#1e293b'
  const bodyTextColor = isDark ? '#e2e8f0' : '#334155'
  const subTextColor = isDark ? '#94a3b8' : '#64748b'

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={
        <div className="d-flex align-items-center gap-2">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '32px', height: '32px', backgroundColor: isDark ? 'rgba(168, 85, 247, 0.2)' : 'rgba(114, 9, 183, 0.12)' }}
          >
            <IconifyIcon icon="solar:clock-circle-bold" className="fs-18 text-primary" />
          </div>
          <span className="fw-semibold text-primary fs-16">Attendance Punches & Remarks</span>
        </div>
      }
      showSubmit={false}
      cancelLabel="Close"
    >
      <div className="p-1">
        {loading ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <div className="spinner-border text-primary spinner-border-sm me-2" role="status" />
            <span className="text-muted fs-13">Loading attendance details...</span>
          </div>
        ) : (
          <>
            {detailError && (
              <Alert variant="warning" className="py-2 px-3 fs-12 mb-3">
                {detailError}
              </Alert>
            )}
            {/* Attendance Summary Card */}
            {punchView.hasPunchData && (
              <div
                className="rounded-3 p-3 mb-3"
                style={{
                  border: `1px solid ${cardBorder}`,
                  backgroundColor: cardBg,
                }}
              >
                {/* Header */}
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:widget-2-bold" className="text-primary fs-18" />
                    <h6
                      className="mb-0 fw-semibold fs-13"
                      style={{ color: titleColor }}
                    >
                      Attendance Summary
                    </h6>
                  </div>
                  <span
                    className="badge rounded-pill fw-semibold px-2.5 py-1"
                    style={{
                      backgroundColor: isDark ? 'rgba(168, 85, 247, 0.25)' : '#ebe7ff',
                      color: isDark ? '#d8b4fe' : '#6f42c1',
                      fontSize: '11px',
                    }}
                  >
                    Total Punches: {punchView.totalPunches}
                  </span>
                </div>

                {/* IN & OUT Cards */}
                <div className="row g-2 mb-2">
                  <div className="col-12 col-md-6">
                    <div
                      className="rounded-3 p-2 px-3 d-flex align-items-center gap-3"
                      style={{
                        border: `1px solid ${innerBorder}`,
                        backgroundColor: innerBg,
                      }}
                    >
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: '38px',
                          height: '38px',
                          backgroundColor: isDark ? 'rgba(34, 197, 94, 0.2)' : '#e6f7ef',
                          color: '#22c55e',
                        }}
                      >
                        <IconifyIcon icon="solar:login-2-linear" className="fs-20" />
                      </div>
                      <div>
                        <div
                          className="text-uppercase fw-semibold"
                          style={{ fontSize: '10px', letterSpacing: '0.5px', color: subTextColor }}
                        >
                          FIRST CHECK-IN (IN)
                        </div>
                        <div className="fw-bold text-success fs-14">
                          {punchView.firstCheckIn || '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div
                      className="rounded-3 p-2 px-3 d-flex align-items-center gap-3"
                      style={{
                        border: `1px solid ${innerBorder}`,
                        backgroundColor: innerBg,
                      }}
                    >
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: '38px',
                          height: '38px',
                          backgroundColor: isDark ? 'rgba(239, 68, 68, 0.2)' : '#fdf2f2',
                          color: '#ef4444',
                        }}
                      >
                        <IconifyIcon icon="solar:logout-2-linear" className="fs-20" />
                      </div>
                      <div>
                        <div
                          className="text-uppercase fw-semibold"
                          style={{ fontSize: '10px', letterSpacing: '0.5px', color: subTextColor }}
                        >
                          LAST CHECK-OUT (OUT)
                        </div>
                        <div className="fw-bold text-danger fs-14">
                          {punchView.lastCheckOut || '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Shift Schedule Bar */}
                {(punchView.shiftStart || punchView.shiftEnd) && (
                  <div
                    className="rounded-3 p-2 px-3 d-flex align-items-center justify-content-between mt-2 flex-wrap gap-2"
                    style={{
                      border: `1px solid ${innerBorder}`,
                      backgroundColor: isDark ? '#0f172a' : '#fcfdfe',
                    }}
                  >
                    <div className="d-flex align-items-center gap-2" style={{ color: '#38bdf8' }}>
                      <IconifyIcon icon="solar:clock-circle-linear" className="fs-16" />
                      <span className="fw-semibold fs-12" style={{ color: bodyTextColor }}>Shift Schedule</span>
                      {punchView.shiftKind && (
                        <span className="badge badge-soft-info fw-semibold" style={{ fontSize: '10px' }}>
                          {punchView.shiftKind}
                        </span>
                      )}
                      {punchView.shiftAssumed && (
                        <span
                          className="badge badge-soft-warning fw-semibold"
                          style={{ fontSize: '10px' }}
                          title="No work schedule found for this employee — a default shift was assumed"
                        >
                          Assumed
                        </span>
                      )}
                    </div>
                    <div className="fs-12" style={{ color: subTextColor }}>
                      {punchView.shiftStart && (
                        <>
                          <span className="fw-medium" style={{ color: subTextColor }}>Start: </span>
                          <span className="fw-semibold" style={{ color: bodyTextColor }}>{punchView.shiftStart}</span>
                        </>
                      )}
                      {punchView.shiftStart && punchView.shiftEnd && (
                        <span className="mx-2" style={{ color: subTextColor }}>•</span>
                      )}
                      {punchView.shiftEnd && (
                        <>
                          <span className="fw-medium" style={{ color: subTextColor }}>End: </span>
                          <span className="fw-semibold" style={{ color: bodyTextColor }}>{punchView.shiftEnd}</span>
                        </>
                      )}
                    </div>
                    {punchView.punchWindow && (
                      <div
                        className="fs-12 w-100"
                        style={{ color: subTextColor }}
                        title="Punches outside this window are not counted for this day (Attendance Settings → Punch Window)"
                      >
                        <span className="fw-medium">Punches counted: </span>
                        <span className="fw-semibold" style={{ color: bodyTextColor }}>{punchView.punchWindow}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* All Recorded Punch Logs Card */}
            {punchView.hasPunchData && (
              <div
                className="rounded-3 p-3 mb-3"
                style={{
                  border: `1px solid ${cardBorder}`,
                  backgroundColor: cardBg,
                }}
              >
                {/* Header */}
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:history-linear" className="text-primary fs-18" />
                    <h6
                      className="mb-0 fw-semibold fs-13"
                      style={{ color: titleColor }}
                    >
                      All Recorded Punch Logs
                    </h6>
                  </div>
                  <span className="fs-12" style={{ color: subTextColor }}>{punchView.punches.length} punches</span>
                </div>

                {punchView.punches.length > 0 ? (
                  <div className="d-flex flex-wrap pt-1" style={{ gap: '8px 10px' }}>
                    {punchView.punches.map((punch, idx) => {
                      const direction = resolvePunchDirection(punch.state)
                      const edge =
                        direction === 'IN'
                          ? {
                              background: isDark ? 'rgba(34, 197, 94, 0.2)' : '#eafaf1',
                              border: isDark ? '1.5px solid rgba(34, 197, 94, 0.5)' : '1.5px solid #a3e6cd',
                              text: 'text-success',
                              badge: '#198754',
                              label: 'IN',
                            }
                          : direction === 'OUT'
                            ? {
                                background: isDark ? 'rgba(239, 68, 68, 0.2)' : '#fef2f2',
                                border: isDark ? '1.5px solid rgba(239, 68, 68, 0.5)' : '1.5px solid #fecaca',
                                text: 'text-danger',
                                badge: '#dc3545',
                                label: 'OUT',
                              }
                            : null

                      return (
                        <span
                          key={punch.key ?? idx}
                          className="d-inline-flex align-items-center rounded-pill fs-12"
                          title={punch.detail || undefined}
                          style={{
                            backgroundColor: edge ? edge.background : (isDark ? '#0f172a' : '#f8fafc'),
                            border: edge ? edge.border : (isDark ? '1px solid #334155' : '1px solid #e2e8f0'),
                            padding: edge ? '4px 10px 4px 12px' : '4px 12px',
                          }}
                        >
                          <span
                            className="fw-normal"
                            style={{ fontSize: '11px', marginRight: '6px', color: subTextColor }}
                          >
                            #{idx + 1}
                          </span>
                          <span
                            className={edge ? `fw-bold ${edge.text}` : 'fw-semibold'}
                            style={{ marginRight: edge ? '6px' : 0, color: edge ? undefined : bodyTextColor }}
                          >
                            {punch.time}
                          </span>
                          {edge && (
                            <span
                              className="badge rounded-pill fw-bold text-white"
                              style={{
                                backgroundColor: edge.badge,
                                fontSize: '9px',
                                padding: '2px 6px',
                                letterSpacing: '0.3px',
                              }}
                            >
                              {edge.label}
                            </span>
                          )}
                        </span>
                      )
                    })}
                  </div>
                ) : (
                  <div
                    className="d-flex flex-column align-items-center justify-content-center py-4 px-3 rounded-3"
                    style={{ border: `1px solid ${mutedBorder}`, backgroundColor: mutedBg }}
                  >
                    <IconifyIcon
                      icon="solar:clock-square-linear"
                      className="fs-24 mb-2 opacity-60"
                      style={{ color: subTextColor }}
                    />
                    <span className="fs-12 text-center" style={{ color: subTextColor }}>
                      No device punches are stored for this day. The times above come from
                      the attendance record itself.
                    </span>
                  </div>
                )}

                {punchView.punches.length > 0 && punchView.structured && (
                  <div className="fs-11 mt-2" style={{ color: subTextColor }}>
                    Hover a punch to see its date, type, location and terminal.
                  </div>
                )}
              </div>
            )}

            {/* Full note text */}
            {rawNotes && (
              <div className="mb-3">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <IconifyIcon icon="solar:document-text-linear" className="text-primary fs-16" />
                  <h6
                    className="mb-0 fw-semibold fs-13"
                    style={{ color: titleColor }}
                  >
                    Notes & Details
                  </h6>
                </div>
                <div
                  className="rounded-3 p-3 shadow-xs"
                  style={{
                    border: `1px solid ${innerBorder}`,
                    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                  }}
                >
                  <pre
                    className="mb-0 fs-13"
                    style={{
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'inherit',
                      lineHeight: '1.6',
                      color: bodyTextColor,
                    }}
                  >
                    {rawNotes}
                  </pre>
                </div>
              </div>
            )}

            {/* Manual Remarks Section */}
            <div>
              <div className="d-flex align-items-center gap-2 mb-2">
                <IconifyIcon icon="solar:chat-line-linear" style={{ color: '#38bdf8' }} className="fs-16" />
                <h6
                  className="mb-0 fw-semibold fs-13"
                  style={{ color: '#38bdf8' }}
                >
                  Manual Remarks
                </h6>
              </div>
              {manualRemarks ? (
                <div
                  className="rounded-3 p-3"
                  style={{
                    border: `1px solid ${innerBorder}`,
                    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                  }}
                >
                  <div
                    className="fs-13"
                    style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6', color: bodyTextColor }}
                  >
                    {manualRemarks}
                  </div>
                </div>
              ) : (
                <div
                  className="d-flex flex-column align-items-center justify-content-center py-4 px-3 rounded-3"
                  style={{
                    border: `1px solid ${mutedBorder}`,
                    backgroundColor: mutedBg,
                  }}
                >
                  <IconifyIcon
                    icon="solar:chat-round-dots-linear"
                    className="fs-24 mb-2 opacity-60"
                    style={{ color: subTextColor }}
                  />
                  <span className="fs-12" style={{ color: subTextColor }}>No manual remarks available</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppModal>
  )
}

export default NotesModal
