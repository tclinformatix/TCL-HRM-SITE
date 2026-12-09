'use client';

import logoDark from '@/assets/images/logo-dark.png';
import LogoLight from '@/assets/images/logo-light.png';
import { IconifyIcon, RHFTextInput, zodResolver } from '@/core';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Card, CardBody, Col, Container, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { authApi } from '../../_shared/authApi';

const verificationSchema = z.object({
    verification_code: z
        .string()
        .min(1, 'Please enter verification code')
        .regex(/^\d{6}$/, 'Verification code must be 6 digits')
});

const EmailVerification = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [apiResponse, setApiResponse] = useState(null);
    const [apiError, setApiError] = useState(null);
    const [userId, setUserId] = useState(null);

    useEffect(() => {
        document.body.classList.add('authentication-bg');

        const pendingUserId = localStorage.getItem('pending_user_id');
        if (!pendingUserId) {
            // No pending verification, redirect to signup
            router.push('/auth/sign-up');
            return;
        }

        setUserId(pendingUserId);

        return () => {
            document.body.classList.remove('authentication-bg');
        };
    }, [router]);

    const {
        handleSubmit,
        control,
        setError,
        reset
    } = useForm({
        resolver: zodResolver(verificationSchema),
        defaultValues: {
            verification_code: ''
        }
    });

    const onSubmit = async (data) => {
        if (!userId) {
            setApiError({
                type: 'general',
                message: 'User ID not found. Please sign up again.'
            });
            return;
        }

        setLoading(true);
        setApiError(null);
        setApiResponse(null);

        try {
            const { ok, data: result } = await authApi.verifyEmail({
                user_id: userId,
                verification_code: data.verification_code
            });

            if (ok) {
                // Success response (200)
                setApiResponse({
                    type: 'success',
                    message: result.message
                });

                // Clear form
                reset();

                // Redirect to dashboard after delay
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
                    setApiError({
                        type: 'validation',
                        errors: result
                    });

                    // Set form errors
                    Object.keys(result).forEach(field => {
                        if (field === 'verification_code') {
                            setError(field, {
                                type: 'server',
                                message: Array.isArray(result[field]) ? result[field][0] : result[field]
                            });
                        }
                    });
                }
            }
        } catch (error) {
            // console.error('Verification error:', error);
            setApiError({
                type: 'network',
                message: 'Network error. Please check your connection and try again.'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleResendCode = async () => {
        if (!userId) {
            setApiError({
                type: 'general',
                message: 'User ID not found. Please sign up again.'
            });
            return;
        }

        setResendLoading(true);
        setApiError(null);

        try {
            const { ok, data: result } = await authApi.resendVerification({
                user_id: userId
            });

            if (ok) {
                setApiResponse({
                    type: 'info',
                    message: result.message
                });
            } else {
                setApiError({
                    type: 'general',
                    message: result.error || 'Failed to resend verification code'
                });
            }
        } catch (error) {
            // console.error('Resend error:', error);
            setApiError({
                type: 'network',
                message: 'Network error. Please try again.'
            });
        } finally {
            setResendLoading(false);
        }
    };

    const renderAlert = () => {
        if (apiResponse) {
            const variant = apiResponse.type === 'success' ? 'success' : 'info';
            const icon = apiResponse.type === 'success' ? 'solar:check-circle-bold' : 'solar:info-circle-bold';

            return (
                <Alert variant={variant} className="mb-3">
                    <div className="d-flex align-items-center">
                        <IconifyIcon icon={icon} className="me-2" />
                        {apiResponse.message}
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

                                <h2 className="fw-bold text-uppercase text-center fs-18">Verify Email</h2>
                                <p className="text-muted text-center mt-1 mb-4">
                                    Please enter the 6-digit verification code sent to your email addresses
                                </p>

                                <div className="px-4">
                                    {renderAlert()}

                                    <form onSubmit={handleSubmit(onSubmit)} className="authentication-form">
                                        <div className="mb-3">
                                            <RHFTextInput
                                                control={control}
                                                name="verification_code"
                                                placeholder="Enter 6-digit code"
                                                inputClassName="bg-light bg-opacity-50 border-light py-2 text-center"
                                                label="Verification Code"
                                                labelClassName="form-label"
                                                disabled={loading}
                                                maxLength={6}
                                                style={{ fontSize: '1.5rem', letterSpacing: '0.5rem' }}
                                            />
                                        </div>

                                        <div className="mb-3 text-center d-grid">
                                            <Button
                                                type="submit"
                                                className="btn-nexora py-2.5 fw-semibold rounded-3 border-0"
                                                disabled={loading || !userId}
                                            >
                                                {loading ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        Verifying...
                                                    </>
                                                ) : (
                                                    'Verify Email'
                                                )}
                                            </Button>
                                        </div>

                                        <div className="text-center">
                                            <Button
                                                variant="link"
                                                onClick={handleResendCode}
                                                disabled={resendLoading || !userId}
                                                className="text-muted p-0"
                                            >
                                                {resendLoading ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        Sending...
                                                    </>
                                                ) : (
                                                    "Didn't receive code? Resend"
                                                )}
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            </CardBody>
                        </Card>

                        <p className="mb-0 text-center">
                            Back to{' '}
                            <Link
                                href="/auth/sign-in"
                                className="text-reset text-unline-dashed fw-bold ms-1"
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

export default EmailVerification;