'use client';

import logoDark from '@/assets/images/logo-dark.png';
import LogoLight from '@/assets/images/logo-light.png';
import TextFormInput from '@/components/from/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { yupResolver } from '@hookform/resolvers/yup';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Card, CardBody, Col, Container, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { apiEndpoints, authUtils } from '@/utils/api';

const PasswordResetConfirm = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [apiResponse, setApiResponse] = useState(null);
    const [apiError, setApiError] = useState(null);
    const [userId, setUserId] = useState(null);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    useEffect(() => {
        document.body.classList.add('authentication-bg');

        // Check if user is already authenticated - redirect if they are
        if (authUtils.isAuthenticated()) {
            router.push('/dashboards/analytics');
            return;
        }

        // Get user_id from localStorage (set during password reset request)
        const resetUserId = localStorage.getItem('reset_user_id');
        if (!resetUserId) {
            // No pending reset, redirect to reset request
            router.push('/auth/reset-password');
            return;
        }

        setUserId(resetUserId);

        return () => {
            document.body.classList.remove('authentication-bg');
        };
    }, [router]);

    const resetConfirmSchema = yup.object({
        code: yup
            .string()
            .required('Please enter reset code')
            .matches(/^\d{6}$/, 'Reset code must be 6 digits'),
        new_password: yup
            .string()
            .required('Please enter new password')
            .min(8, 'Password must be at least 8 characters'),
        confirm_password: yup
            .string()
            .required('Please confirm your password')
            .oneOf([yup.ref('new_password')], 'Passwords must match')
    });

    const {
        handleSubmit,
        control,
        formState: { errors },
        setError,
        reset
    } = useForm({
        resolver: yupResolver(resetConfirmSchema),
        defaultValues: {
            code: '',
            new_password: '',
            confirm_password: ''
        }
    });

    const toggleNewPasswordVisibility = () => {
        setShowNewPassword(!showNewPassword);
    };

    const toggleConfirmPasswordVisibility = () => {
        setShowConfirmPassword(!showConfirmPassword);
    };

    const onSubmit = async (data) => {
        if (!userId) {
            setApiError({
                type: 'general',
                message: 'Reset session expired. Please request a new password reset.'
            });
            return;
        }

        setLoading(true);
        setApiError(null);
        setApiResponse(null);

        try {
            const response = await fetch(apiEndpoints.auth.passwordResetConfirm, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: userId,
                    code: data.code,
                    new_password: data.new_password,
                    confirm_password: data.confirm_password
                }),
            });

            const result = await response.json();

            if (response.ok) {
                // Success response (200)
                setApiResponse({
                    type: 'success',
                    message: result.message
                });

                // Clear stored user_id
                localStorage.removeItem('reset_user_id');

                // Clear form
                reset();

                // Redirect to login after delay
                setTimeout(() => {
                    router.push('/auth/sign-in');
                }, 2000);

            } else {
                // Error response
                if (result.error) {
                    setApiError({
                        type: 'general',
                        message: result.error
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
            // console.error('Password reset confirm error:', error);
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
                <Alert variant="success" className="mb-3">
                    <div className="d-flex align-items-center">
                        <IconifyIcon icon="solar:check-circle-bold" className="me-2" />
                        <div>
                            <div>{apiResponse.message}</div>
                            <small className="text-muted">
                                Redirecting to login page...
                            </small>
                        </div>
                    </div>
                </Alert>
            );
        }

        if (apiError) {
            return (
                <Alert variant="danger" className="mb-3">
                    <div className="d-flex align-items-center">
                        <IconifyIcon icon="solar:danger-circle-bold" className="me-2" />
                        {apiError.message}
                    </div>
                </Alert>
            );
        }

        return null;
    };

    return (
        <div className="account-pages pt-2 pt-sm-5 pb-4 pb-sm-5">
            <Container>
                <Row className="justify-content-center">
                    <Col xl={5}>
                        <Card className="auth-card">
                            <CardBody className="px-3 py-5">
                                <div className="mx-auto mb-4 text-center auth-logo">
                                    <Link href="/dashboards/analytics" className="logo-dark">
                                        <Image src={logoDark} height={80} alt="logo dark" />
                                    </Link>
                                    <Link href="/dashboards/analytics" className="logo-light">
                                        <Image src={LogoLight} height={80} alt="logo light" />
                                    </Link>
                                </div>

                                <h2 className="fw-bold text-uppercase text-center fs-18">Set New Password</h2>
                                <p className="text-muted text-center mt-1 mb-4">
                                    Enter the reset code and your new password.
                                </p>

                                <div className="px-4">
                                    {renderAlert()}

                                    <form onSubmit={handleSubmit(onSubmit)} className="authentication-form">
                                        <div className="mb-3">
                                            <TextFormInput
                                                control={control}
                                                name="code"
                                                placeholder="Enter 6-digit reset code"
                                                className="bg-light bg-opacity-50 border-light py-2 text-center"
                                                label="Reset Code"
                                                disabled={loading}
                                                maxLength={6}
                                                style={{ fontSize: '1.2rem', letterSpacing: '0.3rem' }}
                                            />
                                        </div>

                                        <div className="mb-3">
                                            <div className="position-relative">
                                                <TextFormInput
                                                    control={control}
                                                    name="new_password"
                                                    type={showNewPassword ? "text" : "password"}
                                                    placeholder="Enter new password"
                                                    className="bg-light bg-opacity-50 border-light py-2 pe-5"
                                                    label="New Password"
                                                    disabled={loading}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                                                    onClick={toggleNewPasswordVisibility}
                                                    disabled={loading}
                                                    style={{ marginTop: '12px', zIndex: 10 }}
                                                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                                                >
                                                    <IconifyIcon
                                                        icon={showNewPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                                                        className="text-muted"
                                                        style={{ fontSize: '16px' }}
                                                    />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mb-3">
                                            <div className="position-relative">
                                                <TextFormInput
                                                    control={control}
                                                    name="confirm_password"
                                                    type={showConfirmPassword ? "text" : "password"}
                                                    placeholder="Confirm new password"
                                                    className="bg-light bg-opacity-50 border-light py-2 pe-5"
                                                    label="Confirm Password"
                                                    disabled={loading}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                                                    onClick={toggleConfirmPasswordVisibility}
                                                    disabled={loading}
                                                    style={{ marginTop: '12px', zIndex: 10 }}
                                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                                >
                                                    <IconifyIcon
                                                        icon={showConfirmPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                                                        className="text-muted"
                                                        style={{ fontSize: '16px' }}
                                                    />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mb-3 text-center d-grid">
                                            <Button
                                                variant="danger"
                                                type="submit"
                                                className="py-2"
                                                disabled={loading || !userId}
                                            >
                                                {loading ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        Updating Password...
                                                    </>
                                                ) : (
                                                    'Update Password'
                                                )}
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            </CardBody>
                        </Card>

                        <p className="mb-0 text-center">
                            Remember your password?{' '}
                            <Link
                                href="/auth/sign-in"
                                className="text-reset fw-bold ms-1"
                                style={{
                                    borderBottom: '1px dashed currentColor',
                                    textDecoration: 'none'
                                }}
                            >
                                Sign In
                            </Link>
                        </p>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default PasswordResetConfirm;