'use client'

import logoDark from '@/assets/images/logo-dark.png'
import LogoLight from '@/assets/images/logo-light.png'
import TextFormInput from '@/components/form/TextFormInput'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Card, CardBody, Col, Container, Row, Spinner } from 'react-bootstrap'
import useSignIn from './useSignIn'
import { authUtils } from '@/utils/api'

const SignIn = () => {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    document.body.classList.add('authentication-bg')

    // Check if user is already authenticated - redirect if they are
    if (authUtils.isAuthenticated()) {
      router.push('/dashboards/analytics')
      return
    }

    return () => {
      document.body.classList.remove('authentication-bg')
    }
  }, [router])

  const { loading, login, control, errors } = useSignIn()

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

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

                <h3 className="fw-bold text-center text-dark mb-1 auth-fade-in auth-delay-1">Sign In</h3>
                <p className="text-muted text-center fs-14 mb-4 auth-fade-in auth-delay-1">
                  Enter your Employee ID or email address and password to access the system.
                </p>

                <form className="authentication-form" onSubmit={login}>
                  <div className="mb-3 auth-fade-in auth-delay-2">
                    <TextFormInput
                      control={control}
                      name="identifier"
                      placeholder="Enter Employee ID or Email"
                      className="bg-body border-light-subtle py-2.5 px-3 fs-14 rounded-3"
                      label="Employee ID or Email"
                      labelClassName="form-label"
                      autoComplete="username"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      disabled={loading}
                    />
                  </div>

                  <div className="mb-4 auth-fade-in auth-delay-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <label className="form-label mb-0">Password</label>
                      <Link
                        href="/auth/reset-password"
                        className="auth-link text-primary text-decoration-none fs-13 fw-semibold"
                        style={{
                          zIndex: 20,
                          position: 'relative',
                        }}>
                        Reset password?
                      </Link>
                    </div>
                    <div>
                      <div className="position-relative">
                        <TextFormInput
                          control={control}
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Enter your password"
                          className="bg-body border-light-subtle py-2.5 px-3 pe-5 fs-14 rounded-3"
                          label=""
                          autoComplete="current-password"
                          autoCapitalize="off"
                          autoCorrect="off"
                          spellCheck={false}
                          disabled={loading}
                        />
                        <button
                          type="button"
                          className="btn btn-link position-absolute end-0 p-0 border-0 bg-transparent auth-password-toggle me-2"
                          onClick={togglePasswordVisibility}
                          disabled={loading}
                          style={{ top: '21px', transform: 'translateY(-50%)', zIndex: 10, outline: 'none', boxShadow: 'none' }}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          <IconifyIcon
                            icon={showPassword ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'}
                            className="text-muted auth-eye-icon"
                            style={{ fontSize: '18px' }}
                          />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mb-3 text-center d-grid auth-fade-in auth-delay-4">
                    <Button type="submit" className="btn-nexora py-2.5 fw-semibold rounded-3 border-0" disabled={loading}>
                      {loading ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" />
                          Signing In...
                        </>
                      ) : (
                        'Sign In'
                      )}
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>

            <p className="mb-0 text-center text-muted mt-3 auth-fade-in auth-delay-5">
              New here?{' '}
              <Link href="/auth/sign-up" className="auth-link text-primary text-decoration-none fw-bold ms-1">
                Sign Up
              </Link>
            </p>
          </Col>
        </Row>
      </Container>
    </div>
  )
}

export default SignIn
