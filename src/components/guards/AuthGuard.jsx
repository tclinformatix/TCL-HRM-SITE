'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Spinner, Container, Row, Col } from 'react-bootstrap';
import { authUtils } from '@/utils/api';

const AuthGuard = ({
    children,
    fallback = null,
    redirectTo = null,
    requireVerification = true
}) => {
    const router = useRouter();
    const pathname = usePathname();
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        let mounted = true;

        const checkAuth = async () => {
            try {
                const sessionValid = await authUtils.ensureValidSession();

                if (!mounted) return;

                setIsAuthenticated(sessionValid);

                if (!sessionValid) {
                    const fullPath = typeof window !== 'undefined' ? (window.location.pathname + window.location.search) : pathname;
                    const redirectUrl = redirectTo || `/auth/sign-in?redirectTo=${encodeURIComponent(fullPath)}`;
                    router.push(redirectUrl);
                }

                setIsLoading(false);
            } catch (error) {
                console.error('Auth check error:', error);
                if (mounted) {
                    authUtils.clearAuthData();
                    const fullPath = typeof window !== 'undefined' ? (window.location.pathname + window.location.search) : pathname;
                    const redirectUrl = redirectTo || `/auth/sign-in?redirectTo=${encodeURIComponent(fullPath)}`;
                    router.push(redirectUrl);
                    setIsLoading(false);
                }
            }
        };

        checkAuth();

        return () => {
            mounted = false;
        };
    }, [router, pathname, redirectTo]);

    // Custom fallback or default loading spinner
    const defaultFallback = (
        <Container fluid className="d-flex justify-content-center align-items-center min-vh-100 bg-light">
            <Row>
                <Col className="text-center">
                    <Spinner animation="border" variant="primary" role="status" style={{ width: '3rem', height: '3rem' }}>
                        <span className="visually-hidden">Loading...</span>
                    </Spinner>
                    <div className="mt-3">
                        <h5 className="text-muted">Verifying authentication...</h5>
                    </div>
                </Col>
            </Row>
        </Container>
    );

    if (isLoading) {
        return fallback || defaultFallback;
    }

    if (!isAuthenticated) {
        return fallback || defaultFallback; // Show loading while redirect is happening
    }

    return children;
};

// Higher-order component version for easier usage
export const withAuthGuard = (WrappedComponent, options = {}) => {
    const AuthGuardedComponent = (props) => {
        return (
            <AuthGuard {...options}>
                <WrappedComponent {...props} />
            </AuthGuard>
        );
    };

    AuthGuardedComponent.displayName = `withAuthGuard(${WrappedComponent.displayName || WrappedComponent.name})`;
    return AuthGuardedComponent;
};

export default AuthGuard;

// Usage examples:
//
// 1. Basic usage:
// const DashboardPage = () => {
//   return (
//     <AuthGuard>
//       <YourDashboardContent />
//     </AuthGuard>
//   );
// };
//
// 2. With custom fallback:
// const DashboardPage = () => {
//   return (
//     <AuthGuard fallback={<CustomLoadingComponent />}>
//       <YourDashboardContent />
//     </AuthGuard>
//   );
// };
//
// 3. Using HOC:
// const DashboardPage = withAuthGuard(() => {
//   return <YourDashboardContent />;
// });