'use client';

import React, { useRef } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import Image from 'next/image';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ASSET_SPECS = [
    {
        key: 'logo',
        title: 'Main Logo',
        badge: '1080 × 1080',
        subtitle: 'Standard group logo (PNG, JPG, SVG)',
        accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
    },
    {
        key: 'big_logo',
        title: 'Big Banner Logo',
        badge: '2048 × 2048',
        subtitle: 'High-res banner mark (PNG, JPG, SVG)',
        accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
    },
    {
        key: 'small_logo',
        title: 'Small Logo / Icon',
        badge: '180 × 180',
        subtitle: 'Compact thumbnail icon (PNG, JPG, SVG)',
        accept: 'image/png, image/jpeg, image/svg+xml, image/webp',
    },
    {
        key: 'favicon',
        title: 'Favicon',
        badge: '32 × 32',
        subtitle: 'Browser tab icon (.ico, .png, .svg)',
        accept: '.ico,image/x-icon,image/png,image/svg+xml',
    },
];

const AssetField = ({ spec, previewUrl, onFileChange, onRemoveFile }) => {
    const inputRef = useRef(null);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            onFileChange(spec.key, file);
        }
    };

    const handleRemove = () => {
        if (inputRef.current) inputRef.current.value = '';
        onRemoveFile(spec.key);
    };

    return (
        <Col xs={12} md={6}>
            <Form.Group className="mb-1">
                <Form.Label className="fs-12 fw-semibold text-dark mb-1 d-flex align-items-center justify-content-between">
                    <span>{spec.title}</span>
                    <span className="text-muted font-monospace fs-10">{spec.badge}</span>
                </Form.Label>
                <div className="d-flex align-items-center gap-2">
                    {previewUrl && (
                        <div
                            className="border rounded bg-white d-flex align-items-center justify-content-center p-1 flex-shrink-0 overflow-hidden shadow-sm"
                            style={{ width: 36, height: 36 }}
                            title="Current preview"
                        >
                            <Image
                                src={previewUrl}
                                alt={spec.title}
                                width={34}
                                height={34}
                                className="w-100 h-100 object-fit-contain"
                                unoptimized
                            />
                        </div>
                    )}
                    <Form.Control
                        ref={inputRef}
                        type="file"
                        size="sm"
                        accept={spec.accept}
                        onChange={handleFileChange}
                    />
                    {previewUrl && (
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-danger p-1 d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ height: 31, width: 31 }}
                            onClick={handleRemove}
                            title={`Remove ${spec.title}`}
                        >
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-14" />
                        </button>
                    )}
                </div>
                <Form.Text className="text-muted fs-11 mt-0.5 d-block">
                    {spec.subtitle}
                </Form.Text>
            </Form.Group>
        </Col>
    );
};

export default function BrandAssetUploadGrid({
    previews = {},
    onFileChange,
    onRemoveFile,
}) {
    return (
        <div className="border-top pt-3 mt-1">
            <div className="d-flex align-items-center gap-2 mb-3">
                <IconifyIcon icon="solar:gallery-wide-broken" className="fs-18 text-primary" />
                <div>
                    <h6 className="fs-13 fw-semibold text-dark mb-0">Brand & Visual Assets</h6>
                    <span className="fs-11 text-muted">Upload company group logos, banners, and favicon icon files</span>
                </div>
            </div>

            <Row className="g-3">
                {ASSET_SPECS.map((spec) => (
                    <AssetField
                        key={spec.key}
                        spec={spec}
                        previewUrl={previews[spec.key]}
                        onFileChange={onFileChange}
                        onRemoveFile={onRemoveFile}
                    />
                ))}
            </Row>
        </div>
    );
}
