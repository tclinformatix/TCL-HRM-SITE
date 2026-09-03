'use client'

import React, { useMemo } from 'react'
import { Spinner, Badge, Row, Col } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const parseAttendanceNotes = (notesText) => {
  if (!notesText || typeof notesText !== 'string') return null

  let text = notesText.trim()

  // 1. Extract ALL punches array: ALL punches: ['...', '...'] or Punches: ['...']
  let punches = []
  const punchesMatch = text.match(/ALL\s*punches\s*:\s*(\[[^\]]+\])/i) || text.match(/Punches\s*:\s*(\[[^\]]+\])/i)
  if (punchesMatch) {
    try {
      const jsonArrStr = punchesMatch[1].replace(/'/g, '"')
      punches = JSON.parse(jsonArrStr)
    } catch {
      const matches = punchesMatch[1].match(/'([^']+)'|"([^"]+)"/g)
      if (matches) {
        punches = matches.map((m) => m.replace(/['"]/g, ''))
      }
    }
    text = text.replace(punchesMatch[0], '').trim()
  }

  // 2. Extract Shift info: Shift Starts - 2026-08-06 10:00 AM, Shift Ends - 2026-08-06 06:00 PM.
  let shiftInfo = null
  const shiftMatch = text.match(/Shift\s*Starts\s*-\s*([^,]+),\s*Shift\s*Ends\s*-\s*([^.]+)\.?/i)
  if (shiftMatch) {
    shiftInfo = {
      start: shiftMatch[1].trim(),
      end: shiftMatch[2].trim(),
    }
    text = text.replace(shiftMatch[0], '').trim()
  }

  // 3. Extract BioTime auto-import summary:
  // Auto-imported from BioTime. Total punches: 12 (IN: 11:13:54 AM, OUT: 06:03:41 PM).
  let bioTimeInfo = null
  const bioTimeMatch = text.match(
    /Auto-imported\s*from\s*BioTime\.?\s*(?:Total\s*punches\s*:\s*(\d+))?\s*(?:\(IN:\s*([^,]+),\s*OUT:\s*([^)]+)\))?\.?/i
  )
  if (bioTimeMatch) {
    bioTimeInfo = {
      totalPunches: bioTimeMatch[1] ? Number(bioTimeMatch[1]) : punches.length || null,
      inTime: bioTimeMatch[2]?.trim() || (punches.length > 0 ? punches[0] : null),
      outTime: bioTimeMatch[3]?.trim() || (punches.length > 1 ? punches[punches.length - 1] : null),
    }
    text = text.replace(bioTimeMatch[0], '').trim()
  }

  // 4. Extract Manual Creation:
  // Manually created by TCL Informatix Ltd Admin(TCL99999): reason
  let manualCreationInfo = null
  const manualMatch = text.match(/Manually\s*created\s*by\s*([^:]+)(?::\s*([\s\S]*))?/i)
  if (manualMatch) {
    manualCreationInfo = {
      creator: manualMatch[1].trim(),
      reason: manualMatch[2]?.trim() || '',
    }
    text = text.replace(manualMatch[0], '').trim()
  }

  // Clean up residual headers like "Punches:" or empty lines
  text = text.replace(/^Punches\s*:\s*/im, '').replace(/\n\s*\n/g, '\n').trim()

  return {
    raw: notesText,
    punches,
    shiftInfo,
    bioTimeInfo,
    manualCreationInfo,
    remainingText: text,
  }
}

const NotesModal = ({
  show,
  onHide,
  loading = false,
  selectedNotesObj = { notes: '', remarks: '' },
}) => {
  const parsedNotes = useMemo(() => {
    return parseAttendanceNotes(selectedNotesObj?.notes)
  }, [selectedNotesObj?.notes])

  const hasAnyParsedData =
    parsedNotes &&
    (parsedNotes.bioTimeInfo ||
      parsedNotes.shiftInfo ||
      parsedNotes.manualCreationInfo ||
      (parsedNotes.punches && parsedNotes.punches.length > 0) ||
      parsedNotes.remainingText)

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title={
        <div className="d-flex align-items-center" style={{ gap: '8px' }}>
          <div
            className="avatar-xs rounded-circle bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center"
            style={{ width: '28px', height: '28px' }}
          >
            <IconifyIcon icon="solar:notes-bold-duotone" className="fs-16" />
          </div>
          <span className="fw-semibold fs-15">Attendance Punches & Remarks</span>
        </div>
      }
      showSubmit={false}
      cancelLabel="Close"
    >
      {loading ? (
        <div className="d-flex flex-column align-items-center justify-content-center py-5">
          <Spinner animation="border" variant="primary" size="sm" className="mb-2" />
          <span className="text-muted fs-13">Loading attendance details...</span>
        </div>
      ) : (
        <div className="d-flex flex-column" style={{ gap: '14px', padding: '2px' }}>
          {/* 1. Manual Creation Card */}
          {parsedNotes?.manualCreationInfo && (
            <div className="border border-warning border-opacity-25 bg-warning bg-opacity-10 rounded-3 p-3">
              <div className="d-flex align-items-center mb-1" style={{ gap: '8px' }}>
                <IconifyIcon icon="solar:user-hand-up-bold" className="text-warning fs-18" />
                <span className="fw-semibold text-warning-emphasis fs-13">Manually Created Record</span>
              </div>
              <div className="fs-12 text-body-secondary mb-1">
                Created by: <span className="fw-medium text-body">{parsedNotes.manualCreationInfo.creator}</span>
              </div>
              {parsedNotes.manualCreationInfo.reason && (
                <div className="fs-13 text-body bg-body-tertiary rounded p-2 mt-2 border border-secondary border-opacity-25">
                  <span className="fw-semibold text-body-secondary fs-11 text-uppercase d-block mb-1">Reason / Note:</span>
                  {parsedNotes.manualCreationInfo.reason}
                </div>
              )}
            </div>
          )}

          {/* 2. BioTime Import Summary & Shift Schedule Card */}
          {(parsedNotes?.bioTimeInfo || parsedNotes?.shiftInfo) && (
            <div className="border border-secondary border-opacity-25 rounded-3 p-3 bg-body-secondary bg-opacity-50">
              <div
                className="d-flex align-items-center justify-content-between flex-wrap pb-2 mb-3 border-bottom border-secondary border-opacity-25"
                style={{ gap: '8px' }}
              >
                <div className="d-flex align-items-center" style={{ gap: '8px' }}>
                  <IconifyIcon icon="solar:refresh-square-bold" className="text-primary fs-18" />
                  <span className="fw-semibold fs-13 text-body">BioTime Attendance Summary</span>
                </div>
                {parsedNotes?.bioTimeInfo?.totalPunches != null && (
                  <Badge bg="primary" className="badge-soft-primary px-2 py-1 fs-12 fw-medium">
                    Total Punches: {parsedNotes.bioTimeInfo.totalPunches}
                  </Badge>
                )}
              </div>

              <Row className="g-2">
                {/* First In */}
                {parsedNotes?.bioTimeInfo?.inTime && (
                  <Col xs={12} sm={6}>
                    <div
                      className="d-flex align-items-center rounded-3 p-2 px-3 border border-secondary border-opacity-25 bg-body-tertiary"
                      style={{ gap: '10px' }}
                    >
                      <div
                        className="rounded-circle bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: '34px', height: '34px' }}
                      >
                        <IconifyIcon icon="solar:login-2-broken" className="fs-18" />
                      </div>
                      <div>
                        <div className="text-body-secondary fs-11 text-uppercase fw-semibold">First Check-In (IN)</div>
                        <div className="fw-semibold text-success fs-13 font-monospace">
                          {parsedNotes.bioTimeInfo.inTime}
                        </div>
                      </div>
                    </div>
                  </Col>
                )}

                {/* Last Out */}
                {parsedNotes?.bioTimeInfo?.outTime && (
                  <Col xs={12} sm={6}>
                    <div
                      className="d-flex align-items-center rounded-3 p-2 px-3 border border-secondary border-opacity-25 bg-body-tertiary"
                      style={{ gap: '10px' }}
                    >
                      <div
                        className="rounded-circle bg-danger bg-opacity-10 text-danger d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: '34px', height: '34px' }}
                      >
                        <IconifyIcon icon="solar:logout-2-broken" className="fs-18" />
                      </div>
                      <div>
                        <div className="text-body-secondary fs-11 text-uppercase fw-semibold">Last Check-Out (OUT)</div>
                        <div className="fw-semibold text-danger fs-13 font-monospace">
                          {parsedNotes.bioTimeInfo.outTime}
                        </div>
                      </div>
                    </div>
                  </Col>
                )}

                {/* Shift Info */}
                {parsedNotes?.shiftInfo && (
                  <Col xs={12}>
                    <div
                      className="d-flex align-items-center justify-content-between flex-wrap rounded-3 p-2 px-3 border border-secondary border-opacity-25 bg-body-tertiary"
                      style={{ gap: '10px' }}
                    >
                      <div className="d-flex align-items-center text-body-secondary fs-12" style={{ gap: '6px' }}>
                        <IconifyIcon icon="solar:clock-circle-broken" className="text-info fs-16" />
                        <span className="fw-medium text-body">Shift Schedule:</span>
                      </div>
                      <div className="d-flex align-items-center fs-12 flex-wrap" style={{ gap: '10px' }}>
                        <span>
                          <span className="text-body-secondary">Start:</span>{' '}
                          <span className="fw-semibold text-body font-monospace">{parsedNotes.shiftInfo.start}</span>
                        </span>
                        <span className="text-muted opacity-50">•</span>
                        <span>
                          <span className="text-body-secondary">End:</span>{' '}
                          <span className="fw-semibold text-body font-monospace">{parsedNotes.shiftInfo.end}</span>
                        </span>
                      </div>
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          )}

          {/* 3. Punches List (Badges Timeline / Grid) */}
          {parsedNotes?.punches && parsedNotes.punches.length > 0 && (
            <div className="border border-secondary border-opacity-25 rounded-3 p-3 bg-body-secondary bg-opacity-50">
              <div className="d-flex align-items-center justify-content-between mb-3 pb-1">
                <div className="d-flex align-items-center" style={{ gap: '8px' }}>
                  <IconifyIcon icon="solar:history-bold-duotone" className="text-primary fs-16" />
                  <span className="fw-semibold fs-13 text-body">All Recorded Punch Logs</span>
                </div>
                <span className="text-body-secondary fs-12">
                  {parsedNotes.punches.length} punch{parsedNotes.punches.length !== 1 ? 'es' : ''}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '2px' }}>
                {parsedNotes.punches.map((punchTime, idx) => {
                  const isFirst = idx === 0
                  const isLast = idx === parsedNotes.punches.length - 1 && parsedNotes.punches.length > 1
                  return (
                    <div
                      key={idx}
                      className={`d-inline-flex align-items-center rounded-pill border ${
                        isFirst
                          ? 'border-success border-opacity-50 bg-success bg-opacity-10 text-success'
                          : isLast
                          ? 'border-danger border-opacity-50 bg-danger bg-opacity-10 text-danger'
                          : 'border-secondary border-opacity-25 bg-body-tertiary text-body'
                      }`}
                      style={{
                        padding: '4px 10px',
                        gap: '6px',
                        fontSize: '12px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span className="text-muted fs-11 fw-normal font-monospace">#{idx + 1}</span>
                      <span className="fw-semibold font-monospace">{punchTime}</span>
                      {isFirst && (
                        <span
                          className="badge bg-success text-white rounded-pill px-1.5 py-0.5"
                          style={{ fontSize: '9px', lineHeight: 1 }}
                        >
                          IN
                        </span>
                      )}
                      {isLast && (
                        <span
                          className="badge bg-danger text-white rounded-pill px-1.5 py-0.5"
                          style={{ fontSize: '9px', lineHeight: 1 }}
                        >
                          OUT
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* 4. Additional / Unparsed Notes Text */}
          {parsedNotes?.remainingText && (
            <div className="border border-secondary border-opacity-25 rounded-3 p-3 bg-body-secondary bg-opacity-50">
              <div className="d-flex align-items-center mb-2" style={{ gap: '8px' }}>
                <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
                <span className="fw-semibold fs-13 text-body">Additional Notes</span>
              </div>
              <p className="mb-0 fs-13 text-body-secondary" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                {parsedNotes.remainingText}
              </p>
            </div>
          )}

          {/* If notes string exists but nothing was parsed */}
          {!hasAnyParsedData && (
            <div className="d-flex flex-column align-items-center justify-content-center py-4 px-3 rounded-3 border border-dashed border-secondary border-opacity-25 bg-body-tertiary text-muted">
              <IconifyIcon icon="solar:document-text-broken" className="fs-24 mb-2 text-muted opacity-50" />
              <span className="fs-12">No punches or notes available</span>
            </div>
          )}

          {/* 5. Remarks Section */}
          <div className="border-top border-secondary border-opacity-25 pt-2.5 mt-1">
            <div className="d-flex align-items-center mb-2" style={{ gap: '8px' }}>
              <div
                className="avatar-xs rounded-circle bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center"
                style={{ width: '26px', height: '26px' }}
              >
                <IconifyIcon icon="solar:chat-line-broken" className="fs-14" />
              </div>
              <h6 className="mb-0 fw-semibold text-info fs-13">Manual Remarks</h6>
            </div>
            {selectedNotesObj?.remarks ? (
              <div className="border border-info border-opacity-25 rounded-3 p-3 bg-info bg-opacity-10">
                <p className="mb-0 fs-13 text-body" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                  {selectedNotesObj.remarks}
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column align-items-center justify-content-center py-3 px-3 rounded-3 border border-dashed border-secondary border-opacity-25 bg-body-tertiary text-muted">
                <IconifyIcon icon="solar:chat-line-broken" className="fs-20 mb-1 text-muted opacity-50" />
                <span className="fs-12">No manual remarks available</span>
              </div>
            )}
          </div>
        </div>
      )}
    </AppModal>
  )
}

export default NotesModal

