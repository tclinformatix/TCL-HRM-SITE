'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Button } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const isImageFile = (file) => {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    const name = typeof file === 'string' ? file : (file.name || file.document || file.file || file.url || '');
    return /\.(png|jpe?g|gif|webp|svg|bmp|ico|jfif)$/i.test(name);
};

export const isPdfFile = (file) => {
    if (!file) return false;
    if (file.type === 'application/pdf') return true;
    const name = typeof file === 'string' ? file : (file.name || file.document || file.file || file.url || '');
    return /\.pdf$/i.test(name);
};

export const formatFileSize = (bytes) => {
    if (typeof bytes !== 'number' || isNaN(bytes)) return '';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

export const getFileDetails = (file, index = 0) => {
    let name = `Document #${index + 1}`;
    let sizeStr = '';
    let url = '';

    if (file instanceof File || file instanceof Blob) {
        name = file.name || `Document #${index + 1}`;
        sizeStr = formatFileSize(file.size);
    } else if (typeof file === 'string') {
        url = file;
        try {
            const parts = file.split('/');
            name = decodeURIComponent(parts[parts.length - 1].split('?')[0]) || `Document #${index + 1}`;
        } catch {
            name = `Document #${index + 1}`;
        }
    } else if (file && typeof file === 'object') {
        url = file.url || file.file || file.document || '';
        name = file.name || '';
        if (!name && url) {
            try {
                const parts = url.split('/');
                name = decodeURIComponent(parts[parts.length - 1].split('?')[0]) || `Document #${index + 1}`;
            } catch {
                name = `Document #${index + 1}`;
            }
        }
        if (!name) name = `Document #${index + 1}`;
        if (typeof file.size === 'number') {
            sizeStr = formatFileSize(file.size);
        }
    }

    return { name, sizeStr, url, isImage: isImageFile(file), isPdf: isPdfFile(file) };
};

export const FilePreviewModal = ({
    show,
    file,
    onHide,
}) => {
    const [previewUrl, setPreviewUrl] = useState('');
    const { name: fileName, sizeStr: fileSizeStr, isImage, isPdf } = useMemo(() => getFileDetails(file), [file]);

    useEffect(() => {
        if (!show || !file) {
            setPreviewUrl('');
            return;
        }

        if (file instanceof File || file instanceof Blob) {
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            return () => {
                URL.revokeObjectURL(url);
            };
        } else if (typeof file === 'string') {
            setPreviewUrl(file);
        } else if (file.url || file.file || file.document) {
            setPreviewUrl(file.url || file.file || file.document);
        }
    }, [show, file]);

    if (!file) return null;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            size="lg"
            className="file-preview-modal"
            headerClassName="border-0 pb-1"
            bodyClassName="pt-2 pb-3 text-center bg-light rounded-bottom"
            footerClassName="border-0 pt-1 d-flex justify-content-between"
            titleClassName="fs-15 fw-semibold text-truncate pe-3 d-flex align-items-center gap-2"
            title={
                <>
                    <IconifyIcon
                        icon={isImage ? 'solar:gallery-bold' : isPdf ? 'solar:file-text-bold' : 'solar:document-text-bold'}
                        className={isImage ? 'text-primary fs-18' : isPdf ? 'text-danger fs-18' : 'text-primary fs-18'}
                    />
                    <span className="text-truncate">{fileName}</span>
                    {fileSizeStr && <span className="text-muted fs-12 fw-normal">({fileSizeStr})</span>}
                </>
            }
            footer={
                <>
                    {previewUrl ? (
                        <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => window.open(previewUrl, '_blank', 'noopener,noreferrer')}
                            className="d-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:square-top-down-broken" className="fs-15" />
                            Open in New Tab
                        </Button>
                    ) : <div />}
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={onHide}
                    >
                        Close
                    </Button>
                </>
            }
        >
                {isImage && previewUrl ? (
                    <div
                        className="d-flex justify-content-center align-items-center bg-dark rounded p-2 overflow-auto"
                        style={{ maxHeight: '72vh', minHeight: '200px' }}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={previewUrl}
                            alt={fileName}
                            className="img-fluid rounded"
                            style={{
                                maxHeight: '68vh',
                                maxWidth: '100%',
                                objectFit: 'contain',
                                boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                            }}
                        />
                    </div>
                ) : isPdf && previewUrl ? (
                    <div className="w-100" style={{ height: '70vh' }}>
                        <iframe
                            src={previewUrl}
                            title={fileName}
                            className="w-100 h-100 border-0 rounded"
                        />
                    </div>
                ) : (
                    <div className="py-5 text-center">
                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-2" />
                        <p className="text-muted fs-13 mb-0">Preview not directly available for this format.</p>
                        {previewUrl && (
                            <a
                                href={previewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-primary mt-3"
                            >
                                Open / Download Document
                            </a>
                        )}
                    </div>
                )}
        </AppModal>
    );
};

