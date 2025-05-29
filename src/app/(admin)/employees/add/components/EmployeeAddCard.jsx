'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useState } from 'react';

const EmployeeAddCard = () => {
  // This would normally receive props from parent component or context
  const [previewData, setPreviewData] = useState({
    employee_full_name: "New Employee",
    employee_id: "EMP-XXXX",
    employee_status: "Active",
    employee_department_name: "To be assigned",
    employee_designation_name: "To be assigned",
    employee_company_name: "TechCorp Solutions",
    employee_photo: null
  });

  return (
    <Col xl={3} lg={12}>
      <Card className="overflow-hidden">
        <CardBody>
          <div className="customer-bg rounded position-relative">
            {previewData.employee_photo ? (
              <Image
                src={previewData.employee_photo}
                alt="employee"
                className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5"
                width={80}
                height={80}
              />
            ) : (
              <div className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5 bg-primary bg-opacity-10 d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '2rem' }} />
              </div>
            )}
          </div>
          <div className="mt-5 pt-3 ms-1">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="mb-0 text-dark fw-semibold">{previewData.employee_full_name}</h4>
              <div>
                <span className="badge bg-success text-white fs-12 px-2 py-1">{previewData.employee_status}</span>
              </div>
            </div>

            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Employee ID : </span> {previewData.employee_id}
            </p>
            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Department : </span> {previewData.employee_department_name}
            </p>
            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Designation : </span> {previewData.employee_designation_name}
            </p>
            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Company : </span> {previewData.employee_company_name}
            </p>

            <Row className="mt-3 justify-content-between">
              <Col lg={4}>
                <p className="fw-medium mb-2">Profile</p>
                <h5 className="mb-0 fw-semibold text-dark">0%</h5>
              </Col>
              <Col lg={4}>
                <p className="fw-medium mb-2">Documents</p>
                <h5 className="mb-0 fw-semibold text-dark">0</h5>
              </Col>
              <Col lg={4}>
                <p className="fw-medium mb-2">Status</p>
                <h5 className="mb-0 fw-semibold text-dark">New</h5>
              </Col>
            </Row>

            <h4 className="mt-3 fs-17">Quick Info :</h4>
            <div className="mt-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Basic Information</span>
                <span className="badge bg-warning text-dark fs-11">Incomplete</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Contact Information</span>
                <span className="badge bg-warning text-dark fs-11">Incomplete</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Personal Information</span>
                <span className="badge bg-danger text-white fs-11">Not Started</span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Educational Information</span>
                <span className="badge bg-danger text-white fs-11">Not Started</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-top">
              <div className="d-grid gap-2">
                <Button variant="outline-primary" size="sm">
                  <IconifyIcon icon="solar:eye-broken" className="me-1" />
                  Preview Profile
                </Button>
                <Button variant="outline-secondary" size="sm">
                  <IconifyIcon icon="solar:download-broken" className="me-1" />
                  Save as Draft
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
    </Col>
  );
};

export default EmployeeAddCard;