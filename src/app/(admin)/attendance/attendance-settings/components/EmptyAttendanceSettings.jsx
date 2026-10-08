'use client';

import React, { useState } from 'react';
import { Card, CardBody } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

const EmptyAttendanceSettings = ({ canCreate = false, onCreateClick }) => {
    const [cardHovered, setCardHovered] = useState(false);

    return (
        <div className="d-flex justify-content-center my-5">
            <Card
                className="border-0 text-center py-5 card-glass"
                onMouseEnter={() => setCardHovered(true)}
                onMouseLeave={() => setCardHovered(false)}
                style={{
                    maxWidth: '600px',
                    borderRadius: '20px',
                    transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                    transform: cardHovered ? 'translateY(-6px)' : 'none',
                    boxShadow: cardHovered
                        ? '0 25px 50px -12px rgba(96, 75, 235, 0.18), 0 1px 4px rgba(0, 0, 0, 0.04)'
                        : '0 10px 30px -10px rgba(96, 75, 235, 0.1), 0 1px 3px rgba(0, 0, 0, 0.05)',
                    border: '1px solid rgba(96, 75, 235, 0.08)',
                }}
            >
                <CardBody className="py-4 px-5">
                    <div
                        className="d-flex align-items-center justify-content-center mx-auto mb-4"
                        style={{
                            width: '84px',
                            height: '84px',
                            borderRadius: '26px',
                            background: cardHovered
                                ? 'linear-gradient(135deg, rgba(96, 75, 235, 0.25) 0%, rgba(96, 75, 235, 0.08) 100%)'
                                : 'linear-gradient(135deg, rgba(96, 75, 235, 0.15) 0%, rgba(96, 75, 235, 0.05) 100%)',
                            color: 'var(--bs-primary, #604beb)',
                            border: cardHovered ? '1px solid rgba(96, 75, 235, 0.3)' : '1px solid rgba(96, 75, 235, 0.15)',
                            transition: 'all 0.4s ease-in-out',
                            transform: cardHovered ? 'rotate(15deg) scale(1.05)' : 'none',
                        }}
                    >
                        <IconifyIcon icon="solar:settings-bold-duotone" style={{ fontSize: '44px' }} />
                    </div>
                    <h3 className="fw-bold mb-3 text-dark">Initialize Attendance Settings</h3>
                    <p className="text-muted fs-14 line-height-base mb-4 mx-auto" style={{ maxWidth: '485px' }}>
                        Attendance rules, tracking methods, working days, and automatic locking options have not been configured for this company yet. Set them up now to enable workshifts and attendance tracking.
                    </p>
                    {canCreate && (
                        <AppButton
                            variant="primary"
                            {...guideAnchor('attendance-settings.empty.create')}
                            icon="ri:add-circle-line"
                            onClick={onCreateClick}
                            className="px-4 py-2 shadow-sm fs-14 fw-semibold"
                            style={{ borderRadius: '10px' }}
                        >
                            Configure Attendance Settings
                        </AppButton>
                    )}
                </CardBody>
            </Card>
        </div>
    );
};

export default EmptyAttendanceSettings;
