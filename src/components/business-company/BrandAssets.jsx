'use client';

import React, { useRef, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import Image from 'next/image';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { DetailsCard } from '@/core';

/**
 * Standard brand asset slot specifications shared between Company and Company Group.
 */
export const GROUP_BRAND_ASSET_SPECS = [
  {
    key: 'logo',
    urlKey: 'logo_url',
    title: 'Main Logo',
    badge: '1080×1080',
    dimensions: '1080 × 1080',
    subtitle: 'Primary corporate logo',
    icon: 'solar:gallery-wide-bold-duotone',
    accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
  },
  {
    key: 'big_logo',
    urlKey: 'big_logo_url',
    title: 'Banner Logo',
    badge: '2048×2048',
    dimensions: '2048 × 2048',
    subtitle: 'High-res widescreen banner',
    icon: 'solar:tv-bold-duotone',
    accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
  },
  {
    key: 'small_logo',
    urlKey: 'small_logo_url',
    title: 'Small Icon',
    badge: '180×180',
    dimensions: '180 × 180',
    subtitle: 'Square thumbnail & icon',
    icon: 'solar:widget-2-bold-duotone',
    accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
  },
  {
    key: 'favicon',
    urlKey: 'favicon_url',
    title: 'Favicon',
    badge: '32×32',
    dimensions: '32 × 32 (.ico)',
    subtitle: 'Browser tab shortcut icon',
    icon: 'solar:global-bold-duotone',
    accept: '.ico,image/x-icon,image/png,image/svg+xml',
  },
];

export const COMPANY_BRAND_ASSET_SPECS = [
  ...GROUP_BRAND_ASSET_SPECS.slice(0, 3),
  {
    key: 'monochrome_logo',
    urlKey: 'monochrome_logo_url',
    title: 'Monochrome',
    badge: '1080×1080',
    dimensions: '1080 × 1080',
    subtitle: 'Single-color mark for print',
    icon: 'solar:pallete-2-bold-duotone',
    accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
  },
  GROUP_BRAND_ASSET_SPECS[3],
];

/**
 * Convert plain payload objects (supporting File & Array values) to multipart FormData.
 * When `clearEmpty` is true (updates), blank strings are appended so optional fields can clear.
 */
export function buildMultipartFormData(data, { clearEmpty = false } = {}) {
  if (typeof FormData !== 'undefined' && data instanceof FormData) return data;
  const formData = new FormData();
  Object.entries(data || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (typeof File !== 'undefined' && (value instanceof File || value instanceof Blob)) {
      formData.append(key, value);
    } else if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          formData.append(
            key,
            typeof item === 'object' ? String(item.id ?? item.value ?? '') : String(item)
          );
        }
      });
    } else if (typeof value === 'boolean' || typeof value === 'number') {
      formData.append(key, String(value));
    } else if (typeof value === 'string') {
      if (value.trim() !== '' || clearEmpty) {
        formData.append(key, value.trim());
      }
    }
  });
  return formData;
}

const UploadAssetTile = ({ spec, previewUrl, onFileChange, onRemoveFile }) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const isUploaded = Boolean(previewUrl);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileChange(spec.key, file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileChange(spec.key, file);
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

      <div className="text-center mb-1">
        <div className="fs-12 fw-semibold text-body text-truncate" title={spec.title}>
          {spec.title}
        </div>
        <div className="fs-10 text-muted font-monospace opacity-75">{spec.badge}</div>
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isDragging) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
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
          isDragging ? 'border border-primary' : isUploaded ? 'border' : 'border border-dashed'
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
              <span className="fs-10 fw-medium" style={{ color: '#ffffff' }}>
                Change
              </span>
            </div>
          </>
        ) : (
          <div className="d-flex flex-column align-items-center justify-content-center py-2 px-1 text-center">
            <IconifyIcon icon={spec.icon} className="fs-20 text-muted mb-1 opacity-75" />
            <span className="fs-11 text-muted fw-medium">Upload</span>
          </div>
        )}
      </div>
    </div>
  );
};

