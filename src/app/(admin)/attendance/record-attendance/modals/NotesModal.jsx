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
          Attendance Notes & Remarks
        </span>
      }
      showSubmit={false}
      cancelLabel="Close"
    >
      <div className="p-2">
        <div className="mb-4">
          <h6 className="fw-semibold text-primary mb-2">Notes</h6>
          {selectedNotesObj.notes ? (
            <div className="border rounded p-3 bg-light fs-13">
              <pre className="mb-0 text-dark" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                {selectedNotesObj.notes}
              </pre>
            </div>
          ) : (
            <div className="border rounded p-3 bg-light text-muted fst-italic fs-13">No notes available</div>
          )}
        </div>

        <div>
          <h6 className="fw-semibold text-primary mb-2">Remarks</h6>
          {selectedNotesObj.remarks ? (
            <div className="border rounded p-3 bg-light fs-13">
              <pre className="mb-0 text-dark" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                {selectedNotesObj.remarks}
              </pre>
            </div>
          ) : (
            <div className="border rounded p-3 bg-light text-muted fst-italic fs-13">No remarks available</div>
          )}
        </div>
      </div>
    </AppModal>
  )
}

export default NotesModal
