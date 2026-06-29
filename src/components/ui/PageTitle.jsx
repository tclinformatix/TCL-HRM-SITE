import { Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Link from 'next/link';
const PageTitle = ({
  title
}) => {
  return <Row>
    <Col xs={12}>
      <div className="page-title-box">
        <h4 className="mb-0 fw-semibold">{title}</h4>
      </div>
    </Col>
  </Row>;
};
export default PageTitle;