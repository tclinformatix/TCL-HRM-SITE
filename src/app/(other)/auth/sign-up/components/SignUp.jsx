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

const SignUp = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [apiResponse, setApiResponse] = useState(null);
  const [apiError, setApiError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    document.body.classList.add('authentication-bg');

    // Check if user has valid token - redirect if authenticated
    if (authUtils.isAuthenticated()) {
      router.push('/dashboards/analytics');
      return;
    }

    return () => {
      document.body.classList.remove('authentication-bg');
    };
  }, [router]);

  const signupSchema = yup.object({
    employee_id_or_email: yup
      .string()
      .required('Please enter Employee ID or Email')
      .min(1, 'Employee ID or Email is required'),
    password: yup
      .string()
      .required('Please enter password')
      .min(8, 'Password must be at least 8 characters'),
    password_confirm: yup
      .string()
      .required('Please confirm your password')
      .oneOf([yup.ref('password')], 'Passwords must match')
  });

  const {
    handleSubmit,
    control,
    formState: { errors },
    setError,
    reset
  } = useForm({
    resolver: yupResolver(signupSchema),
    defaultValues: {
      employee_id_or_email: '',
      password: '',
      password_confirm: ''
    }
  });

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setApiError(null);
    setApiResponse(null);

    try {
      const response = await fetch(apiEndpoints.auth.signup, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employee_id_or_email: data.employee_id_or_email,
          password: data.password,
          password_confirm: data.password_confirm
        }),
      });

      const result = await response.json();

      if (response.ok) {
        // Success response (201)
        setApiResponse({
          type: 'success',
          message: result.message,
          user_id: result.user_id
        });

        // Store user_id for verification step
        localStorage.setItem('pending_user_id', result.user_id);

        // Clear form
        reset();

        // Redirect to email verification page after a delay
        setTimeout(() => {
          router.push('/auth/verify-email');
        }, 2000);

      } else {
        // Error response (400/412)
        if (result.message) {
          // General error message
          setApiError({
            type: 'general',
            message: result.message
          });
        } else {
          // Field-specific validation errors
          setApiError({
            type: 'validation',
            errors: result
          });

          // Set form errors for specific fields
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
      // console.error('Signup error:', error);
      setApiError({
        type: 'network',
        message: 'Network error. Please check your connection and try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  const renderErrorAlert = () => {
    if (!apiError) return null;

    let errorMessage = '';

    switch (apiError.type) {
      case 'general':
        errorMessage = apiError.message;
        break;
      case 'validation':
        errorMessage = 'Please check the form for errors.';
        break;
      case 'network':
        errorMessage = apiError.message;
        break;
      default:
        errorMessage = 'An unexpected error occurred.';
    }

    return (
      <Alert variant="danger" className="mb-3">
        <div className="d-flex align-items-center">
          <IconifyIcon icon="solar:danger-circle-bold" className="me-2" />
          {errorMessage}
        </div>
      </Alert>
    );
  };

  const renderSuccessAlert = () => {
    if (!apiResponse || apiResponse.type !== 'success') return null;

    return (
      <Alert variant="success" className="mb-3">
        <div className="d-flex align-items-center">
          <IconifyIcon icon="solar:check-circle-bold" className="me-2" />
          <div>
            <div>{apiResponse.message}</div>
            <small className="text-muted">
              User ID: {apiResponse.user_id}
            </small>
          </div>
        </div>
      </Alert>
    );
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

                <h2 className="fw-bold text-uppercase text-center fs-18">Create Account</h2>
                <p className="text-muted text-center mt-1 mb-4">
                  Enter your Employee ID or Email to create your account
                </p>

                <div className="px-4">
                  {renderErrorAlert()}
                  {renderSuccessAlert()}

                  <form onSubmit={handleSubmit(onSubmit)} className="authentication-form">
                    <div className="mb-3">
                      <TextFormInput
                        control={control}
                        name="employee_id_or_email"
                        placeholder="Enter Employee ID or Email"
                        className="bg-light bg-opacity-50 border-light py-2"
                        label="Employee ID or Email"
                        disabled={loading}
                      />
                    </div>

                    <div className="mb-3">
                      <div className="position-relative">
                        <TextFormInput
                          control={control}
                          name="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          className="bg-light bg-opacity-50 border-light py-2 pe-5"
                          label="Password"
                          disabled={loading}
                        />
                        <button
                          type="button"
                          className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                          onClick={togglePasswordVisibility}
                          disabled={loading}
                          style={{
 marginTop: '12px',
zIndex: 10 
}}
                        >
                          <IconifyIcon
                            icon={showPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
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
                          name="password_confirm"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          className="bg-light bg-opacity-50 border-light py-2 pe-5"
                          label="Confirm Password"
                          disabled={loading}
                        />
                        <button
                          type="button"
                          className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                          onClick={toggleConfirmPasswordVisibility}
                          disabled={loading}
                          style={{
 marginTop: '12px',
zIndex: 10 
}}
                        >
                          <IconifyIcon
                            icon={showConfirmPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                            className="text-muted"
                            style={{ fontSize: '16px' }}
                          />
                        </button>
                      </div>
                    </div>

                    <div className="mb-3">
                      <div className="form-check">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          id="checkbox-signin"
                          required
                          disabled={loading}
                        />
                        <label className="form-check-label" htmlFor="checkbox-signin">
                          I accept Terms and Conditions
                        </label>
                      </div>
                    </div>

                    <div className="mb-1 text-center d-grid">
                      <Button
                        variant="danger"
                        type="submit"
                        className="py-2"
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Creating Account...
                          </>
                        ) : (
                          'Create Account'
                        )}
                      </Button>
                    </div>
                  </form>
                </div>
              </CardBody>
            </Card>

            <p className="mb-0 text-center">
              Already have an account?{' '}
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

export default SignUp;