export function SharedBrandAssetUploadGrid({
  specs = GROUP_BRAND_ASSET_SPECS,
  previews = {},
  onFileChange,
  onRemoveFile,
  rowClassName,
}) {
  const defaultRowClass =
    specs.length === 5 ? 'row-cols-2 row-cols-sm-3 row-cols-md-5 g-2' : 'g-2.5';

  return (
    <div className="pt-2">
      <div className="d-flex align-items-center justify-content-between mb-2 pb-1 border-bottom">
        <div className="d-flex align-items-center gap-1.5">
          <IconifyIcon icon="solar:gallery-wide-bold-duotone" className="fs-16 text-primary" />
          <h6 className="fs-12 fw-semibold text-body mb-0">Brand &amp; Visual Assets</h6>
        </div>
        <span className="fs-11 text-muted">PNG, JPG, SVG, ICO</span>
      </div>

      <Row className={rowClassName || defaultRowClass}>
        {specs.map((spec) =>
          specs.length === 5 ? (
            <Col key={spec.key}>
              <UploadAssetTile
                spec={spec}
                previewUrl={previews[spec.key]}
                onFileChange={onFileChange}
                onRemoveFile={onRemoveFile}
              />
            </Col>
          ) : (
            <Col key={spec.key} xs={6} sm={3}>
              <UploadAssetTile
                spec={spec}
                previewUrl={previews[spec.key]}
                onFileChange={onFileChange}
                onRemoveFile={onRemoveFile}
              />
            </Col>
          )
        )}
      </Row>
    </div>
  );
}

