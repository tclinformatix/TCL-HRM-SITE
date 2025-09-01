'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import { Button, Card, CardBody, Col, Row, Badge } from 'react-bootstrap';

const EmployeeAddCard = ({
  formData,
  photoPreview,
  completedTabs,
  companies,
  departments,
  designations,
  locations,
  // ✅ PERMISSIONS: Accept permissions prop
  uiPermissions = { canView: false, canCreate: false, isReadOnly: true }
}) => {
  // Build full name from form data
  const getFullName = () => {
    const parts = [
      formData?.employee_first_name,
      formData?.employee_middle_name,
      formData?.employee_last_name
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : 'New Employee';
  };

  // Get company name - More robust handling
  const getCompanyName = () => {
    if (formData?.employee_company && Array.isArray(companies) && companies.length > 0) {
      const company = companies.find(c => c.id && c.id.toString() === formData.employee_company.toString());
      return company?.name || 'To be assigned';
    }
    return 'To be assigned';
  };

  // Get department name - More robust handling
  const getDepartmentName = () => {
    if (formData?.employee_department && Array.isArray(departments) && departments.length > 0) {
      const department = departments.find(d => d.id && d.id.toString() === formData.employee_department.toString());
      return department?.name || 'To be assigned';
    }
    return 'To be assigned';
  };

  // Get designation name - More robust handling
  const getDesignationName = () => {
    if (formData?.employee_designation && Array.isArray(designations) && designations.length > 0) {
      const designation = designations.find(d => d.id && d.id.toString() === formData.employee_designation.toString());
      return designation?.title || 'To be assigned';
    }
    return 'To be assigned';
  };

  // Get appointment location name - More robust handling
  const getAppointmentLocationName = () => {
    if (formData?.employee_appointment_location && Array.isArray(locations) && locations.length > 0) {
      const location = locations.find(l => l.id && l.id.toString() === formData.employee_appointment_location.toString());
      return location ? `${location.name} - ${location.location_type}` : 'Location assigned';
    }
    return 'Not assigned';
  };

  // Get working location name - More robust handling
  const getWorkingLocationName = () => {
    if (formData?.employee_working_location && Array.isArray(locations) && locations.length > 0) {
      const location = locations.find(l => l.id && l.id.toString() === formData.employee_working_location.toString());
      return location ? `${location.name} - ${location.location_type}` : 'Location assigned';
    }
    return 'Not assigned';
  };

  // Calculate completion percentage
  const getCompletionPercentage = () => {
    const totalTabs = 9; // Updated to 9 tabs: basic, personal, contact, education, work_experience, nationality, medical, police_case, bank
    const completedCount = Object.values(completedTabs || {}).filter(Boolean).length;
    return Math.round((completedCount / totalTabs) * 100);
  };

  // Get tab status
  const getTabStatus = (tabKey) => {
    if (completedTabs?.[tabKey]) {
      return { label: 'Complete', class: 'bg-success text-white' };
    }
    // Check if any fields are filled for this tab
    const hasData = checkTabHasData(tabKey);
    if (hasData) {
      return { label: 'In Progress', class: 'bg-warning text-dark' };
    }
    return { label: 'Not Started', class: 'bg-danger text-white' };
  };

  const checkTabHasData = (tabKey) => {
    if (!formData) return false;

    switch (tabKey) {
      case 'basic':
        return !!(formData.employee_id || formData.employee_first_name || formData.employee_last_name);
      case 'personal':
        return !!(formData.employee_gender || formData.employee_fathers_name || formData.employee_date_of_birth);
      case 'contact':
        return !!(formData.employee_personal_contact_no || formData.employee_personal_email);
      case 'education':
        return !!(formData.employee_highest_achieved_degree || formData.employee_highest_achieving_institution_name);
      case 'work_experience':
        return !!(formData.employee_previous_organization_name || formData.employee_previous_organization_designation);
      case 'nationality':
        return !!(formData.employee_nationality || formData.employee_national_id);
      case 'medical':
        return !!(formData.asthma_history || formData.diabetes_history || formData.allergy_history);
      case 'police_case':
        return !!(formData.police_case_history || formData.police_case_description);
      case 'bank':
        return !!(formData.bank_name || formData.account_number);
      case 'salary_structure':
        return !!(formData.salary_structure || formData.salary_effective_from);
      default:
        return false;
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Active':
        return 'bg-success text-white';
      case 'Inactive':
        return 'bg-secondary text-white';
      case 'On Leave':
        return 'bg-warning text-dark';
      case 'Resigned':
        return 'bg-danger text-white';
      case 'Terminated':
        return 'bg-danger text-white';
      case 'Retired':
        return 'bg-info text-white';
      default:
        return 'bg-success text-white';
    }
  };

  // Count uploaded files
  const getDocumentCount = () => {
    let count = 0;
    if (photoPreview) count++;
    // You can extend this to count other uploaded documents if needed
    return count;
  };

  return (
    <Col xl={3} lg={12}>
      <Card className="overflow-hidden">
        <CardBody>
          <div className="customer-bg rounded position-relative">
            {photoPreview ? (
              <Image
                src={photoPreview}
                alt="employee"
                className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5"
                width={80}
                height={80}
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div className="avatar-xl border border-light border-3 rounded-circle position-absolute top-100 start-0 translate-middle ms-5 bg-primary bg-opacity-10 d-flex align-items-center justify-content-center">
                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '2rem' }} />
              </div>
            )}
          </div>
          <div className="mt-5 pt-3 ms-1">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="mb-0 text-dark fw-semibold">{getFullName()}</h4>
              <div className="d-flex gap-1">
                <span className={`badge fs-12 px-2 py-1 ${getStatusBadgeClass(formData?.employee_status || 'Active')}`}>
                  {formData?.employee_status || 'Active'}
                </span>
              </div>
            </div>

            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Employee ID : </span> {formData?.employee_id || 'EMP-XXXX'}
            </p>
            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Department : </span> {getDepartmentName()}
            </p>
            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Designation : </span> {getDesignationName()}
            </p>
            <p className="text-muted fw-medium fs-14 mb-1">
              <span className="text-dark me-1">Company : </span> {getCompanyName()}
            </p>

            <Row className="mt-3 justify-content-between">
              <Col lg={4}>
                <p className="fw-medium mb-2">Profile</p>
                <h5 className="mb-0 fw-semibold text-dark">{getCompletionPercentage()}%</h5>
              </Col>
              <Col lg={4}>
                <p className="fw-medium mb-2">Documents</p>
                <h5 className="mb-0 fw-semibold text-dark">{getDocumentCount()}</h5>
              </Col>
              <Col lg={4}>
                <p className="fw-medium mb-2">Status</p>
                <h5 className="mb-0 fw-semibold text-dark">
                  {getCompletionPercentage() === 100 ? 'Complete' : 'Draft'}
                </h5>
              </Col>
            </Row>

            <h4 className="mt-3 fs-17">Quick Info :</h4>
            <div className="mt-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Basic Information</span>
                <span className={`badge fs-11 ${getTabStatus('basic').class}`}>
                  {getTabStatus('basic').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Personal Information</span>
                <span className={`badge fs-11 ${getTabStatus('personal').class}`}>
                  {getTabStatus('personal').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Contact Information</span>
                <span className={`badge fs-11 ${getTabStatus('contact').class}`}>
                  {getTabStatus('contact').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Educational Information</span>
                <span className={`badge fs-11 ${getTabStatus('education').class}`}>
                  {getTabStatus('education').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Work Experience</span>
                <span className={`badge fs-11 ${getTabStatus('work_experience').class}`}>
                  {getTabStatus('work_experience').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Nationality Information</span>
                <span className={`badge fs-11 ${getTabStatus('nationality').class}`}>
                  {getTabStatus('nationality').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Medical & Legal</span>
                <span className={`badge fs-11 ${getTabStatus('medical').class}`}>
                  {getTabStatus('medical').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Police Case Information</span>
                <span className={`badge fs-11 ${getTabStatus('police_case').class}`}>
                  {getTabStatus('police_case').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Bank Information</span>
                <span className={`badge fs-11 ${getTabStatus('bank').class}`}>
                  {getTabStatus('bank').label}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted fs-14">Salary Structure</span>
                <span className={`badge fs-11 ${getTabStatus('salary_structure').class}`}>
                  {getTabStatus('salary_structure').label}
                </span>
              </div>
            </div>

            {/* Additional Info Section */}
            {(formData?.employee_personal_email || formData?.employee_personal_contact_no) && (
              <div className="mt-3">
                <h4 className="fs-17">Contact Info :</h4>
                <div className="mt-2">
                  {formData?.employee_personal_email && (
                    <p className="text-muted fw-medium fs-14 mb-1">
                      <IconifyIcon icon="solar:letter-broken" className="me-2" />
                      {formData.employee_personal_email}
                    </p>
                  )}
                  {formData?.employee_personal_contact_no && (
                    <p className="text-muted fw-medium fs-14 mb-1">
                      <IconifyIcon icon="solar:phone-broken" className="me-2" />
                      {formData.employee_personal_contact_no}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Location Info */}
            {(formData?.employee_appointment_location || formData?.employee_working_location) && (
              <div className="mt-3">
                <h4 className="fs-17">Location Info :</h4>
                <div className="mt-2">
                  {formData?.employee_appointment_location && (
                    <p className="text-muted fw-medium fs-14 mb-1">
                      <span className="text-dark me-1">Appointment : </span> {getAppointmentLocationName()}
                    </p>
                  )}
                  {formData?.employee_working_location && (
                    <p className="text-muted fw-medium fs-14 mb-1">
                      <span className="text-dark me-1">Working : </span> {getWorkingLocationName()}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Additional Employee Details */}
            {(formData?.employee_hiring_date || formData?.employee_joining_date) && (
              <div className="mt-3">
                <h4 className="fs-17">Employment Dates :</h4>
                <div className="mt-2">
                  {formData?.employee_hiring_date && formData.employee_hiring_date !== '' && (
                    <p className="text-muted fw-medium fs-14 mb-1">
                      <span className="text-dark me-1">Hiring Date : </span>
                      {new Date(formData.employee_hiring_date).toLocaleDateString()}
                    </p>
                  )}
                  {formData?.employee_joining_date && formData.employee_joining_date !== '' && (
                    <p className="text-muted fw-medium fs-14 mb-1">
                      <span className="text-dark me-1">Joining Date : </span>
                      {new Date(formData.employee_joining_date).toLocaleDateString()}
                    </p>
                  )}
                  {formData?.employee_termination_date && formData.employee_termination_date !== '' && (
                    <p className="text-muted fw-medium fs-14 mb-1">
                      <span className="text-dark me-1">Termination Date : </span>
                      {new Date(formData.employee_termination_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-4 pt-3 border-top">
              <div className="d-grid gap-2">
                <div className="text-center mt-2">
                  <small className="text-muted">
                    {getCompletionPercentage() === 100 ? (
                      'All sections completed! Ready to submit.'
                    ) : (
                      `Complete all required sections to enable preview (${getCompletionPercentage()}% done)`
                    )}
                  </small>
                </div>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
    </Col>
  );
};

export default EmployeeAddCard;