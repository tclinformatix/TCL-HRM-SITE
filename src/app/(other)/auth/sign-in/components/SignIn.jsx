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

                <h2 className="fw-bold text-uppercase text-center fs-18">Sign In</h2>
                <p className="text-muted text-center mt-1 mb-4">Enter your Employee ID or email address and password to access the system.</p>

                <div className="px-4">
                  <form className="authentication-form" onSubmit={login}>
                    <div className="mb-3">
                      <TextFormInput
                        control={control}
                        name="identifier"
                        placeholder="Enter Employee ID or Email"
                        className="bg-light bg-opacity-50 border-light py-2"
                        label="Employee ID or Email"
                        autoComplete="username"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        disabled={loading}
                      />
                    </div>

                    <div className="mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="form-label fw-medium text-dark">Password</label>
                        <Link
                          href="/auth/reset-password"
                          className="text-muted text-decoration-none fs-13"
                          style={{
                            borderBottom: '1px dashed currentColor',
                            lineHeight: '1',
                            zIndex: 20,
                            position: 'relative',
                          }}>
                          Reset password?
                        </Link>
                      </div>
                      <div className="position-relative">
                        <TextFormInput
                          control={control}
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Enter your password"
                          className="bg-light bg-opacity-50 border-light py-2 pe-5"
                          label=""
                          autoComplete="current-password"
                          autoCapitalize="off"
                          autoCorrect="off"
                          spellCheck={false}
                          disabled={loading}
                        />
                        <button
                          type="button"
                          className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 bg-transparent"
                          onClick={togglePasswordVisibility}
                          disabled={loading}
                          style={{ zIndex: 10 }}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          <IconifyIcon
                            icon={showPassword ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'}
                            className="text-muted"
                            style={{ fontSize: '16px' }}
                          />
                        </button>
                      </div>
                    </div>

                    <div className="mb-1 text-center d-grid">
                      <Button variant="danger" type="submit" className="py-2 fw-medium" disabled={loading}>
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
                </div>
              </CardBody>
            </Card>

            <p className="mb-0 text-center">
              New here?{' '}
              <Link href="/auth/sign-up" className="text-reset text-unline-dashed fw-bold ms-1">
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
