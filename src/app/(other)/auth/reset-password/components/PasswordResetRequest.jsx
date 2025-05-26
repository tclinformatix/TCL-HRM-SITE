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
                    message: result.message,
                    user_id: result.user_id
                });

                // Store user_id for password reset confirmation
                if (result.user_id) {
                    localStorage.setItem('reset_user_id', result.user_id);
                }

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
            console.error('Password reset request error:', error);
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
        <div className="account-pages pt-2 pt-sm-5 pb-4 pb-sm-5">
            <Container>
                <Row className="justify-content-center">
                    <Col xl={5}>
                        <Card className="auth-card">
                            <CardBody className="px-3 py-5">
                                <div className="mx-auto mb-4 text-center auth-logo">
                                    <Link href="/dashboards/analytics" className="logo-dark">
                                        <Image src={logoDark} height={32} alt="logo dark" />
                                    </Link>
                                    <Link href="/dashboards/analytics" className="logo-light">
                                        <Image src={LogoLight} height={28} alt="logo light" />
                                    </Link>
                                </div>

                                <h2 className="fw-bold text-uppercase text-center fs-18">Reset Password</h2>
                                <p className="text-muted text-center mt-1 mb-4">
                                    Enter your Employee ID or email address and we'll send you a reset code.
                                </p>

                                <div className="px-4">
                                    {renderAlert()}

                                    <form onSubmit={handleSubmit(onSubmit)} className="authentication-form">
                                        <div className="mb-3">
                                            <TextFormInput
                                                control={control}
                                                name="identifier"
                                                placeholder="Enter Employee ID or Email"
                                                className="bg-light bg-opacity-50 border-light py-2"
                                                label="Employee ID or Email"
                                                disabled={loading}
                                            />
                                        </div>

                                        <div className="mb-3 text-center d-grid">
                                            <Button
                                                variant="danger"
                                                type="submit"
                                                className="py-2"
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

                        <p className="mb-0 text-center text-white">
                            Remember your password?{' '}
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

export default PasswordResetRequest;