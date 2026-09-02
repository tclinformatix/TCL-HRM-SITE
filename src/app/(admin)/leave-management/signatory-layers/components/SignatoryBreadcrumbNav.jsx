'use client';

import React from 'react';
import { Card, CardBody, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

/**
 * SignatoryBreadcrumbNav
 * Renders an interactive stepper and breadcrumb bar for the multi-stage drill-down:
 * 1. Company -> 2. Location -> 3. Leave Policy -> 4. Signatory Layers Table
 */
const SignatoryBreadcrumbNav = ({
    currentStep = 1,
    companyName = '',
    locationName = '',
    policyName = '',
    onStepSelect,
    onBack,
}) => {
    const steps = [
        {
            step: 1,
            label: 'Company',
            value: companyName,
            icon: 'solar:buildings-3-broken',
            fallback: 'Select Company',
        },
        {
            step: 2,
            label: 'Location',
            value: locationName,
            icon: 'solar:point-on-map-broken',
            fallback: 'Select Location',
        },
        {
            step: 3,
            label: 'Leave Policy',
            value: policyName,
            icon: 'solar:document-text-broken',
            fallback: 'Select Policy',
        },
        {
            step: 4,
            label: 'Signatory Layers',
            value: policyName ? `${policyName} Layers` : '',
            icon: 'solar:layers-minimalistic-broken',
            fallback: 'Layers Table',
        },
    ];

    return (
        <Card className="border shadow-sm mb-4 bg-card">
            <CardBody className="py-2.5 px-3 px-sm-3.5">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                    {/* Left: Back button + Breadcrumb steps */}
                    <div className="d-flex flex-wrap align-items-center gap-3">
                        {currentStep > 1 && (
                            <AppButton
                                variant="outline-secondary"
                                size="sm"
                                onClick={onBack}
                                className="d-inline-flex align-items-center gap-1.5 py-1.5 px-3 rounded-pill fw-medium border-light-subtle me-2"
                                title="Go back to previous step"
                            >
                                <IconifyIcon icon="solar:arrow-left-broken" className="fs-15" />
                                <span className="fs-12">Back</span>
                            </AppButton>
                        )}

                        <nav aria-label="breadcrumb" className="d-flex flex-wrap align-items-center gap-2">
                            {steps.map((item, idx) => {
                                const isCompleted = item.step < currentStep;
                                const isCurrent = item.step === currentStep;
                                const isClickable = isCompleted;

                                let pillClass = 'step-pill-inactive';
                                if (isCurrent) {
                                    pillClass = 'step-pill-active';
                                } else if (isCompleted) {
                                    pillClass = 'step-pill-completed';
                                }

                                return (
                                    <React.Fragment key={item.step}>
                                        {idx > 0 && (
                                            <IconifyIcon
                                                icon="solar:alt-arrow-right-broken"
                                                className="text-muted fs-14 opacity-50 mx-0.5"
                                            />
                                        )}

                                        <div
                                            onClick={() => isClickable && onStepSelect(item.step)}
                                            className={`step-pill d-inline-flex align-items-center gap-2 rounded-pill transition-all ${pillClass}`}
                                            title={
                                                isClickable
                                                    ? `Click to jump back to ${item.label}`
                                                    : undefined
                                            }
                                        >
                                            <IconifyIcon
                                                icon={item.icon}
                                                className="step-pill-icon fs-15"
                                            />
                                            <span className="step-pill-label text-truncate" style={{ maxWidth: '190px' }}>
                                                {item.value || item.label}
                                            </span>

                                            {isCompleted && (
                                                <IconifyIcon
                                                    icon="solar:check-circle-bold"
                                                    className="fs-13 text-primary ms-0.5 opacity-75"
                                                />
                                            )}
                                        </div>
                                    </React.Fragment>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Right: Step count badge */}
                    <div className="d-flex align-items-center">
                        <Badge
                            bg="light"
                            className="text-muted border border-light-subtle px-3 py-1.5 rounded-pill fw-normal fs-12 d-inline-flex align-items-center gap-1.5"
                        >
                            <span>Step {currentStep} of 4:</span>
                            <span className="fw-semibold text-body">{steps[currentStep - 1]?.label}</span>
                        </Badge>
                    </div>
                </div>
            </CardBody>

            <style jsx global>{`
                .step-pill {
                    padding: 7px 16px;
                    font-size: 0.835rem;
                    user-select: none;
                    cursor: default;
                }
                .step-pill-active {
                    background-color: rgba(var(--bs-primary-rgb), 0.12) !important;
                    color: var(--bs-primary) !important;
                    font-weight: 600;
                    border: 1px solid rgba(var(--bs-primary-rgb), 0.35) !important;
                }
                .step-pill-active .step-pill-icon {
                    color: var(--bs-primary) !important;
                }
                .step-pill-completed {
                    background-color: rgba(var(--bs-primary-rgb), 0.05) !important;
                    color: var(--bs-body-color, #c8d2db) !important;
                    font-weight: 500;
                    border: 1px solid rgba(var(--bs-primary-rgb), 0.2) !important;
                    cursor: pointer !important;
                }
                .step-pill-completed:hover {
                    background-color: rgba(var(--bs-primary-rgb), 0.12) !important;
                    border-color: rgba(var(--bs-primary-rgb), 0.35) !important;
                    color: var(--bs-primary) !important;
                }
                .step-pill-completed .step-pill-icon {
                    color: var(--bs-primary) !important;
                }
                .step-pill-inactive {
                    background-color: transparent !important;
                    color: var(--bs-secondary-color, #8c9097) !important;
                    font-weight: 400;
                    border: 1px solid var(--bs-border-color, rgba(255, 255, 255, 0.08)) !important;
                }
                .step-pill-inactive .step-pill-icon {
                    color: var(--bs-secondary-color, #8c9097) !important;
                }
            `}</style>
        </Card>
    );
};

export default SignatoryBreadcrumbNav;
