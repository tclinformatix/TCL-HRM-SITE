'use client';

import TextFormInput from '@/components/from/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/PageTitle';
import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { apiEndpoints } from '@/utils/api';
import { secureTokenManager } from '@/utils/secureTokenManager';

const ChangePassword = () => {
    const [loading, setLoading] = useState(false);
    const [apiResponse, setApiResponse] = useState(null);
    const [apiError, setApiError] = useState(null);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const changePasswordSchema = yup.object({
        current_password: yup
            .string()
            .required('Please enter your current password')
            .min(1, 'Current password is required'),
        new_password: yup
            .string()
            .required('Please enter new password')
            .min(8, 'Password must be at least 8 characters')
            .matches(
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                'Password must contain at least one uppercase letter, one lowercase letter, and one number'
            ),
        new_password_confirm: yup
            .string()
            .required('Please confirm your new password')
            .oneOf([yup.ref('new_password')], 'Passwords must match')
    });

    const {
        handleSubmit,
        control,
        formState: { errors },
        setError,
        reset
    } = useForm({
        resolver: yupResolver(changePasswordSchema),
        defaultValues: {
            current_password: '',
            new_password: '',
            new_password_confirm: ''
        }
    });

    const toggleCurrentPasswordVisibility = () => {
        setShowCurrentPassword(!showCurrentPassword);
    };

    const toggleNewPasswordVisibility = () => {
        setShowNewPassword(!showNewPassword);
    };

    const toggleConfirmPasswordVisibility = () => {
        setShowConfirmPassword(!showConfirmPassword);
    };

    const onSubmit = async (data) => {
        setLoading(true);
        setApiError(null);
        setApiResponse(null);

        try {
            const token = secureTokenManager.getToken('access_token');

            const response = await fetch(`${apiEndpoints.auth.login.replace('/login/', '/change-password/')}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    current_password: data.current_password,
                    new_password: data.new_password,
                    confirm_new_password: data.new_password_confirm
                }),
            });

            const result = await response.json();

            if (response.ok) {
                // Success response
                setApiResponse({
                    type: 'success',
                    message: 'Password changed successfully! Your new password is now active.'
                });

                // Clear form
                reset();

            } else {
                // Error response
                if (result.error || result.message) {
                    setApiError({
                        type: 'general',
                        message: result.error || result.message || 'Failed to change password'
                    });
                } else {
                    // Handle field-specific errors
                    setApiError({
                        type: 'validation',
                        errors: result
                    });

                    Object.keys(result).forEach(field => {
                        if (field in data) {
                            setError(field, {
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
                message: 'Network error. Please check your connection and try again.'
            });
        } finally {
            setLoading(false);
        }
    };

    const renderAlert = () => {
        if (apiResponse) {
            return (
                <Alert variant="success" className="mb-4 border-0 bg-success bg-opacity-10">
                    <div className="d-flex align-items-center">
                        <div className="avatar bg-success bg-opacity-10 rounded flex-centered me-3">
                            <IconifyIcon icon="solar:check-circle-bold" className="text-success fs-20" />
                        </div>
                        <div>
                            <h6 className="text-success mb-1">Success!</h6>
                            <p className="text-success mb-0">{apiResponse.message}</p>
                        </div>
                    </div>
                </Alert>
            );
        }

        if (apiError) {
            return (
                <Alert variant="danger" className="mb-4 border-0 bg-danger bg-opacity-10">
                    <div className="d-flex align-items-center">
                        <div className="avatar bg-danger bg-opacity-10 rounded flex-centered me-3">
                            <IconifyIcon icon="solar:danger-circle-bold" className="text-danger fs-20" />
                        </div>
                        <div>
                            <h6 className="text-danger mb-1">Error!</h6>
                            <p className="text-danger mb-0">{apiError.message}</p>
                        </div>
                    </div>
                </Alert>
            );
        }

        return null;
    };

    const PasswordStrengthIndicator = ({ password }) => {
        const getStrength = (pwd) => {
            if (!pwd) return { score: 0, text: '', color: '' };

            let score = 0;
            const checks = {
                length: pwd.length >= 8,
                lowercase: /[a-z]/.test(pwd),
                uppercase: /[A-Z]/.test(pwd),
                numbers: /\d/.test(pwd),
                special: /[!@#$%^&*(),.?":{}|<>]/.test(pwd)
            };

            score = Object.values(checks).filter(Boolean).length;

            if (score < 2) return { score, text: 'Weak', color: 'danger' };
            if (score < 4) return { score, text: 'Medium', color: 'warning' };
            if (score < 5) return { score, text: 'Strong', color: 'success' };
            return { score, text: 'Very Strong', color: 'success' };
        };

        const strength = getStrength(password);

        if (!password) return null;

        return (
            <div className="mt-2">
                <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className="text-muted">Password Strength:</small>
                    <small className={`text-${strength.color} fw-semibold`}>{strength.text}</small>
                </div>
                <div className="progress" style={{ height: '4px' }}>
                    <div
                        className={`progress-bar bg-${strength.color}`}
                        style={{ width: `${(strength.score / 5) * 100}%` }}
                    ></div>
                </div>
            </div>
        );
    };

    return (
        <>
            <Row className="justify-content-center">
                <Col xl={8} lg={10}>
                    {/* Security Info Card */}
                    <Card className="mb-3 border-0 bg-light">
                        <CardBody className="p-4">
                            <div className="d-flex align-items-center">
                                <div className="avatar bg-primary bg-opacity-10 rounded flex-centered me-3">
                                    <IconifyIcon icon="solar:shield-check-bold" className="text-primary fs-24" />
                                </div>
                                <div>
                                    <h5 className="mb-1">Password Security</h5>
                                    <p className="text-muted mb-0">
                                        Keep your account secure by using a strong password that you don&apos;t use elsewhere.
                                    </p>
                                </div>
                            </div>
                        </CardBody>
                    </Card>

                    {/* Change Password Form */}
                    <Card className="border-0 shadow-sm">
                        <CardHeader className="bg-white border-bottom">
                            <CardTitle as="h4" className="mb-0">
                                <IconifyIcon icon="solar:lock-keyhole-bold" className="me-2" />
                                Change Password
                            </CardTitle>
                        </CardHeader>

                        <CardBody className="p-4">
                            {renderAlert()}

                            <form onSubmit={handleSubmit(onSubmit)}>
                                <Row>
                                    <Col lg={8}>
                                        {/* Current Password */}
                                        <div className="mb-4">
                                            <label className="form-label fw-semibold">
                                                <IconifyIcon icon="solar:lock-password-bold" className="me-2" />
                                                Current Password
                                            </label>
                                            <div className="position-relative">
                                                <TextFormInput
                                                    control={control}
                                                    name="current_password"
                                                    type={showCurrentPassword ? "text" : "password"}
                                                    placeholder="Enter your current password"
                                                    className="form-control pe-5"
                                                    disabled={loading}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                                                    onClick={toggleCurrentPasswordVisibility}
                                                    disabled={loading}
                                                    style={{ zIndex: 10 }}
                                                    aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                                                >
                                                    <IconifyIcon
                                                        icon={showCurrentPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                                                        className="text-muted"
                                                        style={{ fontSize: '18px' }}
                                                    />
                                                </button>
                                            </div>
                                        </div>

                                        {/* New Password */}
                                        <div className="mb-4">
                                            <label className="form-label fw-semibold">
                                                <IconifyIcon icon="solar:key-bold" className="me-2" />
                                                New Password
                                            </label>
                                            <div className="position-relative">
                                                <TextFormInput
                                                    control={control}
                                                    name="new_password"
                                                    type={showNewPassword ? "text" : "password"}
                                                    placeholder="Enter your new password"
                                                    className="form-control pe-5"
                                                    disabled={loading}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                                                    onClick={toggleNewPasswordVisibility}
                                                    disabled={loading}
                                                    style={{ zIndex: 10 }}
                                                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                                                >
                                                    <IconifyIcon
                                                        icon={showNewPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                                                        className="text-muted"
                                                        style={{ fontSize: '18px' }}
                                                    />
                                                </button>
                                            </div>
                                            <PasswordStrengthIndicator password={control._formValues?.new_password} />
                                        </div>

                                        {/* Confirm Password */}
                                        <div className="mb-4">
                                            <label className="form-label fw-semibold">
                                                <IconifyIcon icon="solar:shield-check-bold" className="me-2" />
                                                Confirm New Password
                                            </label>
                                            <div className="position-relative">
                                                <TextFormInput
                                                    control={control}
                                                    name="new_password_confirm"
                                                    type={showConfirmPassword ? "text" : "password"}
                                                    placeholder="Confirm your new password"
                                                    className="form-control pe-5"
                                                    disabled={loading}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                                                    onClick={toggleConfirmPasswordVisibility}
                                                    disabled={loading}
                                                    style={{ zIndex: 10 }}
                                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                                >
                                                    <IconifyIcon
                                                        icon={showConfirmPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                                                        className="text-muted"
                                                        style={{ fontSize: '18px' }}
                                                    />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="d-flex justify-content-between align-items-center">
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => window.location.href = '/'}
                                                disabled={loading}
                                                className="px-4"
                                            >
                                                <IconifyIcon icon="solar:home-broken" className="me-2" />
                                                Go to Home
                                            </Button>

                                            <div className="d-flex gap-3">
                                                <Button
                                                    variant="outline-secondary"
                                                    onClick={() => reset()}
                                                    disabled={loading}
                                                    className="px-4"
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                                                    Reset Form
                                                </Button>

                                                <Button
                                                    variant="primary"
                                                    type="submit"
                                                    disabled={loading}
                                                    className="px-4"
                                                >
                                                    {loading ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Changing Password...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:check-circle-bold" className="me-2" />
                                                            Change Password
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </Col>

                                    {/* Password Requirements Sidebar */}
                                    <Col lg={4}>
                                        <Card className="bg-light border-0 h-100">
                                            <CardBody className="p-3">
                                                <h6 className="text-dark mb-3">
                                                    <IconifyIcon icon="solar:info-circle-bold" className="me-2" />
                                                    Password Requirements
                                                </h6>
                                                <ul className="list-unstyled mb-0">
                                                    <li className="mb-2 d-flex align-items-center">
                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                                        <small>At least 8 characters long</small>
                                                    </li>
                                                    <li className="mb-2 d-flex align-items-center">
                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                                        <small>Contains uppercase letter (A-Z)</small>
                                                    </li>
                                                    <li className="mb-2 d-flex align-items-center">
                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                                        <small>Contains lowercase letter (a-z)</small>
                                                    </li>
                                                    <li className="mb-2 d-flex align-items-center">
                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                                        <small>Contains number (0-9)</small>
                                                    </li>
                                                    <li className="d-flex align-items-center">
                                                        <IconifyIcon icon="solar:star-bold" className="text-warning me-2" />
                                                        <small>Special characters (optional)</small>
                                                    </li>
                                                </ul>

                                                <hr className="my-3" />

                                                <div className="bg-white p-3 rounded">
                                                    <h6 className="text-primary mb-2">
                                                        <IconifyIcon icon="solar:shield-bold" className="me-2" />
                                                        Security Tips
                                                    </h6>
                                                    <ul className="list-unstyled mb-0">
                                                        <li className="mb-1">
                                                            <small className="text-muted">• Use a unique password</small>
                                                        </li>
                                                        <li className="mb-1">
                                                            <small className="text-muted">• Don&apos;t share your password</small>
                                                        </li>
                                                        <li className="mb-1">
                                                            <small className="text-muted">• Change it regularly</small>
                                                        </li>
                                                        <li>
                                                            <small className="text-muted">• Use a password manager</small>
                                                        </li>
                                                    </ul>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            </form>
                        </CardBody>
                    </Card>
                </Col>
            </Row>
        </>
    );
};

export default ChangePassword;