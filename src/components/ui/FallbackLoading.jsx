import { Spinner, Container, Row, Col } from 'react-bootstrap';

const FallbackLoading = ({
  message = "Loading...",
  showSpinner = true,
  fullHeight = true,
  variant = "primary",
  size = "lg"
}) => {
  const containerClass = fullHeight
    ? "d-flex justify-content-center align-items-center min-vh-100 bg-light"
    : "d-flex justify-content-center align-items-center py-5";

  const spinnerSize = size === 'lg' ? {
 width: '3rem',
height: '3rem' 
} :
    size === 'md' ? {
 width: '2rem',
height: '2rem' 
} :
      {
 width: '1.5rem',
height: '1.5rem' 
};

  return (
    <Container fluid className={containerClass}>
      <Row>
        <Col className="text-center">
          {showSpinner && (
            <Spinner
              animation="border"
              variant={variant}
              role="status"
              style={spinnerSize}
            >
              <span className="visually-hidden">Loading</span>
            </Spinner>
          )}
          {message && (
            <div className={showSpinner ? "mt-3" : ""}>
              <h5 className="text-muted mb-0">{message}</h5>
            </div>
          )}
        </Col>
      </Row>
    </Container>
  );
};

// Alternative compact version for inline usage
export const CompactLoading = ({ message = "Loading...", size = "sm" }) => {
  return (
    <div className="d-flex align-items-center justify-content-center py-3">
      <Spinner animation="border" size={size} className="me-2" />
      <span className="text-muted">{message}</span>
    </div>
  );
};

// Page-level loading component
export const PageLoading = ({ title = "Loading Page...", subtitle = null }) => {
  return (
    <Container fluid className="d-flex justify-content-center align-items-center min-vh-100 bg-light">
      <Row>
        <Col className="text-center">
          <div className="mb-4">
            <div className="spinner-grow text-primary" style={{
 width: '3rem',
height: '3rem' 
}} role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
          <h4 className="text-dark mb-2">{title}</h4>
          {subtitle && <p className="text-muted">{subtitle}</p>}
        </Col>
      </Row>
    </Container>
  );
};

export default FallbackLoading;