'use client';

import logoDark from '@/assets/images/logo-dark.png';
import LogoLight from '@/assets/images/logo-light.png';
import TextFormInput from '@/components/form/TextFormInput';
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

const PasswordResetRequest = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [apiResponse, setApiResponse] = useState(null);
    const [apiError, setApiError] = useState(null);

    useEffect(() => {
        document.body.classList.add('authentication-bg');

        // Check if user is already authenticated - redirect if they are
        if (authUtils.isAuthenticated()) {
            router.push('/dashboards/analytics');
            return;
        }

        return () => {
            document.body.classList.remove('authentication-bg');
        };
    }, [router]);

    const resetRequestSchema = yup.object({
        identifier: yup
            .string()
            .required('Please enter your Employee ID or Email')
            .min(1, 'Employee ID or Email is required')
    });

    const {
        handleSubmit,
        control,
        formState: { errors },
        reset
    } = useForm({
        resolver: yupResolver(resetRequestSchema),
        defaultValues: {
            identifier: ''
        }
    });

    const onSubmit = async (data) => {
        setLoading(true);
        setApiError(null);
        setApiResponse(null);

        try {
            const response = await fetch(apiEndpoints.auth.passwordResetRequest, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    identifier: data.identifier
                }),
            });

            const result = await response.json();

            if (response.ok) {
                // Success response (200)
                setApiResponse({
                    type: 'success',
                    message: result.message
                });

                // The confirm step sends the same identifier back; the server no
                // longer returns an account id (that revealed whether one existed).
                sessionStorage.setItem('reset_identifier', data.identifier.trim());

                // Clear form
                reset();

                // Redirect to password reset confirm page after delay
                setTimeout(() => {
                    router.push('/auth/reset-password-confirm');
                }, 3000);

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
                }
            }
        } catch (error) {
            // console.error('Password reset request error:', error);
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
                                Redirecting to verification page...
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
        <div className="account-pages pt-2 pt-sm-5 pb-4 pb-sm-5 position-relative overflow-hidden">
            {/* Ambient Animated Background Glow Orbs */}
            <div className="auth-bg-shapes">
                <div className="auth-shape auth-shape-1" />
                <div className="auth-shape auth-shape-2" />
                <div className="auth-shape auth-shape-3" />
            </div>

            <Container className="position-relative" style={{ zIndex: 2 }}>
                <Row className="justify-content-center">
                    <Col xl={5} lg={6} md={8} sm={10}>
                        <Card className="auth-card border-0 shadow-lg rounded-4 overflow-hidden">
                            <CardBody className="p-4 p-sm-5">
                                <div className="mx-auto mb-4 text-center auth-logo">
                                    <Link href="/dashboards/analytics" className="logo-dark">
                                        <Image src={logoDark} height={80} alt="logo dark" priority />
                                    </Link>
                                    <Link href="/dashboards/analytics" className="logo-light">
                                        <Image src={LogoLight} height={80} alt="logo light" priority />
                                    </Link>
                                </div>

                                <h3 className="fw-bold text-center text-dark mb-1 auth-fade-in auth-delay-1">Reset Password</h3>
                                <p className="text-muted text-center fs-14 mb-4 auth-fade-in auth-delay-1">
                                    Enter your Employee ID or email address and we&apos;ll send you a reset code.
                                </p>

                                <div>
                                    {renderAlert()}

                                    <form onSubmit={handleSubmit(onSubmit)} className="authentication-form">
                                        <div className="mb-3 auth-fade-in auth-delay-2">
                                            <TextFormInput
                                                control={control}
                                                name="identifier"
                                                placeholder="Enter Employee ID or Email"
                                                className="bg-body border-light-subtle py-2.5 px-3 fs-14 rounded-3"
                                                label="Employee ID or Email"
                                                labelClassName="form-label"
                                                disabled={loading}
                                            />
                                        </div>

                                        <div className="mb-3 text-center d-grid auth-fade-in auth-delay-3">
                                            <Button
                                                type="submit"
                                                className="btn-nexora py-2.5 fw-semibold rounded-3 border-0"
                                                disabled={loading}
                                            >
                                                {loading ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        Sending Reset Code...
                                                    </>
                                                ) : (
                                                    'Send Reset Code'
                                                )}
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            </CardBody>
                        </Card>

                        <p className="mb-0 text-center text-muted mt-3 auth-fade-in auth-delay-4">
                            Remember your password?{' '}
                            <Link
                                href="/auth/sign-in"
                                className="auth-link text-primary text-decoration-none fw-bold ms-1"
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

export default PasswordResetRequest;