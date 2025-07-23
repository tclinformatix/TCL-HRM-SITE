'use client';

import TextFormInput from '@/components/from/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { Alert, Button, Card, CardBody, CardHeader, Col, Container, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { apiEndpoints } from '@/utils/api';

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
            .min(8, 'Password must be at least 8 characters'),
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
            const token = localStorage.getItem('access_token');

            const response = await fetch(`${apiEndpoints.auth.login.replace('/login/', '/change-password/')}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    current_password: data.current_password,
                    new_password: data.new_password,
                    new_password_confirm: data.new_password_confirm
                }),
            });

            const result = await response.json();

            if (response.ok) {
                // Success response
                setApiResponse({
                    type: 'success',
                    message: 'Password changed successfully!'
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
            // console.error('Change password error:', error);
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
        <Container fluid>
            <Row className="justify-content-center">
                <Col xl={6} lg={8}>
                    <Card>
                        <CardHeader className="bg-light">
                            <div className="d-flex align-items-center">
                                <IconifyIcon icon="solar:lock-keyhole-bold" className="me-2 fs-20" />
                                <h5 className="mb-0">Change Password</h5>
                            </div>
                        </CardHeader>

                        <CardBody className="p-4">
                            <p className="text-muted mb-4">
                                Please enter your current password and choose a new secure password.
                            </p>

                            {renderAlert()}

                            <form onSubmit={handleSubmit(onSubmit)}>
                                <div className="mb-3">
                                    <div className="position-relative">
                                        <TextFormInput
                                            control={control}
                                            name="current_password"
                                            type={showCurrentPassword ? "text" : "password"}
                                            placeholder="Enter current password"
                                            className="form-control pe-5"
                                            label="Current Password"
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
                                                style={{ fontSize: '16px' }}
                                            />
                                        </button>
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <div className="position-relative">
                                        <TextFormInput
                                            control={control}
                                            name="new_password"
                                            type={showNewPassword ? "text" : "password"}
                                            placeholder="Enter new password"
                                            className="form-control pe-5"
                                            label="New Password"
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
                                                style={{ fontSize: '16px' }}
                                            />
                                        </button>
                                    </div>
                                    <small className="text-muted">
                                        Password must be at least 8 characters long.
                                    </small>
                                </div>

                                <div className="mb-4">
                                    <div className="position-relative">
                                        <TextFormInput
                                            control={control}
                                            name="new_password_confirm"
                                            type={showConfirmPassword ? "text" : "password"}
                                            placeholder="Confirm new password"
                                            className="form-control pe-5"
                                            label="Confirm New Password"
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
                                                style={{ fontSize: '16px' }}
                                            />
                                        </button>
                                    </div>
                                </div>

                                <div className="d-flex justify-content-end gap-2">
                                    <Button
                                        variant="secondary"
                                        onClick={() => reset()}
                                        disabled={loading}
                                    >
                                        Reset Form
                                    </Button>

                                    <Button
                                        variant="primary"
                                        type="submit"
                                        disabled={loading}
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
                            </form>
                        </CardBody>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default ChangePassword;