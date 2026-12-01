'use client';

import React from 'react';
import { Card, CardBody } from 'react-bootstrap';
import { AppButton, AppBadge } from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

/**
 * SignatoryBreadcrumbNav
 * Renders an interactive stepper and breadcrumb bar for the multi-stage drill-down:
 * 1. Company -> 2. Location -> 3. Leave Policy -> 4. Signatory Layers Table
 */
const SignatoryBreadcrumbNav = ({
    currentStep = 1,
    companyName = '',
    locationName = '',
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
            label: 'Signatory Layers',
            value: locationName ? `${locationName} Layers` : 'Signatory Layers',
            icon: 'solar:layers-minimalistic-broken',
            fallback: 'Signatory Layers',
        },
    ];

    return (
        <Card {...guideAnchor('leave-signatory-layers.nav')} className="border shadow-sm mb-3 bg-card">
            <CardBody className="py-2 px-2 px-sm-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 gap-sm-3">
                    {/* Left: Back button + Breadcrumb steps */}
                    <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0 flex-grow-1" style={{ maxWidth: '100%' }}>
                        {currentStep > 1 && (
                            <AppButton
                                variant="outline-secondary"
                                size="sm"
                                onClick={onBack}
                                className="d-inline-flex align-items-center gap-1 py-1 px-2 px-sm-3 rounded-pill fw-medium border-light-subtle flex-shrink-0"
                                title="Go back to previous step"
                            >
                                <IconifyIcon icon="solar:arrow-left-broken" className="fs-15" />
                                <span className="fs-12">Back</span>
                            </AppButton>
                        )}

                        <nav aria-label="breadcrumb" className="signatory-stepper-nav d-flex flex-nowrap align-items-center gap-1 gap-sm-2 min-w-0">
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
                                                className="text-muted fs-14 opacity-50 flex-shrink-0"
                                            />
                                        )}

                                        {isClickable ? (
                                            <button
                                                type="button"
                                                onClick={() => onStepSelect?.(item.step)}
                                                className={`step-pill d-inline-flex align-items-center gap-1 gap-sm-2 rounded-pill transition-all flex-shrink-0 ${pillClass}`}
                                                title={`Click to jump back to ${item.label}`}
                                            >
                                                <IconifyIcon
                                                    icon={item.icon}
                                                    className="step-pill-icon fs-14 flex-shrink-0"
                                                />
                                                <span className="step-pill-label text-truncate">
                                                    {item.value || item.label}
                                                </span>

                                                <IconifyIcon
                                                    icon="solar:check-circle-bold"
                                                    className="fs-13 text-primary opacity-75 flex-shrink-0"
                                                />
                                            </button>
                                        ) : (
                                            <div
                                                className={`step-pill d-inline-flex align-items-center gap-1 gap-sm-2 rounded-pill transition-all flex-shrink-0 ${pillClass}`}
                                                aria-current={isCurrent ? 'step' : undefined}
                                            >
                                                <IconifyIcon
                                                    icon={item.icon}
                                                    className="step-pill-icon fs-14 flex-shrink-0"
                                                />
                                                <span className="step-pill-label text-truncate">
                                                    {item.value || item.label}
                                                </span>
                                            </div>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Right: Step count badge */}
                    <div className="d-flex align-items-center flex-shrink-0">
                        <AppBadge
                            variant="secondary"
                            size="md"
                            pill
                            className="fw-normal"
                        >
                            <span>Step {currentStep} of 3: </span>
                            <span className="fw-semibold ms-1">{steps[currentStep - 1]?.label}</span>
                        </AppBadge>
                    </div>
                </div>
            </CardBody>

            <style jsx global>{`
                .signatory-stepper-nav {
                    overflow-x: auto;
                    overflow-y: hidden;
                    scrollbar-width: none;
                    -webkit-overflow-scrolling: touch;
                }
                .signatory-stepper-nav::-webkit-scrollbar {
                    display: none;
                }
                .step-pill {
                    padding: 6px 14px;
                    font-size: 0.82rem;
                    user-select: none;
                    cursor: default;
                    white-space: nowrap;
                }
                .step-pill-label {
                    max-width: 190px;
                }
                @media (max-width: 575.98px) {
                    .step-pill {
                        padding: 5px 10px;
                        font-size: 0.75rem;
                    }
                    .step-pill-label {
                        max-width: 120px;
                    }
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
