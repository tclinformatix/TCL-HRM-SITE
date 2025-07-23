import Image from 'next/image';
import { Col, Container, Row } from 'react-bootstrap';
import Link from 'next/link';
import { currentYear } from '@/context/constants';
import companyLogo from '../../assets/images/tcl_informatix_logo.png';

const Footer = () => {
  return (
    <footer className="footer">
      <Container fluid>
        <Row>
          <Col xs={12} className="text-center">
            {currentYear} © All rights reserved by TCL Informatix{' '}
            <Link href="https://site.tclinformatix.com/" className="footer-logo-link" target="_blank">
              <Image
                src={companyLogo.src}
                alt="TCL Informatix Logo"
                className="footer-logo"
                style={{
                  height: '4.5em',
                  width: 'auto',
                  verticalAlign: 'middle',
                  display: 'inline-block'
                }}
                width={"100"}
                height={"45"}
              />
            </Link>
          </Col>
        </Row>
      </Container>
    </footer>
  );
};

export default Footer;