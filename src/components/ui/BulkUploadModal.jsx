'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const BulkUploadModal = ({
  show,
  onHide,
  onDownloadTemplate,
  onUpload,
  submitting = false,
  downloading = false,
  error = '',
  title = 'Bulk Upload',
  step1Title = 'Step 1: Download Template',
  step1Description = 'Download the Excel template, fill in the required data, and then upload it here.',
  step2Title = 'Step 2: Upload Filled Template',
  step2Description = 'Choose the filled Excel file from your computer.',
  downloadBtnLabel = 'Download Excel Template',
  uploadBtnLabel = 'Upload & Import',
  accept = '.xlsx, .xls',
  allowedExtensions = ['xlsx', 'xls'],
  maxSizeMB = 10,
  downloadDisabled = false,
  uploadDisabled = false,
  size = 'lg',
  children,
}) => {
  const [file, setFile] = useState(null)
  const [localError, setLocalError] = useState('')
  const [isDragActive, setIsDragActive] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!show) {
      setFile(null)
      setLocalError('')
      setIsDragActive(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [show])

  const validateAndSetFile = (selectedFile) => {
    setLocalError('')
    if (selectedFile) {
      // Validate file size if maxSizeMB is provided
      if (maxSizeMB && selectedFile.size > maxSizeMB * 1024 * 1024) {
        setLocalError(`File size should not exceed ${maxSizeMB}MB`)
        setFile(null)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        return
      }

      // Validate allowedExtensions if provided
      if (allowedExtensions && allowedExtensions.length > 0) {
        const fileExt = selectedFile.name.split('.').pop().toLowerCase()
        if (!allowedExtensions.includes(fileExt)) {
          setLocalError(`Please select a valid file (${allowedExtensions.map(ext => `.${ext}`).join(', ')})`)
          setFile(null)
          if (fileInputRef.current) {
            fileInputRef.current.value = ''
          }
          return
        }
      }

      setFile(selectedFile)
    }
  }

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0]
    validateAndSetFile(selectedFile)
  }

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true)
    } else if (e.type === 'dragleave') {
      setIsDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)

    const droppedFile = e.dataTransfer.files?.[0]
    validateAndSetFile(droppedFile)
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

  const displayError = error || localError

  return (
    <AppModal
      show={show}
      onHide={handleClose}
      title={title}
      onSubmit={handleSubmit}
      submitLabel={uploadBtnLabel}
      cancelLabel="Cancel"
      submitting={submitting}
      submitDisabled={!file || submitting || uploadDisabled}
      submitIcon="solar:cloud-upload-broken"
      cancelIcon="solar:close-circle-broken"
      size={size}
    >
      {displayError && (
        <Alert variant="danger" className="py-2 fs-13 mb-3 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16" />
          {displayError}
        </Alert>
      )}

      {children}

      {/* Step 1 Card */}
      <div className="d-flex align-items-start gap-3 p-3 mb-3 border border-light-subtle rounded-3 bg-light-subtle">
        <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold fs-14" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
          1
        </div>
        <div className="flex-grow-1">
          <h6 className="fw-semibold text-body mb-1">{step1Title}</h6>
          <p className="text-muted fs-13 mb-3">
            {step1Description}
          </p>
          <AppButton
            type="button"
            variant="soft-primary"
            className="d-inline-flex align-items-center gap-2"
            onClick={onDownloadTemplate}
            loading={downloading}
            disabled={downloading || downloadDisabled}
          >
            <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-18" />
            {downloadBtnLabel}
          </AppButton>
        </div>
      </div>

      {/* Step 2 Card */}
      <div className="d-flex align-items-start gap-3 p-3 border border-light-subtle rounded-3 bg-light-subtle">
        <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold fs-14" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
          2
        </div>
        <div className="flex-grow-1">
          <h6 className="fw-semibold text-body mb-1">{step2Title}</h6>
          <p className="text-muted fs-13 mb-3">
            {step2Description}
          </p>
          <div
            className={`border border-2 border-dashed rounded-3 p-4 text-center cursor-pointer transition-all position-relative ${
              file ? 'border-success bg-success bg-opacity-10' : 
              isDragActive ? 'border-primary bg-primary bg-opacity-10' : 'border-light-subtle hover-bg-light'
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            style={{ transition: 'all 0.2s ease-in-out' }}
          >
            {file && (
              <button
                type="button"
                className="position-absolute border-0 bg-danger text-white p-0 d-flex align-items-center justify-content-center shadow-sm"
                style={{
                  top: '0',
                  right: '0',
                  transform: 'translate(50%, -50%)',
                  zIndex: 5,
                  borderRadius: '50%',
                  width: '20px',
                  height: '20px',
                  transition: 'all 0.15s ease-in-out',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#dc2626'
                  e.currentTarget.style.transform = 'translate(50%, -50%) scale(1.15)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = ''
                  e.currentTarget.style.transform = 'translate(50%, -50%)'
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  setFile(null)
                  if (fileInputRef.current) {
                    fileInputRef.current.value = ''
                  }
                }}
                aria-label="Remove file"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="10"
                  height="10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
            <IconifyIcon
              icon={file ? 'solar:file-check-broken' : 'solar:upload-minimalistic-broken'}
              className={`fs-40 mb-2 ${file ? 'text-success' : isDragActive ? 'text-primary' : 'text-muted'}`}
            />
            <div className="fs-14 fw-semibold text-body text-break mb-1 px-3">
              {file ? file.name : 'Click to select or drag & drop file'}
            </div>
            {file ? (
              <div className="fs-12 text-success fw-medium mb-1">
                {(file.size / 1024).toFixed(1)} KB
              </div>
            ) : (
              <div className="fs-12 text-muted">Supports {allowedExtensions.map(ext => `.${ext}`).join(', ')}</div>
            )}
            <input
              id="bulk-file-input"
              ref={fileInputRef}
              type="file"
              className="d-none"
              accept={accept}
              onChange={handleFileChange}
            />
          </div>
        </div>
      </div>
    </AppModal>
  )
}

export default BulkUploadModal
