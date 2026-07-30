'use client'

/**
 * Drag-and-drop file picker for bulk uploads.
 *
 * The first real dropzone in the app — `react-dropzone` has been in package.json
 * since forever and imported nowhere; the existing bulk modals fake it with a
 * click-only div. Accepted extensions come from the chosen format, so a user who
 * downloaded the CSV template cannot silently upload it to the Excel endpoint.
 */
import { useCallback, useMemo } from 'react'
import { useDropzone } from 'react-dropzone'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MAX_BYTES = 25 * 1024 * 1024

const humanSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const BulkUploadDropzone = ({
  accept = '.xlsx',
  file,
  onFileChange,
  disabled = false,
  hint = '',
}) => {
  const acceptMap = useMemo(() => {
    // react-dropzone wants { mime: [ext] }; the extension list is what actually
    // filters here, and the server re-checks it anyway.
    const extensions = accept.split(',').map((part) => part.trim()).filter(Boolean)
    return extensions.length ? { 'application/octet-stream': extensions } : undefined
  }, [accept])

  const onDrop = useCallback((accepted) => {
    if (accepted?.length) onFileChange(accepted[0])
  }, [onFileChange])

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept: acceptMap,
    maxFiles: 1,
    maxSize: MAX_BYTES,
    disabled,
    multiple: false,
  })

  const rejection = fileRejections?.[0]?.errors?.[0]

  if (file) {
    return (
      <div className="d-flex align-items-center gap-2 border rounded-3 p-3 bg-light-subtle">
        <IconifyIcon icon="solar:file-check-broken" className="fs-32 text-success" />
        <div className="flex-grow-1 min-w-0">
          <div className="fw-semibold text-truncate">{file.name}</div>
          <div className="text-muted fs-12">{humanSize(file.size)}</div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-link text-danger text-decoration-none"
          onClick={() => onFileChange(null)}
          disabled={disabled}
        >
          <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
        </button>
      </div>
    )
  }

  return (
    <>
      <div
        {...getRootProps()}
        className={`border border-2 border-dashed rounded-3 p-4 text-center ${
          disabled ? 'opacity-50' : 'cursor-pointer'
        } ${isDragActive ? 'border-primary bg-soft-primary' : 'border-light'}`}
      >
        <input {...getInputProps()} />
        <IconifyIcon
          icon="solar:cloud-upload-broken"
          className={`fs-40 ${isDragActive ? 'text-primary' : 'text-muted'}`}
        />
        <div className="fw-semibold mt-2">
          {isDragActive ? 'Drop the file here' : 'Drag your filled-in file here, or click to browse'}
        </div>
        <div className="text-muted fs-12 mt-1">
          {accept} · up to {humanSize(MAX_BYTES)}
        </div>
        {hint ? <div className="text-muted fs-12 mt-1">{hint}</div> : null}
      </div>
      {rejection ? (
        <div className="text-danger fs-12 mt-2">
          {rejection.code === 'file-too-large'
            ? `That file is larger than ${humanSize(MAX_BYTES)}. Please split it up.`
            : rejection.code === 'file-invalid-type'
              ? `That is not a ${accept} file.`
              : rejection.message}
        </div>
      ) : null}
    </>
  )
}

export default BulkUploadDropzone
