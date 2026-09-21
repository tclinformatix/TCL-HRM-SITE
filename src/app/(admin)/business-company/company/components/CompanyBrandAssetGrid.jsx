'use client';

import React, { useRef, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import Image from 'next/image';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const COMPANY_ASSET_SPECS = [
    {
        key: 'logo',
        title: 'Main Logo',
        badge: '1080×1080',
        icon: 'solar:gallery-wide-bold-duotone',
        accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
    },
    {
        key: 'big_logo',
        title: 'Banner Logo',
        badge: '2048×2048',
        icon: 'solar:tv-bold-duotone',
        accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
    },
    {
        key: 'small_logo',
        title: 'Small Icon',
        badge: '180×180',
        icon: 'solar:widget-2-bold-duotone',
        accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
    },
    {
        key: 'monochrome_logo',
        title: 'Monochrome',
        badge: '1080×1080',
        icon: 'solar:pallete-2-bold-duotone',
        accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
    },
    {
        key: 'favicon',
        title: 'Favicon',
        badge: '32×32',
        icon: 'solar:global-bold-duotone',
        accept: '.ico,image/x-icon,image/png,image/svg+xml',
    },
];

const AssetTile = ({ spec, previewUrl, onFileChange, onRemoveFile }) => {
    const inputRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const isUploaded = Boolean(previewUrl);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            onFileChange(spec.key, file);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isDragging) setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            onFileChange(spec.key, file);
        }
    };

    const handleRemove = (e) => {
        e.stopPropagation();
        if (inputRef.current) inputRef.current.value = '';
        onRemoveFile(spec.key);
    };

    return (
        <div className="d-flex flex-column h-100">
            <input
                ref={inputRef}
                type="file"
                accept={spec.accept}
                onChange={handleFileChange}
                className="d-none"
            />

            {/* Label & Dimension */}
            <div className="text-center mb-1">
                <div className="fs-12 fw-semibold text-body text-truncate" title={spec.title}>
                    {spec.title}
                </div>
                <div className="fs-10 text-muted font-monospace opacity-75">
                    {spec.badge}
                </div>
            </div>

            {/* Dropzone / Preview Area */}
            <div
                onClick={() => inputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        inputRef.current?.click();
                    }
                }}
                className={`position-relative rounded-3 d-flex flex-column align-items-center justify-content-center cursor-pointer transition-all overflow-hidden flex-grow-1 ${
                    isDragging
                        ? 'border border-primary'
                        : isUploaded
                        ? 'border'
                        : 'border border-dashed'
                }`}
                style={{
                    height: '90px',
                    backgroundColor: isDragging
                        ? 'rgba(var(--bs-primary-rgb), 0.12)'
                        : 'var(--bs-tertiary-bg, rgba(255, 255, 255, 0.03))',
                    borderColor: isDragging
                        ? 'var(--bs-primary)'
                        : isUploaded
                        ? 'var(--bs-border-color)'
                        : 'var(--bs-border-color-translucent, rgba(255,255,255,0.15))',
                    backgroundImage: isUploaded
                        ? 'radial-gradient(var(--bs-border-color, rgba(255,255,255,0.15)) 1px, transparent 1px)'
                        : 'none',
                    backgroundSize: '8px 8px',
                    transition: 'all 0.15s ease-in-out',
                }}
            >
                {isUploaded ? (
                    <>
                        <div className="w-100 h-100 p-2 d-flex align-items-center justify-content-center">
                            <Image
                                src={previewUrl}
                                alt={spec.title}
                                width={80}
                                height={60}
                                className="object-fit-contain w-100 h-100"
                                unoptimized
                            />
                        </div>

                        {/* Top-Right Remove Button */}
                        <button
                            type="button"
                            onClick={handleRemove}
                            className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1 p-0 rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                            style={{
                                width: '20px',
                                height: '20px',
                                zIndex: 5,
                                fontSize: '11px',
                                lineHeight: 1,
                            }}
                            title="Remove image"
                        >
                            <IconifyIcon icon="solar:close-circle-bold" className="fs-14" />
                        </button>

                        {/* Hover Overlay for Replace */}
                        <div
                            className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white"
                            style={{
                                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                backdropFilter: 'blur(2px)',
                                opacity: 0,
                                zIndex: 3,
                                transition: 'opacity 0.2s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                            onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
                        >
                            <IconifyIcon icon="solar:restart-broken" className="fs-16 mb-0.5" style={{ color: '#ffffff' }} />
                            <span className="fs-10 fw-medium" style={{ color: '#ffffff' }}>Change</span>
                        </div>
                    </>
                ) : (
                    <div className="d-flex flex-column align-items-center justify-content-center py-2 px-1 text-center">
                        <IconifyIcon
                            icon={spec.icon}
                            className="fs-20 text-muted mb-1 opacity-75"
                        />
                        <span className="fs-11 text-muted fw-medium">Upload</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default function CompanyBrandAssetGrid({
    previews = {},
    onFileChange,
    onRemoveFile,
}) {
    return (
        <div className="pt-2">
            <div className="d-flex align-items-center justify-content-between mb-2 pb-1 border-bottom border-light-subtle">
                <div className="d-flex align-items-center gap-1.5">
                    <IconifyIcon icon="solar:gallery-wide-bold-duotone" className="fs-16 text-primary" />
                    <h6 className="fs-12 fw-semibold text-body mb-0">Brand & Visual Assets</h6>
                </div>
                <span className="fs-11 text-muted">PNG, JPG, SVG, ICO</span>
            </div>

            <Row className="row-cols-2 row-cols-sm-3 row-cols-md-5 g-2">
                {COMPANY_ASSET_SPECS.map((spec) => (
                    <Col key={spec.key}>
                        <AssetTile
                            spec={spec}
                            previewUrl={previews[spec.key]}
                            onFileChange={onFileChange}
                            onRemoveFile={onRemoveFile}
                        />
                    </Col>
                ))}
            </Row>
        </div>
    );
}


