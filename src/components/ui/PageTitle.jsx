import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Link from 'next/link';
const PageTitle = ({
  title
}) => {
  useEffect(() => {
    if (title) {
      const updateTitle = () => {
        document.title = `NEXORA | ${title}`;
      };
      updateTitle();
      
      // Defer the update to execute in the next tick, ensuring it overrides Next.js metadata sync
      const timer = setTimeout(updateTitle, 100);
      return () => clearTimeout(timer);
    }
  }, [title]);

  return <Row>
    <Col xs={12}>
      <div className="page-title-box">
        <h4 className="mb-0 fw-semibold">{title}</h4>
      </div>
    </Col>
  </Row>;
};
export default PageTitle;