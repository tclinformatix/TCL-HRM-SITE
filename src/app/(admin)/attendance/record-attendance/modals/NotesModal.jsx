'use client'

import React, { useEffect, useState, useMemo } from 'react'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { attendanceRecordApi } from '../utils/attendanceRecordApi'

/**
 * Parses BioTime raw or display notes string into structured data
 */
const parseBioTimeNotes = (rawNotes) => {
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

  const isBioTime = /BioTime|Total punches:|Shift Starts|ALL punches:/i.test(rawNotes)

  // 1. Total Punches
  const totalMatch = rawNotes.match(/Total punches:\s*(\d+)/i)
  const totalPunches = totalMatch ? parseInt(totalMatch[1], 10) : 0

  // 2. IN & OUT
  const inMatch = rawNotes.match(/IN:\s*([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\s*(?:AM|PM|am|pm)?)/i)
  const outMatch = rawNotes.match(/OUT:\s*([0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?\s*(?:AM|PM|am|pm)?)/i)
  let firstCheckIn = inMatch ? inMatch[1].trim() : null
  let lastCheckOut = outMatch ? outMatch[1].trim() : null

  // 3. Shift Starts & Shift Ends
  const shiftStartMatch = rawNotes.match(/Shift Starts\s*-\s*([^,\n]+)/i)
  const shiftEndMatch = rawNotes.match(/Shift Ends\s*-\s*([^,\n\.]+)/i)

  const cleanShiftTime = (str) => {
    if (!str) return null
    return str.replace(/\s*\+\d{2}(?::\d{2})?/, '').trim()
  }

  const shiftStart = shiftStartMatch ? cleanShiftTime(shiftStartMatch[1]) : null
  const shiftEnd = shiftEndMatch ? cleanShiftTime(shiftEndMatch[1]) : null

  // 4. All punches list
  let punches = []
  const allPunchesMatch = rawNotes.match(/ALL punches:\s*(\[[^\]]*\])/i)
  if (allPunchesMatch) {
    try {
      // replace single quotes with double quotes for valid JSON
      const jsonStr = allPunchesMatch[1].replace(/'/g, '"')
      punches = JSON.parse(jsonStr)
    } catch {
      // Regex extraction fallback
      const extracted = allPunchesMatch[1].match(/['"]([^'"]+)['"]/g)
      if (extracted) {
        punches = extracted.map((p) => p.replace(/['"]/g, '').trim())
      }
    }
  }

  // Fallback for check in / out from punches array if not found
  if (!firstCheckIn && punches.length > 0) {
    firstCheckIn = punches[0]
  }
  if (!lastCheckOut && punches.length > 1) {
    lastCheckOut = punches[punches.length - 1]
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

const NotesModal = ({
  show,
  onHide,
  selectedNotesObj = { notes: '', remarks: '', recordId: null, display_notes: '', manually_attendance_notes: '' },
}) => {
  const [detailData, setDetailData] = useState(null)
  const [loading, setLoading] = useState(false)

  const recordId = selectedNotesObj?.recordId || selectedNotesObj?.id

  // Fetch record detail if recordId provided and modal is shown
  useEffect(() => {
    let isMounted = true

    if (show && recordId) {
      setLoading(true)
      attendanceRecordApi
        .getDetail(recordId)
        .then((res) => {
          if (isMounted && res) {
            setDetailData(res)
          }
        })
        .catch((err) => {
          console.error('Failed to fetch attendance record detail:', err)
        })
        .finally(() => {
          if (isMounted) setLoading(false)
        })
    } else {
      setDetailData(null)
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

  const parsedData = useMemo(() => parseBioTimeNotes(rawNotes), [rawNotes])

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={
        <div className="d-flex align-items-center gap-2">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '32px', height: '32px', backgroundColor: 'rgba(114, 9, 183, 0.12)' }}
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
            {/* BioTime Attendance Summary Card */}
            {parsedData.isBioTime && (
              <div
                className="rounded-3 p-3 mb-3"
                style={{
                  border: '1px solid #e5dbff',
                  backgroundColor: '#ffffff',
                }}
              >
                {/* Header */}
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:widget-2-bold" className="text-primary fs-18" />
                    <h6 className="mb-0 fw-semibold text-secondary-emphasis fs-13">
                      BioTime Attendance Summary
                    </h6>
                  </div>
                  <span
                    className="badge rounded-pill fw-semibold px-2.5 py-1"
                    style={{
                      backgroundColor: '#ebe7ff',
                      color: '#6f42c1',
                      fontSize: '11px',
                    }}
                  >
                    Total Punches: {parsedData.totalPunches}
                  </span>
                </div>

                {/* IN & OUT Cards */}
                <div className="row g-2 mb-2">
                  <div className="col-12 col-md-6">
                    <div
                      className="rounded-3 p-2 px-3 d-flex align-items-center gap-3"
                      style={{
                        border: '1px solid #edf2f7',
                        backgroundColor: '#ffffff',
                      }}
                    >
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: '38px',
                          height: '38px',
                          backgroundColor: '#e6f7ef',
                          color: '#198754',
                        }}
                      >
                        <IconifyIcon icon="solar:login-2-linear" className="fs-20" />
                      </div>
                      <div>
                        <div
                          className="text-muted text-uppercase fw-semibold"
                          style={{ fontSize: '10px', letterSpacing: '0.5px' }}
                        >
                          FIRST CHECK-IN (IN)
                        </div>
                        <div className="fw-bold text-success fs-14">
                          {parsedData.firstCheckIn || '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div
                      className="rounded-3 p-2 px-3 d-flex align-items-center gap-3"
                      style={{
                        border: '1px solid #edf2f7',
                        backgroundColor: '#ffffff',
                      }}
                    >
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: '38px',
                          height: '38px',
                          backgroundColor: '#fdf2f2',
                          color: '#dc3545',
                        }}
                      >
                        <IconifyIcon icon="solar:logout-2-linear" className="fs-20" />
                      </div>
                      <div>
                        <div
                          className="text-muted text-uppercase fw-semibold"
                          style={{ fontSize: '10px', letterSpacing: '0.5px' }}
                        >
                          LAST CHECK-OUT (OUT)
                        </div>
                        <div className="fw-bold text-danger fs-14">
                          {parsedData.lastCheckOut || '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Shift Schedule Bar */}
                {(parsedData.shiftStart || parsedData.shiftEnd) && (
                  <div
                    className="rounded-3 p-2 px-3 d-flex align-items-center justify-content-between mt-2 flex-wrap gap-2"
                    style={{
                      border: '1px solid #edf2f7',
                      backgroundColor: '#fcfdfe',
                    }}
                  >
                    <div className="d-flex align-items-center gap-2" style={{ color: '#0ea5e9' }}>
                      <IconifyIcon icon="solar:clock-circle-linear" className="fs-16" />
                      <span className="fw-semibold text-secondary fs-12">Shift Schedule</span>
                    </div>
                    <div className="text-muted fs-12">
                      {parsedData.shiftStart && (
                        <>
                          <span className="fw-medium text-muted">Start: </span>
                          <span className="text-dark fw-semibold">{parsedData.shiftStart}</span>
                        </>
                      )}
                      {parsedData.shiftStart && parsedData.shiftEnd && (
                        <span className="mx-2 text-muted">•</span>
                      )}
                      {parsedData.shiftEnd && (
                        <>
                          <span className="fw-medium text-muted">End: </span>
                          <span className="text-dark fw-semibold">{parsedData.shiftEnd}</span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* All Recorded Punch Logs Card */}
            {parsedData.punches && parsedData.punches.length > 0 && (
              <div
                className="rounded-3 p-3 mb-3"
                style={{
                  border: '1px solid #e5dbff',
                  backgroundColor: '#ffffff',
                }}
              >
                {/* Header */}
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:history-linear" className="text-primary fs-18" />
                    <h6 className="mb-0 fw-semibold text-secondary-emphasis fs-13">
                      All Recorded Punch Logs
                    </h6>
                  </div>
                  <span className="text-muted fs-12">{parsedData.punches.length} punches</span>
                </div>

                {/* Punch Pills List */}
                <div
                  className="d-flex flex-wrap pt-1"
                  style={{ gap: '8px 10px' }}
                >
                  {parsedData.punches.map((punch, idx) => {
                    const isFirst = idx === 0
                    const isLast = idx === parsedData.punches.length - 1 && parsedData.punches.length > 1

                    if (isFirst) {
                      return (
                        <span
                          key={idx}
                          className="d-inline-flex align-items-center rounded-pill fs-12"
                          style={{
                            backgroundColor: '#eafaf1',
                            border: '1.5px solid #a3e6cd',
                            padding: '4px 10px 4px 12px',
                          }}
                        >
                          <span
                            className="text-muted fw-normal"
                            style={{ fontSize: '11px', marginRight: '6px' }}
                          >
                            #{idx + 1}
                          </span>
                          <span
                            className="fw-bold text-success"
                            style={{ marginRight: '6px' }}
                          >
                            {punch}
                          </span>
                          <span
                            className="badge rounded-pill fw-bold text-white"
                            style={{
                              backgroundColor: '#198754',
                              fontSize: '9px',
                              padding: '2px 6px',
                              letterSpacing: '0.3px',
                            }}
                          >
                            IN
                          </span>
                        </span>
                      )
                    }

                    if (isLast) {
                      return (
                        <span
                          key={idx}
                          className="d-inline-flex align-items-center rounded-pill fs-12"
                          style={{
                            backgroundColor: '#fef2f2',
                            border: '1.5px solid #fecaca',
                            padding: '4px 10px 4px 12px',
                          }}
                        >
                          <span
                            className="text-muted fw-normal"
                            style={{ fontSize: '11px', marginRight: '6px' }}
                          >
                            #{idx + 1}
                          </span>
                          <span
                            className="fw-bold text-danger"
                            style={{ marginRight: '6px' }}
                          >
                            {punch}
                          </span>
                          <span
                            className="badge rounded-pill fw-bold text-white"
                            style={{
                              backgroundColor: '#dc3545',
                              fontSize: '9px',
                              padding: '2px 6px',
                              letterSpacing: '0.3px',
                            }}
                          >
                            OUT
                          </span>
                        </span>
                      )
                    }

                    return (
                      <span
                        key={idx}
                        className="d-inline-flex align-items-center rounded-pill fs-12"
                        style={{
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          padding: '4px 12px',
                        }}
                      >
                        <span
                          className="text-muted fw-normal"
                          style={{ fontSize: '11px', marginRight: '6px' }}
                        >
                          #{idx + 1}
                        </span>
                        <span className="fw-semibold text-secondary-emphasis">
                          {punch}
                        </span>
                      </span>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Fallback for unstructured / custom notes if not BioTime formatted */}
            {!parsedData.isBioTime && rawNotes && (
              <div className="mb-3">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <IconifyIcon icon="solar:document-text-linear" className="text-primary fs-16" />
                  <h6 className="mb-0 fw-semibold text-primary fs-13">Notes & Details</h6>
                </div>
                <div className="border border-light-subtle rounded-3 p-3 bg-light bg-opacity-25 shadow-xs">
                  <pre
                    className="mb-0 fs-13 text-secondary-emphasis"
                    style={{
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'inherit',
                      lineHeight: '1.6',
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
                <IconifyIcon icon="solar:chat-line-linear" style={{ color: '#0ea5e9' }} className="fs-16" />
                <h6 className="mb-0 fw-semibold fs-13" style={{ color: '#0ea5e9' }}>Manual Remarks</h6>
              </div>
              {manualRemarks ? (
                <div
                  className="rounded-3 p-3"
                  style={{
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                  }}
                >
                  <div
                    className="fs-13 text-secondary-emphasis"
                    style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}
                  >
                    {manualRemarks}
                  </div>
                </div>
              ) : (
                <div
                  className="d-flex flex-column align-items-center justify-content-center py-4 px-3 rounded-3"
                  style={{
                    border: '1px solid #edf2f7',
                    backgroundColor: '#fafbfc',
                  }}
                >
                  <IconifyIcon
                    icon="solar:chat-round-dots-linear"
                    className="fs-24 mb-2 text-muted opacity-50"
                  />
                  <span className="fs-12 text-muted">No manual remarks available</span>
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
