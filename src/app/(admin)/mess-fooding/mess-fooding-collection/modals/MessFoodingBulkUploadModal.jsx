import React, { useState } from 'react'
import { Modal, Alert, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MessFoodingBulkUploadModal = ({
  show,
  onHide,
  onDownloadTemplate,
  onUpload,
  submitting = false,
  error = '',
}) => {
  const [file, setFile] = useState(null)

  const fileInputRef = React.useRef(null)

  React.useEffect(() => {
    if (!show) {
      setFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [show])

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  const handleSubmit = () => {
    if (file) {
      onUpload(file)
    }
  }

  const handleClose = () => {
    onHide()
  }

  return (
    <Modal show={show} onHide={handleClose} centered size="md">
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="fs-18">
          <IconifyIcon icon="solar:upload-minimalistic-broken" className="me-2 text-primary" />
          Bulk Upload Collection
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-4">
        {error && (
          <Alert variant="danger" className="py-2 fs-13 mb-3">
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
            {error}
          </Alert>
        )}

        <div className="mb-4">
          <h6 className="fw-bold mb-2">Step 1: Download Template</h6>
          <p className="text-muted fs-13 mb-3">
            Download the excel template, fill in the employee collection data, and then upload it here.
          </p>
          <AppButton 
            variant="success" 
            className="w-100 d-flex align-items-center justify-content-center gap-2"
            onClick={onDownloadTemplate}
          >
            <IconifyIcon icon="solar:file-download-broken" className="fs-18" />
            Download Excel Template
          </AppButton>
        </div>

        <hr className="my-4 opacity-10" />

        <div>
          <h6 className="fw-bold mb-2">Step 2: Upload Filled Template</h6>
          <p className="text-muted fs-13 mb-3">
            Choose the filled excel file from your computer.
          </p>
          <div 
            className={`border border-2 border-dashed rounded-3 p-4 text-center cursor-pointer ${file ? 'border-primary bg-soft-primary' : 'border-light'}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <IconifyIcon 
              icon={file ? "solar:file-check-broken" : "solar:upload-minimalistic-broken"} 
              className={`fs-40 mb-2 ${file ? 'text-primary' : 'text-muted'}`} 
            />
            <div className="fs-14 fw-medium text-dark">
              {file ? file.name : "Click to select or drag & drop file"}
            </div>
            <div className="fs-12 text-muted">Supports .xlsx, .xls</div>
            <input 
              id="bulk-file-input"
              ref={fileInputRef}
              type="file" 
              className="d-none" 
              accept=".xlsx, .xls"
              onChange={handleFileChange}
            />
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer className="bg-light">
        <AppButton variant="light" onClick={handleClose} disabled={submitting}>
          Cancel
        </AppButton>
        <AppButton 
          variant="primary" 
          onClick={handleSubmit} 
          disabled={!file || submitting}
          className="px-4"
        >
          {submitting ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
              Uploading...
            </>
          ) : (
            <>
              <IconifyIcon icon="solar:cloud-upload-broken" className="me-2" />
              Upload & Import
            </>
          )}
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default MessFoodingBulkUploadModal
