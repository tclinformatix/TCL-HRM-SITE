'use client';

import { ActionConfirmModal, IconifyIcon, RHFTextInput, zodResolver } from '@/core';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, CardBody, Col, Container, Row, Spinner } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { authManager, revokeServerSession, secureTokenManager } from '@/utils/secureTokenManager';
import { safeRedirectPath } from '@/utils/safeNavigation';
import { authApi } from '../../_shared/authApi';

const changePasswordSchema = z
    .object({
        current_password: z.string().min(1, 'Please enter your current password'),
        new_password: z
            .string()
            .min(8, 'Password must be at least 8 characters')
            .regex(
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                'Password must contain at least one uppercase letter, one lowercase letter, and one number'
            ),
        new_password_confirm: z.string().min(1, 'Please confirm your new password'),
    })
    .refine((data) => data.new_password === data.new_password_confirm, {
        message: 'Passwords must match',
        path: ['new_password_confirm'],
    });

const ChangePassword = () => {
    const [loading, setLoading] = useState(false);
    const [apiResponse, setApiResponse] = useState(null);
    const [apiError, setApiError] = useState(null);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [showForgotConfirm, setShowForgotConfirm] = useState(false);
    const [signingOutForReset, setSigningOutForReset] = useState(false);
    const [isForcedChange, setIsForcedChange] = useState(false);

    useEffect(() => {
        document.body.classList.add('authentication-bg');
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const forced =
                params.get('required') === '1' ||
                Boolean(sessionStorage.getItem('post_password_change_redirect'));
            setIsForcedChange(forced);
        }
        return () => {
            document.body.classList.remove('authentication-bg');
        };
    }, []);

    const {
        handleSubmit,
        control,
        setError,
        reset
    } = useForm({
        resolver: zodResolver(changePasswordSchema),
        mode: 'onChange',
        defaultValues: {
            current_password: '',
            new_password: '',
            new_password_confirm: ''
        }
    });

    const newPasswordValue = useWatch({ control, name: 'new_password' }) || '';
    const confirmPasswordValue = useWatch({ control, name: 'new_password_confirm' }) || '';
    const currentPasswordValue = useWatch({ control, name: 'current_password' }) || '';

    // Real-time password requirement evaluations
    const requirements = useMemo(() => [
        {
            id: 'len',
            label: 'At least 8 characters long',
            isMet: newPasswordValue.length >= 8
        },
        {
            id: 'upper',
            label: 'Contains uppercase letter (A-Z)',
            isMet: /[A-Z]/.test(newPasswordValue)
        },
        {
            id: 'lower',
            label: 'Contains lowercase letter (a-z)',
            isMet: /[a-z]/.test(newPasswordValue)
        },
        {
            id: 'num',
            label: 'Contains number (0-9)',
            isMet: /\d/.test(newPasswordValue)
        },
        {
            id: 'special',
            label: 'Special character (e.g. !@#$%)',
            isMet: /[!@#$%^&*(),.?":{}|<>]/.test(newPasswordValue)
        }
    ], [newPasswordValue]);

    const metCount = useMemo(() => requirements.filter(r => r.isMet).length, [requirements]);

    // Dynamic password strength scoring & status
    const strengthInfo = useMemo(() => {
        if (!newPasswordValue) {
            return {
                score: 0,
                text: 'Empty',
                levelClass: '',
                badgeVariant: 'secondary',
                tip: 'Enter a new password to assess its strength.'
            };
        }
        if (metCount <= 1) {
            return {
                score: 1,
                text: 'Weak',
                levelClass: 'active-weak',
                badgeVariant: 'danger',
                tip: 'Add uppercase letters, numbers, and symbols.'
            };
        }
        if (metCount === 2 || metCount === 3) {
            return {
                score: 2,
                text: 'Fair',
                levelClass: 'active-fair',
                badgeVariant: 'warning',
                tip: 'Good start. Add special characters or more length.'
            };
        }
        if (metCount === 4) {
            return {
                score: 3,
                text: 'Strong',
                levelClass: 'active-good',
                badgeVariant: 'info',
                tip: 'Strong password! Meets standard requirements.'
            };
        }
        return {
            score: 4,
            text: 'Excellent',
            levelClass: 'active-strong',
            badgeVariant: 'success',
            tip: 'Excellent security! Highly resilient to brute-force attacks.'
        };
    }, [newPasswordValue, metCount]);

    // Live password matching state
    const matchState = useMemo(() => {
        if (!confirmPasswordValue) return null;
        if (newPasswordValue === confirmPasswordValue) {
            return { matches: true, message: 'Passwords match perfectly', color: 'success', icon: 'solar:check-circle-bold' };
        }
        return { matches: false, message: 'Passwords do not match yet', color: 'danger', icon: 'solar:close-circle-bold' };
    }, [newPasswordValue, confirmPasswordValue]);

    const toggleCurrentPasswordVisibility = () => {
        setShowCurrentPassword(prev => !prev);
    };

    const toggleNewPasswordVisibility = () => {
        setShowNewPassword(prev => !prev);
    };

    const toggleConfirmPasswordVisibility = () => {
        setShowConfirmPassword(prev => !prev);
    };

    const handleForgotPassword = (e) => {
        if (e) e.preventDefault();
        setShowForgotConfirm(true);
    };

    const handleConfirmForgotPassword = async () => {
        setSigningOutForReset(true);
        try {
            await revokeServerSession();
            secureTokenManager.clearAll();
            if (typeof window !== 'undefined') {
                window.location.href = '/auth/reset-password';
            }
        } finally {
            setSigningOutForReset(false);
        }
    };

    const handleFormReset = () => {
        reset({
            current_password: '',
            new_password: '',
            new_password_confirm: ''
        });
        setApiError(null);
        setApiResponse(null);
    };

    const onSubmit = async (data) => {
        setLoading(true);
        setApiError(null);
        setApiResponse(null);

        try {
            const { ok, data: result } = await authApi.changePassword({
                current_password: data.current_password,
                new_password: data.new_password,
                confirm_new_password: data.new_password_confirm
            });

            if (ok) {
                if (result.access) {
                    secureTokenManager.setToken('access_token', result.access);
                }
                const afterForcedChange = sessionStorage.getItem('post_password_change_redirect');
                if (afterForcedChange) {
                    sessionStorage.removeItem('post_password_change_redirect');
                    window.location.href = safeRedirectPath(afterForcedChange);
                    return;
                }
                setApiResponse({
                    type: 'success',
                    message: result.message || 'Password changed successfully! Your account credentials are now updated.'
                });
                reset();
            } else {
                if (result.error || result.message) {
                    setApiError({
                        type: 'general',
                        message: result.error || result.message || 'Failed to change password'
                    });
                } else {
                    setApiError({
                        type: 'validation',
                        errors: result
                    });

                    const fieldAliases = {
                        confirm_new_password: 'new_password_confirm',
                    };
                    Object.keys(result).forEach(field => {
                        const targetField = fieldAliases[field] || field;
                        if (targetField in data) {
                            setError(targetField, {
                                type: 'server',
                                message: Array.isArray(result[field]) ? result[field][0] : result[field]
                            });
                        }
                    });
                }
            }
        } catch (error) {
            setApiError({
                type: 'network',
                message: 'Network error. Please check your internet connection and try again.'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="account-pages pt-3 pt-sm-4 pb-4 pb-sm-5 position-relative overflow-hidden min-vh-100 d-flex flex-column justify-content-center">
            {/* Ambient Background Light Elements */}
            <div className="auth-bg-shapes">
                <div className="auth-shape auth-shape-1" />
                <div className="auth-shape auth-shape-2" />
                <div className="auth-shape auth-shape-3" />
            </div>

            <Container className="position-relative" style={{ zIndex: 2 }}>
                <Row className="justify-content-center">
                    <Col xl={10} lg={11} md={12}>
                        {/* Top Bar Navigation & Brand */}
                        <div className="auth-top-nav">
                            {isForcedChange ? (
                                <button
                                    type="button"
                                    onClick={() => authManager.logout()}
                                    className="auth-nav-pill border-0"
                                >
                                    <IconifyIcon icon="solar:logout-2-linear" className="fs-16" />
                                    <span>Sign Out</span>
                                </button>
                            ) : (
                                <Link href="/dashboards/analytics" className="auth-nav-pill">
                                    <IconifyIcon icon="solar:arrow-left-linear" className="fs-16" />
                                    <span>Back to Dashboard</span>
                                </Link>
                            )}

                            <div className="auth-badge-pill">
                                <IconifyIcon icon="solar:shield-check-bold" className="fs-14" />
                                <span>Security Center</span>
                            </div>
                        </div>

                        {/* Main Authentication Card */}
                        <Card className="auth-card border-0 shadow-lg rounded-4 overflow-hidden">
                            {/* Card Header */}
                            <div className="p-4 p-sm-4 px-lg-5 border-bottom border-light-subtle bg-body-tertiary bg-opacity-50">
                                <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm"
                                            style={{
                                                width: '52px',
                                                height: '52px',
                                                background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.15), rgba(59, 130, 246, 0.2))',
                                                border: '1px solid rgba(99, 102, 241, 0.25)',
                                                color: '#4f46e5'
                                            }}
                                        >
                                            <IconifyIcon icon="solar:lock-keyhole-bold-duotone" className="fs-28" />
                                        </div>
                                        <div>
                                            <h4 className="fw-bold mb-1 text-dark-emphasis">Change Password</h4>
                                            <p className="text-muted fs-14 mb-0">
                                                Update your credentials to keep your account safe and secure.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="d-none d-md-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-body border border-light-subtle shadow-sm">
                                        <IconifyIcon icon="solar:shield-minimalistic-bold-duotone" className="text-success fs-18" />
                                        <span className="fs-12 fw-medium text-body-secondary">TLS 1.3 256-bit Encrypted</span>
                                    </div>
                                </div>
                            </div>

                            <CardBody className="p-4 p-sm-4 p-lg-5">
                                {/* Success Notification */}
                                {apiResponse && (
                                    <Alert variant="success" className="border-0 shadow-sm mb-4 rounded-3 p-3 bg-success bg-opacity-10">
                                        <div className="d-flex align-items-start gap-3">
                                            <div className="avatar avatar-sm bg-success text-white rounded-circle flex-centered flex-shrink-0 mt-0.5">
                                                <IconifyIcon icon="solar:check-circle-bold" className="fs-20" />
                                            </div>
                                            <div className="flex-grow-1">
                                                <h6 className="text-success fw-bold mb-1">Password Successfully Updated!</h6>
                                                <p className="text-success-emphasis fs-14 mb-2">{apiResponse.message}</p>
                                                <div className="d-flex gap-2 pt-1">
                                                    <Link href="/dashboards/analytics" className="btn btn-sm btn-success px-3 rounded-pill fw-semibold">
                                                        <IconifyIcon icon="solar:home-2-bold" className="me-1" />
                                                        Go to Dashboard
                                                    </Link>
                                                    <Button
                                                        variant="outline-success"
                                                        size="sm"
                                                        className="rounded-pill px-3"
                                                        onClick={() => setApiResponse(null)}
                                                    >
                                                        Dismiss
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </Alert>
                                )}

                                {/* Error Notification */}
                                {apiError && (
                                    <Alert variant="danger" className="border-0 shadow-sm mb-4 rounded-3 p-3 bg-danger bg-opacity-10">
                                        <div className="d-flex align-items-start gap-3">
                                            <div className="avatar avatar-sm bg-danger text-white rounded-circle flex-centered flex-shrink-0 mt-0.5">
                                                <IconifyIcon icon="solar:danger-circle-bold" className="fs-20" />
                                            </div>
                                            <div className="flex-grow-1">
                                                <h6 className="text-danger fw-bold mb-1">Unable to Change Password</h6>
                                                <p className="text-danger-emphasis fs-14 mb-0">{apiError.message}</p>
                                            </div>
                                            <Button
                                                variant="link"
                                                className="p-0 text-danger-emphasis ms-auto"
                                                onClick={() => setApiError(null)}
                                                aria-label="Close error alert"
                                            >
                                                <IconifyIcon icon="solar:close-circle-linear" className="fs-20" />
                                            </Button>
                                        </div>
                                    </Alert>
                                )}

                                <form onSubmit={handleSubmit(onSubmit)} className="authentication-form">
                                    <Row className="g-4">
                                        {/* Left Column: Form Fields */}
                                        <Col lg={7}>
                                            {/* Current Password Field */}
                                            <div className="mb-4">
                                                <div className="d-flex justify-content-between align-items-center mb-1.5">
                                                    <label className="form-label mb-0 fw-semibold d-inline-flex align-items-center">
                                                        <IconifyIcon icon="solar:lock-password-bold-duotone" className="text-primary fs-18 me-2" />
                                                        <span>Current Password</span>
                                                        <span className="text-danger ms-1">*</span>
                                                    </label>
                                                    <button
                                                        type="button"
                                                        onClick={handleForgotPassword}
                                                        className="btn btn-link auth-link fs-13 text-decoration-none fw-semibold p-0 border-0 bg-transparent"
                                                        tabIndex={-1}
                                                    >
                                                        Forgot current password?
                                                    </button>
                                                </div>
                                                <div className="position-relative">
                                                    <RHFTextInput
                                                        control={control}
                                                        name="current_password"
                                                        type={showCurrentPassword ? 'text' : 'password'}
                                                        placeholder="Enter your existing account password"
                                                        inputClassName="pe-5 rounded-3"
                                                        autoComplete="current-password"
                                                        disabled={loading}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent auth-password-toggle text-secondary"
                                                        onClick={toggleCurrentPasswordVisibility}
                                                        disabled={loading}
                                                        style={{ zIndex: 5 }}
                                                        aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                                                    >
                                                        <IconifyIcon
                                                            icon={showCurrentPassword ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'}
                                                            className="auth-eye-icon fs-18"
                                                        />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* New Password Field */}
                                            <div className="mb-4">
                                                <label className="form-label mb-1.5 fw-semibold d-inline-flex align-items-center">
                                                    <IconifyIcon icon="solar:key-bold-duotone" className="text-primary fs-18 me-2" />
                                                    <span>New Password</span>
                                                    <span className="text-danger ms-1">*</span>
                                                </label>
                                                <div className="position-relative">
                                                    <RHFTextInput
                                                        control={control}
                                                        name="new_password"
                                                        type={showNewPassword ? 'text' : 'password'}
                                                        placeholder="Create a new strong password"
                                                        inputClassName="pe-5 rounded-3"
                                                        autoComplete="new-password"
                                                        disabled={loading}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent auth-password-toggle text-secondary"
                                                        onClick={toggleNewPasswordVisibility}
                                                        disabled={loading}
                                                        style={{ zIndex: 5 }}
                                                        aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                                                    >
                                                        <IconifyIcon
                                                            icon={showNewPassword ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'}
                                                            className="auth-eye-icon fs-18"
                                                        />
                                                    </button>
                                                </div>

                                                {/* Password Strength Meter */}
                                                {newPasswordValue.length > 0 && (
                                                    <div className="password-strength-container animate__animated animate__fadeIn">
                                                        <div className="d-flex justify-content-between align-items-center">
                                                            <small className="text-muted fw-medium d-inline-flex align-items-center">
                                                                <IconifyIcon icon="solar:shield-warning-bold-duotone" className="fs-15 me-1.5" />
                                                                <span>Password Strength:</span>
                                                            </small>
                                                            <span className={`badge bg-${strengthInfo.badgeVariant}-subtle text-${strengthInfo.badgeVariant} border border-${strengthInfo.badgeVariant}-subtle rounded-pill px-2.5 py-1 fw-semibold fs-11`}>
                                                                {strengthInfo.text}
                                                            </span>
                                                        </div>

                                                        {/* 4-Segment Strength Track */}
                                                        <div className="strength-bars-track">
                                                            <div className={`strength-bar-segment ${strengthInfo.score >= 1 ? strengthInfo.levelClass : ''}`} />
                                                            <div className={`strength-bar-segment ${strengthInfo.score >= 2 ? strengthInfo.levelClass : ''}`} />
                                                            <div className={`strength-bar-segment ${strengthInfo.score >= 3 ? strengthInfo.levelClass : ''}`} />
                                                            <div className={`strength-bar-segment ${strengthInfo.score >= 4 ? strengthInfo.levelClass : ''}`} />
                                                        </div>

                                                        <div className="fs-12 text-muted mt-1">
                                                            {strengthInfo.tip}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Confirm New Password Field */}
                                            <div className="mb-4">
                                                <label className="form-label mb-1.5 fw-semibold d-inline-flex align-items-center">
                                                    <IconifyIcon icon="solar:shield-check-bold-duotone" className="text-primary fs-18 me-2" />
                                                    <span>Confirm New Password</span>
                                                    <span className="text-danger ms-1">*</span>
                                                </label>
                                                <div className="position-relative">
                                                    <RHFTextInput
                                                        control={control}
                                                        name="new_password_confirm"
                                                        type={showConfirmPassword ? 'text' : 'password'}
                                                        placeholder="Re-enter your new password to confirm"
                                                        inputClassName="pe-5 rounded-3"
                                                        autoComplete="new-password"
                                                        disabled={loading}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent auth-password-toggle text-secondary"
                                                        onClick={toggleConfirmPasswordVisibility}
                                                        disabled={loading}
                                                        style={{ zIndex: 5 }}
                                                        aria-label={showConfirmPassword ? 'Hide confirmed password' : 'Show confirmed password'}
                                                    >
                                                        <IconifyIcon
                                                            icon={showConfirmPassword ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'}
                                                            className="auth-eye-icon fs-18"
                                                        />
                                                    </button>
                                                </div>

                                                {/* Live Match Status */}
                                                {matchState && (
                                                    <div className={`d-inline-flex align-items-center fs-12 mt-2 text-${matchState.color} fw-medium animate__animated animate__fadeIn`}>
                                                        <IconifyIcon icon={matchState.icon} className="fs-16 me-1.5" />
                                                        <span>{matchState.message}</span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Action Buttons Toolbar */}
                                            <div className="d-flex align-items-center justify-content-end gap-2 pt-1">
                                                <Button
                                                    variant="outline-secondary"
                                                    type="button"
                                                    onClick={handleFormReset}
                                                    disabled={loading || (!currentPasswordValue && !newPasswordValue && !confirmPasswordValue)}
                                                    className="d-inline-flex align-items-center px-3 py-1.5 rounded-2 fs-13"
                                                >
                                                    <IconifyIcon icon="solar:restart-bold-duotone" className="fs-16 me-2" />
                                                    <span>Reset</span>
                                                </Button>

                                                <Button
                                                    type="submit"
                                                    variant="primary"
                                                    disabled={loading}
                                                    className="d-inline-flex align-items-center px-3 py-1.5 rounded-2 fs-13 fw-semibold shadow-sm"
                                                >
                                                    {loading ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            <span>Updating Password...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:check-circle-bold" className="fs-16 me-2" />
                                                            <span>Update Password</span>
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </Col>

                                        {/* Right Column: Live Security Requirements & Guidelines */}
                                        <Col lg={5}>
                                            <div className="security-panel-box shadow-sm">
                                                {/* Password Requirements Checklist */}
                                                <div>
                                                    <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-light-subtle">
                                                        <div className="d-flex align-items-center">
                                                            <IconifyIcon icon="solar:checklist-minimalistic-bold-duotone" className="text-primary fs-20 me-2" />
                                                            <h6 className="fw-bold mb-0 text-dark-emphasis">Password Criteria</h6>
                                                        </div>
                                                        <span className={`badge ${metCount === 5 ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-primary-subtle text-primary border border-primary-subtle'} rounded-pill px-2.5 py-1 fs-11 fw-semibold`}>
                                                            {metCount} of 5 Met
                                                        </span>
                                                    </div>

                                                    <div className="d-flex flex-column gap-1 mb-4">
                                                        {requirements.map((req) => (
                                                            <div
                                                                key={req.id}
                                                                className={`requirement-item ${req.isMet ? 'is-met' : ''}`}
                                                            >
                                                                <IconifyIcon
                                                                    icon={req.isMet ? 'solar:check-circle-bold' : 'solar:record-circle-line-duotone'}
                                                                    className="req-icon me-2"
                                                                />
                                                                <span>{req.label}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Security Best Practices Card */}
                                                <div className="security-tips-card mt-2">
                                                    <div className="d-flex align-items-center mb-2.5">
                                                        <IconifyIcon icon="solar:lightbulb-bolt-bold-duotone" className="text-warning fs-18 me-2" />
                                                        <span className="fw-bold fs-13 text-dark-emphasis">Security Recommendations</span>
                                                    </div>

                                                    <ul className="list-unstyled mb-0 d-flex flex-column gap-2 fs-12 text-muted">
                                                        <li className="d-flex align-items-start">
                                                            <IconifyIcon icon="solar:shield-star-linear" className="text-primary flex-shrink-0 mt-0.5 fs-15 me-2" />
                                                            <span>Use a unique password distinct from personal accounts.</span>
                                                        </li>
                                                        <li className="d-flex align-items-start">
                                                            <IconifyIcon icon="solar:key-minimalistic-linear" className="text-primary flex-shrink-0 mt-0.5 fs-15 me-2" />
                                                            <span>Never disclose your credentials to anyone, including IT support.</span>
                                                        </li>
                                                        <li className="d-flex align-items-start">
                                                            <IconifyIcon icon="solar:devices-linear" className="text-primary flex-shrink-0 mt-0.5 fs-15 me-2" />
                                                            <span>Active sessions on other devices will be re-authenticated upon update.</span>
                                                        </li>
                                                    </ul>
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>
                                </form>
                            </CardBody>
                        </Card>

                        {/* Page Footer Note */}
                        {!isForcedChange && (
                            <div className="text-center mt-3 text-muted fs-13">
                                <span>Need help or experiencing security issues? </span>
                                <Link href="/dashboards/analytics" className="auth-link text-decoration-none ms-1">
                                    Return to Dashboard
                                </Link>
                            </div>
                        )}
                    </Col>
                </Row>
            </Container>

            <ActionConfirmModal
                show={showForgotConfirm}
                onHide={() => setShowForgotConfirm(false)}
                onConfirm={handleConfirmForgotPassword}
                title="Reset Forgotten Password"
                actionName="Sign Out & Reset Password"
                actionTimeName="Redirecting..."
                variant="warning"
                icon="solar:lock-password-unlocked-bold-duotone"
                submitting={signingOutForReset}
                irreversible={false}
                message="To reset a forgotten password, you will be signed out of this session and redirected to the Password Reset page."
            />
        </div>
    );
};

export default ChangePassword;