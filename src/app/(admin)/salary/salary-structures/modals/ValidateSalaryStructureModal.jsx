'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Alert, Badge, Spinner, ListGroup } from 'react-bootstrap';
import { AppModal, IconifyIcon, showToast } from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const ValidateSalaryStructureModal = ({
    show,
    onHide,
    structureId,
    structureName,
}) => {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const requestIdRef = useRef(0);
    const activeSessionRef = useRef('');

    const sessionKey = show && structureId ? String(structureId) : '';
    activeSessionRef.current = sessionKey;

    const runValidation = useCallback(async () => {
        if (!show || !structureId) return;
        const requestSession = String(structureId);
        const requestId = ++requestIdRef.current;
        const isCurrent = () =>
            requestIdRef.current === requestId && activeSessionRef.current === requestSession;

        setLoading(true);
        try {
            const data = await salaryStructureApi.validate(structureId);
            if (!isCurrent()) return;
            setResult(data);
        } catch (err) {
            if (!isCurrent()) return;
            setResult(null);
            showToast(err.message || 'Failed to validate salary structure.', 'danger');
        } finally {
            if (isCurrent()) {
                setLoading(false);
            }
        }
    }, [show, structureId]);

    useEffect(() => {
        if (show && structureId) {
            setResult(null);
            runValidation();
        } else {
            requestIdRef.current += 1;
            setResult(null);
            setLoading(false);
        }
        return () => {
            requestIdRef.current += 1;
        };
    }, [show, structureId, runValidation]);

    const title = `Validation: ${structureName || result?.structure_name || 'Salary Structure'}`;
    const isValid = result?.is_valid;
    const errors = Array.isArray(result?.errors) ? result.errors : [];
    const warnings = Array.isArray(result?.warnings) ? result.warnings : [];

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={title}
            titleIcon="solar:shield-check-broken"
            size="lg"
            cancelLabel="Close"
            submitLabel="Re-validate"
            submitIcon="solar:refresh-broken"
            submitVariant="outline-primary"
            onSubmit={runValidation}
            submitting={loading}
        >
            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" className="mb-2" />
                    <div className="fs-13 text-muted">Validating salary structure rules, mandatory allowances, and deductions...</div>
                </div>
            ) : result ? (
                <div className="d-flex flex-column gap-3">
                    {/* Overall Status Banner */}
                    <div
                        className={`p-3 rounded border d-flex align-items-center justify-content-between ${
                            isValid
                                ? 'bg-success bg-opacity-10 border-success-subtle'
                                : 'bg-danger bg-opacity-10 border-danger-subtle'
                        }`}
                    >
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon
                                icon={isValid ? 'solar:check-circle-bold' : 'solar:danger-triangle-bold'}
                                className={`fs-24 flex-shrink-0 ${isValid ? 'text-success' : 'text-danger'}`}
                            />
                            <div>
                                <h6 className={`mb-0 fw-semibold ${isValid ? 'text-success' : 'text-danger'}`}>
                                    {isValid ? 'Salary Structure is Valid' : 'Salary Structure Has Validation Errors'}
                                </h6>
                                <div className="text-secondary fs-12 mt-0.5">
                                    {isValid
                                        ? 'Structure configuration satisfies baseline calculation rules.'
                                        : 'Please resolve the errors below before using this structure.'}
                                </div>
                            </div>
                        </div>
                        <Badge
                            bg={isValid ? 'success-subtle' : 'danger-subtle'}
                            className={`fs-11 px-2.5 py-1 text-uppercase font-monospace border ${
                                isValid
                                    ? 'text-success border-success-subtle'
                                    : 'text-danger border-danger-subtle'
                            }`}
                        >
                            {isValid ? 'Valid' : 'Invalid'}
                        </Badge>
                    </div>

                    {/* Errors Section */}
                    {errors.length > 0 && (
                        <div>
                            <div className="d-flex align-items-center gap-1.5 mb-2 text-danger fw-semibold fs-13">
                                <IconifyIcon icon="solar:close-circle-bold" className="fs-16" />
                                <span>Errors ({errors.length})</span>
                            </div>
                            <div className="border border-danger-subtle rounded overflow-hidden">
                                {errors.map((err, index) => (
                                    <div
                                        key={index}
                                        className="d-flex align-items-start gap-2 p-2.5 bg-danger bg-opacity-10 fs-12 border-bottom border-danger-subtle"
                                    >
                                        <IconifyIcon icon="solar:close-circle-linear" className="fs-16 text-danger mt-0.5 flex-shrink-0" />
                                        <span className="text-danger-emphasis fw-medium">{typeof err === 'string' ? err : JSON.stringify(err)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Warnings Section */}
                    {warnings.length > 0 && (
                        <div>
                            <div className="d-flex align-items-center gap-1.5 mb-2 text-warning fw-semibold fs-13">
                                <IconifyIcon icon="solar:danger-circle-bold" className="fs-16 text-warning" />
                                <span>Warnings ({warnings.length})</span>
                            </div>
                            <div className="border border-warning-subtle rounded overflow-hidden">
                                {warnings.map((warn, index) => (
                                    <div
                                        key={index}
                                        className="d-flex align-items-start gap-2 p-2.5 bg-warning bg-opacity-10 fs-12 border-bottom border-warning-subtle"
                                    >
                                        <IconifyIcon icon="solar:info-circle-linear" className="fs-16 text-warning mt-0.5 flex-shrink-0" />
                                        <span className="text-warning-emphasis fw-medium">{typeof warn === 'string' ? warn : JSON.stringify(warn)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* All Clear message if valid with 0 warnings */}
                    {isValid && warnings.length === 0 && (
                        <div className="text-center py-3 text-muted fs-13">
                            <IconifyIcon icon="solar:verified-check-broken" className="fs-28 text-success mb-1 d-block mx-auto" />
                            No errors or warnings found. This structure is ready for assignment.
                        </div>
                    )}
                </div>
            ) : (
                <Alert variant="warning" className="text-center my-3 py-3">
                    <IconifyIcon icon="solar:danger-circle-broken" className="fs-24 mb-1 d-block mx-auto" />
                    Unable to load validation details.
                </Alert>
            )}
        </AppModal>
    );
};

export default ValidateSalaryStructureModal;