export const FileAttachmentItem = ({
    file,
    index,
    onRemove,
    onPreview,
    disabled = false,
    badgeText = '',
    badgeVariant = 'secondary',
}) => {
    const isImage = isImageFile(file);
    const isPdf = isPdfFile(file);

    const [localUrl, setLocalUrl] = useState('');

    useEffect(() => {
        if (!file) return;
        if (file instanceof File || file instanceof Blob) {
            const url = URL.createObjectURL(file);
            setLocalUrl(url);
            return () => {
                URL.revokeObjectURL(url);
            };
        } else if (typeof file === 'string') {
            setLocalUrl(file);
        } else if (file.url || file.file || file.document) {
            setLocalUrl(file.url || file.file || file.document);
        }
    }, [file]);

    const { name: fileName, sizeStr: fileSizeStr } = useMemo(() => getFileDetails(file, index), [file, index]);

    const [internalShowPreview, setInternalShowPreview] = useState(false);

    const handleCardClick = () => {
        if (onPreview) {
            onPreview(file);
        } else {
            setInternalShowPreview(true);
        }
    };

    return (
        <>
            <div
                role="button"
                tabIndex={0}
                onClick={handleCardClick}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCardClick();
                    }
                }}
                className="d-flex align-items-center justify-content-between p-2 rounded-2 bg-light border border-light-subtle transition-all"
                style={{
                    cursor: 'pointer',
                    transition: 'all 0.18s ease-in-out',
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                    e.currentTarget.style.borderColor = '#cbd5e1';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '';
                    e.currentTarget.style.borderColor = '';
                }}
                title="Click to view file preview"
            >
                <div className="d-flex align-items-center gap-2 text-truncate me-2 flex-grow-1">
                    {/* Thumbnail or File Icon */}
                    {isImage && localUrl ? (
                        <div
                            className="position-relative rounded border overflow-hidden flex-shrink-0 bg-white"
                            style={{
                                width: '38px',
                                height: '38px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={localUrl}
                                alt={fileName}
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                }}
                            />
                        </div>
                    ) : isPdf ? (
                        <div
                            className="rounded flex-shrink-0 d-flex align-items-center justify-content-center bg-danger-subtle text-danger"
                            style={{ width: '38px', height: '38px' }}
                        >
                            <IconifyIcon icon="solar:file-text-bold" className="fs-20" />
                        </div>
                    ) : (
                        <div
                            className="rounded flex-shrink-0 d-flex align-items-center justify-content-center bg-primary-subtle text-primary"
                            style={{ width: '38px', height: '38px' }}
                        >
                            <IconifyIcon icon="solar:document-text-broken" className="fs-20" />
                        </div>
                    )}

                    {/* File Information */}
                    <div className="text-truncate">
                        <div className="fw-medium text-dark text-truncate fs-12 d-flex align-items-center gap-1">
                            <span>{fileName}</span>
                            {badgeText && (
                                <span className={`badge bg-${badgeVariant}-subtle text-${badgeVariant} fs-10 px-1 py-0.5 ms-1`}>
                                    {badgeText}
                                </span>
                            )}
                        </div>
                        <div className="text-muted fs-11">
                            {fileSizeStr ? fileSizeStr : isImage ? 'Image' : isPdf ? 'PDF' : 'Document'}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary border-0 p-1 rounded-circle d-flex align-items-center justify-content-center text-muted hover-primary"
                        style={{ width: '28px', height: '28px' }}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleCardClick();
                        }}
                        title="Preview file"
                    >
                        <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                    </button>

                    {onRemove && (
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-danger border-0 p-1 rounded-circle d-flex align-items-center justify-content-center"
                            style={{ width: '28px', height: '28px' }}
                            onClick={(e) => {
                                e.stopPropagation();
                                onRemove(index);
                            }}
                            disabled={disabled}
                            title="Remove file"
                        >
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                        </button>
                    )}
                </div>
            </div>

            {/* Fallback internal modal if onPreview is not handled by parent */}
            {!onPreview && internalShowPreview && (
                <FilePreviewModal
                    show={internalShowPreview}
                    file={file}
                    onHide={() => setInternalShowPreview(false)}
                />
            )}
        </>
    );
};

const FileAttachmentList = ({
    files = [],
    onRemove,
    onPreview,
    disabled = false,
    emptyMessage = '',
    badgeText = '',
    badgeVariant = 'secondary',
    className = '',
}) => {
    if (!files || files.length === 0) {
        if (emptyMessage) {
            return <div className="text-muted fs-12 fst-italic py-1">{emptyMessage}</div>;
        }
        return null;
    }

    return (
        <div className={`d-flex flex-column gap-2 ${className}`}>
            {files.map((file, idx) => (
                <FileAttachmentItem
                    key={file?.id ?? (file instanceof File ? `${file.name}-${file.size}-${idx}` : idx)}
                    file={file}
                    index={idx}
                    onRemove={onRemove}
                    onPreview={onPreview}
                    disabled={disabled}
                    badgeText={badgeText}
                    badgeVariant={badgeVariant}
                />
            ))}
        </div>
    );
};

export default FileAttachmentList;
