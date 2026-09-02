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
import { Button, Card, CardBody, Col, Container, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { apiEndpoints, authUtils } from '@/utils/api';
import { showToast } from '@/utils/toast';

const SignUp = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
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
        showToast(result.message || 'Successfully created account. Redirecting...', 'success');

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
          showToast(result.message, 'danger');
        } else {
          showToast('Please check the form for validation errors.', 'danger');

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
      showToast('Network error. Please check your connection and try again.', 'danger');
    } finally {
      setLoading(false);
    }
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

                <h3 className="fw-bold text-center text-dark mb-1 auth-fade-in auth-delay-1">Create Account</h3>
                <p className="text-muted text-center fs-14 mb-4 auth-fade-in auth-delay-1">
                  Enter your Employee ID or Email to create your account
                </p>

                <form onSubmit={handleSubmit(onSubmit)} className="authentication-form">
                  <div className="mb-3 auth-fade-in auth-delay-2">
                    <TextFormInput
                      control={control}
                      name="employee_id_or_email"
                      placeholder="Enter Employee ID or Email"
                      className="bg-body border-light-subtle py-2.5 px-3 fs-14 rounded-3"
                      label="Employee ID or Email"
                      labelClassName="form-label"
                      disabled={loading}
                    />
                  </div>

                  <div className="mb-3 auth-fade-in auth-delay-2">
                    <div className="position-relative">
                      <TextFormInput
                        control={control}
                        name="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        className="bg-body border-light-subtle py-2.5 px-3 pe-5 fs-14 rounded-3"
                        label="Password"
                        labelClassName="form-label"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent auth-password-toggle"
                        onClick={togglePasswordVisibility}
                        disabled={loading}
                        style={{ marginTop: '12px', zIndex: 10, outline: 'none', boxShadow: 'none' }}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <IconifyIcon
                          icon={showPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                          className="text-muted auth-eye-icon"
                          style={{ fontSize: '18px' }}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="mb-3 auth-fade-in auth-delay-3">
                    <div className="position-relative">
                      <TextFormInput
                        control={control}
                        name="password_confirm"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your password"
                        className="bg-body border-light-subtle py-2.5 px-3 pe-5 fs-14 rounded-3"
                        label="Confirm Password"
                        labelClassName="form-label"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent auth-password-toggle"
                        onClick={toggleConfirmPasswordVisibility}
                        disabled={loading}
                        style={{ marginTop: '12px', zIndex: 10, outline: 'none', boxShadow: 'none' }}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        <IconifyIcon
                          icon={showConfirmPassword ? "solar:eye-closed-line-duotone" : "solar:eye-line-duotone"}
                          className="text-muted auth-eye-icon"
                          style={{ fontSize: '18px' }}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="mb-3 auth-fade-in auth-delay-3">
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        id="checkbox-signin"
                        required
                        disabled={loading}
                      />
                      <label className="form-check-label mb-0 fs-13 text-secondary ms-1" htmlFor="checkbox-signin">
                        I accept Terms and Conditions
                      </label>
                    </div>
                  </div>

                  <div className="mb-3 text-center d-grid auth-fade-in auth-delay-4">
                    <Button
                      type="submit"
                      className="btn-nexora py-2.5 fw-semibold rounded-3 border-0"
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
              </CardBody>
            </Card>

            <p className="mb-0 text-center text-muted mt-3 auth-fade-in auth-delay-5">
              Already have an account?{' '}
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

export default SignUp;