const DisplayAssetCard = ({ title, url, dimensions, subtitle, icon, onViewImage }) => {
  const isUploaded = Boolean(url);

  return (
    <Col xs={12} sm={6} md={4} lg className="mb-2">
      <div
        className="card h-100 border shadow-none transition-all position-relative overflow-hidden group"
        style={{
          borderRadius: '12px',
          borderColor: 'var(--bs-border-color-translucent)',
          background: isUploaded
            ? 'linear-gradient(180deg, rgba(var(--bs-primary-rgb), 0.03) 0%, rgba(var(--bs-body-bg-rgb), 0.6) 100%)'
            : 'var(--bs-tertiary-bg-subtle, rgba(0,0,0,0.02))',
        }}
      >
        <div className="card-body p-3 d-flex flex-column justify-content-between">
          <div className="mb-2">
            <div className="d-flex align-items-start justify-content-between gap-1">
              <span className="fs-12 fw-bold text-body text-truncate" title={title}>
                {title}
              </span>
              {dimensions && (
                <span
                  className="badge font-monospace fs-10 fw-medium px-2 py-0.5 rounded-pill"
                  style={{
                    backgroundColor: 'var(--bs-secondary-bg)',
                    color: 'var(--bs-secondary-color)',
                    border: '1px solid var(--bs-border-color)',
                    letterSpacing: '0.2px',
                  }}
                >
                  {dimensions}
                </span>
              )}
            </div>
            {subtitle && (
              <div className="fs-11 text-muted text-truncate mt-0.5" title={subtitle}>
                {subtitle}
              </div>
            )}
          </div>

          <div
            className="rounded-3 border d-flex align-items-center justify-content-center p-2 position-relative overflow-hidden my-2"
            style={{
              height: 120,
              backgroundColor: 'var(--bs-tertiary-bg, rgba(255, 255, 255, 0.03))',
              borderColor: isUploaded
                ? 'var(--bs-border-color)'
                : 'var(--bs-border-color-translucent)',
              backgroundImage: isUploaded
                ? 'radial-gradient(var(--bs-border-color, rgba(255,255,255,0.15)) 1px, transparent 1px)'
                : 'none',
              backgroundSize: '8px 8px',
              cursor: isUploaded ? 'pointer' : 'default',
            }}
            onClick={() => isUploaded && onViewImage?.({ url, title })}
          >
            {isUploaded ? (
              <>
                <Image
                  src={url}
                  alt={title}
                  width={160}
                  height={90}
                  className="object-fit-contain w-100 h-100 position-relative"
                  style={{ zIndex: 1 }}
                  unoptimized
                />
                <div
                  className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white transition-all"
                  style={{
                    backgroundColor: 'rgba(15, 23, 42, 0.72)',
                    backdropFilter: 'blur(3px)',
                    opacity: 0,
                    zIndex: 2,
                    transition: 'opacity 0.2s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
                >
                  <div className="bg-primary rounded-circle p-2 d-flex align-items-center justify-content-center shadow mb-1">
                    <IconifyIcon
                      icon="solar:maximize-square-minimalistic-bold"
                      className="fs-16 text-white"
                    />
                  </div>
                  <span className="fs-11 fw-semibold tracking-wide">View Full Size</span>
                </div>
              </>
            ) : (
              <div className="text-center py-2">
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center mb-1.5"
                  style={{
                    width: 38,
                    height: 38,
                    backgroundColor: 'rgba(var(--bs-secondary-rgb), 0.08)',
                  }}
                >
                  <IconifyIcon icon={icon} className="fs-20 text-muted opacity-75" />
                </div>
                <div className="fs-11 text-muted fw-medium">No asset uploaded</div>
              </div>
            )}
          </div>

          <div className="d-flex align-items-center justify-content-between pt-2 mt-auto border-top">
            {isUploaded ? (
              <span className="badge bg-success-subtle text-success border border-success-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
                Active Asset
              </span>
            ) : (
              <>
                <span className="badge bg-secondary-subtle text-muted border border-secondary-subtle fs-11 fw-normal px-2 py-0.5 rounded-pill">
                  Not Set
                </span>
                <span className="fs-11 text-muted opacity-50">—</span>
              </>
            )}
          </div>
        </div>
      </div>
    </Col>
  );
};

export function BrandAssetsGalleryCard({
  record,
  specs = COMPANY_BRAND_ASSET_SPECS,
  title = 'Brand & Visual Assets',
}) {
  const [previewImage, setPreviewImage] = useState(null);

  return (
    <>
      <DetailsCard title={title} titleIcon="solar:gallery-wide-broken">
        <Row className="g-3 w-100">
          {specs.map((spec) => (
            <DisplayAssetCard
              key={spec.key}
              title={spec.title}
              url={record?.[spec.urlKey] || record?.[spec.key]}
              dimensions={spec.dimensions}
              subtitle={spec.subtitle}
              icon={spec.icon}
              onViewImage={setPreviewImage}
            />
          ))}
        </Row>
      </DetailsCard>

      <AppModal
        show={Boolean(previewImage)}
        onHide={() => setPreviewImage(null)}
        size="lg"
        backdrop={true}
        showFooter={false}
        headerClassName="border-0 pb-1"
        bodyClassName="p-3 text-center d-flex align-items-center justify-content-center bg-body-tertiary rounded-bottom"
        bodyStyle={{ minHeight: '300px' }}
        titleClassName="fs-15 fw-semibold d-flex align-items-center gap-2"
        title={
          <>
            <IconifyIcon icon="solar:gallery-wide-broken" className="text-primary fs-18" />
            <span>{previewImage?.title || 'Asset Preview'}</span>
          </>
        }
      >
        {previewImage?.url && (
          <Image
            src={previewImage.url}
            alt={previewImage.title || 'Preview'}
            width={800}
            height={600}
            className="img-fluid rounded object-fit-contain"
            style={{ maxHeight: '70vh', width: 'auto' }}
            unoptimized
          />
        )}
      </AppModal>
    </>
  );
}
