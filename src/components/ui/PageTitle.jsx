import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Link from 'next/link';
const PageTitle = ({
  title
}) => {
  useEffect(() => {
    if (title) {
      const expectedTitle = `NEXORA | ${title}`;
      if (typeof window !== 'undefined') {
        window.__customTitle = expectedTitle;
        document.title = expectedTitle;
      }
      return () => {
        if (typeof window !== 'undefined') {
          window.__customTitle = null;
        }
      };
    }
  }, [title]);

  return (
    <Row>
      <Col xs={12}>
        <div className="page-title-box">
          <h4 className="mb-0 fw-semibold">{title}</h4>
        </div>
      </Col>
    </Row>
  );
};
export default PageTitle;