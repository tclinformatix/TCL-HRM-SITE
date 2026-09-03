'use client'

import React from 'react'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const NotesModal = ({
  show,
  onHide,
  selectedNotesObj = { notes: '', remarks: '' },
}) => {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <span>
          <IconifyIcon icon="solar:notes-broken" className="me-2 text-primary align-middle" />
          Attendance Punches & Remarks
        </span>
      }
      showSubmit={false}
      cancelLabel="Close"
    >
      <div className="p-2">
        {/* Notes Section */}
        <div className="mb-4">
          <div className="d-flex align-items-center gap-2 mb-2">
            <div className="avatar-xs rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center" style={{ width: '26px', height: '26px' }}>
              <IconifyIcon icon="solar:document-text-broken" className="fs-14" />
            </div>
            <h6 className="mb-0 fw-semibold text-primary fs-13">Notes & Details</h6>
          </div>
          {selectedNotesObj.notes ? (
            <div className="border border-light rounded-3 p-3 bg-light bg-opacity-25 shadow-sm">
              <pre className="mb-0 fs-13 text-secondary-emphasis" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', lineHeight: '1.6' }}>
                {selectedNotesObj.notes}
              </pre>
            </div>
          ) : (
            <div className="d-flex flex-column align-items-center justify-content-center py-4 px-3 rounded-3 border border-dashed border-light bg-light bg-opacity-10 text-muted">
              <IconifyIcon icon="solar:document-text-broken" className="fs-24 mb-2 text-muted opacity-50" />
              <span className="fs-12">No notes available</span>
            </div>
          )}
        </div>

        {/* Remarks Section */}
        <div>
          <div className="d-flex align-items-center gap-2 mb-2">
            <div className="avatar-xs rounded-circle bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center" style={{ width: '26px', height: '26px' }}>
              <IconifyIcon icon="solar:chat-line-broken" className="fs-14" />
            </div>
            <h6 className="mb-0 fw-semibold text-info fs-13">Remarks</h6>
          </div>
          {selectedNotesObj.remarks ? (
            <div className="border border-light rounded-3 p-3 bg-light bg-opacity-25 shadow-sm">
              <pre className="mb-0 fs-13 text-secondary-emphasis" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', lineHeight: '1.6' }}>
                {selectedNotesObj.remarks}
              </pre>
            </div>
          ) : (
            <div className="d-flex flex-column align-items-center justify-content-center py-4 px-3 rounded-3 border border-dashed border-light bg-light bg-opacity-10 text-muted">
              <IconifyIcon icon="solar:chat-line-broken" className="fs-24 mb-2 text-muted opacity-50" />
              <span className="fs-12">No remarks available</span>
            </div>
          )}
        </div>
      </div>
    </AppModal>
  )
}

export default NotesModal
