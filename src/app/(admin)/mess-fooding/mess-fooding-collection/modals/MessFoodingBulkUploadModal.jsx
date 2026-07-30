import React, { useState, useRef, useEffect } from 'react'
import { Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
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
  const fileInputRef = useRef(null)

  useEffect(() => {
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

  const handleSubmit = (e) => {
    e?.preventDefault()
    if (file) {
      onUpload(file)
    }
  }

  const handleClose = () => {
    onHide()
  }

  return (
    <AppModal
      show={show}
      onHide={handleClose}
      title="Bulk Upload Collection"
      onSubmit={handleSubmit}
      submitLabel="Upload & Import"
      cancelLabel="Cancel"
      submitting={submitting}
      submitDisabled={!file || submitting}
      submitIcon="solar:cloud-upload-broken"
      cancelIcon="solar:close-circle-broken"
      size="md"
    >
      {error && (
        <Alert variant="danger" className="py-2 fs-13 mb-3 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16" />
          {error}
        </Alert>
      )}

      {/* Step 1 Card */}
      <div className="d-flex align-items-start gap-3 p-3 mb-3 border border-light-subtle rounded-3 bg-light-subtle">
        <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold fs-14" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
          1
        </div>
        <div className="flex-grow-1">
          <h6 className="fw-semibold text-dark mb-1">Step 1: Download Template</h6>
          <p className="text-muted fs-13 mb-3">
            Download the Excel template, fill in the employee collection data, and then upload it here.
          </p>
          <AppButton
            type="button"
            variant="soft-primary"
            className="d-inline-flex align-items-center gap-2"
            onClick={onDownloadTemplate}
          >
            <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-18" />
            Download Excel Template
          </AppButton>
        </div>
      </div>

      {/* Step 2 Card */}
      <div className="d-flex align-items-start gap-3 p-3 border border-light-subtle rounded-3 bg-light-subtle">
        <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold fs-14" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
          2
        </div>
        <div className="flex-grow-1">
          <h6 className="fw-semibold text-dark mb-1">Step 2: Upload Filled Template</h6>
          <p className="text-muted fs-13 mb-3">
            Choose the filled Excel file from your computer.
          </p>
          <div
            className={`border border-2 border-dashed rounded-3 p-4 text-center cursor-pointer transition-all ${
              file ? 'border-success bg-success bg-opacity-10' : 'border-light-subtle hover-bg-light'
            }`}
            onClick={() => fileInputRef.current?.click()}
            style={{ transition: 'all 0.2s ease-in-out' }}
          >
            <IconifyIcon
              icon={file ? "solar:file-check-broken" : "solar:upload-minimalistic-broken"}
              className={`fs-40 mb-2 ${file ? 'text-success' : 'text-muted'}`}
            />
            <div className="fs-14 fw-medium text-dark mb-1">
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
      </div>
    </AppModal>
  )
}

export default MessFoodingBulkUploadModal
