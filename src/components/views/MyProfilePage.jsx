// components/MyProfilePage.jsx
'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardBody, Row, Col, Badge, Spinner, Alert, Modal, Form, Button } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Link from 'next/link';
import { useProfileDetails } from '@/hooks/useProfileDetails';

// Fallback Initials Avatar Component
const ProfileAvatar = ({ src, name, size = 100, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  const initials = useMemo(() => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [name]);

  const hasValidPhoto = Boolean(src && src !== 'null' && src !== 'undefined' && !imgError);

  return (
    <div
      className={`position-relative rounded-circle overflow-hidden flex-shrink-0 d-flex align-items-center justify-content-center shadow-sm ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        background: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
        color: '#ffffff',
        border: '3px solid rgba(255, 255, 255, 0.95)',
        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)'
      }}
    >
      {hasValidPhoto ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={name || 'Profile'}
          onError={() => setImgError(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <span style={{ fontSize: `${Math.round(size * 0.36)}px`, fontWeight: 700, letterSpacing: '0.04em' }}>
          {initials}
        </span>
      )}
    </div>
  );
};

// Structured Info Field Component
const ProfileInfoField = ({ icon, label, value, badge, subValue, iconColor = 'primary', col = 6 }) => {
  return (
    <Col md={col} className="mb-3">
      <div className="p-3 rounded-3 border border-light-subtle bg-body-tertiary bg-opacity-25 h-100">
        <div className="d-flex align-items-start gap-3">
          {icon && (
            <div
              className={`rounded-2 d-flex align-items-center justify-content-center flex-shrink-0 bg-${iconColor}-subtle text-${iconColor}`}
              style={{ width: '36px', height: '36px' }}
            >
              <IconifyIcon icon={icon} className="fs-18" />
            </div>
          )}
          <div className="flex-grow-1 min-w-0">
            <div className="text-muted fs-11 fw-medium mb-1 text-uppercase tracking-wide">{label}</div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="fw-semibold text-dark-emphasis fs-14 text-truncate">
                {value || <span className="text-muted fw-normal">Not Provided</span>}
              </span>
              {badge}
            </div>
            {subValue && <div className="text-muted fs-12 mt-0.5">{subValue}</div>}
          </div>
        </div>
      </div>
    </Col>
  );
};

const MyProfilePage = () => {
  const {
    userData: profileData,
    userLoading,
    userError,
    departmentDetails,
    departmentLoading,
    designationDetails,
    designationLoading,
    appointmentLocationDetails,
    appointmentLocationLoading,
    workingLocationDetails,
    workingLocationLoading,
    updateProfile,
    changePassword,
    loading,
    hasError
  } = useProfileDetails();

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPassCurrent, setShowPassCurrent] = useState(false);
  const [showPassNew, setShowPassNew] = useState(false);
  const [showPassConfirm, setShowPassConfirm] = useState(false);

  // Loading states
  const [updating, setUpdating] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Form data
  const [editForm, setEditForm] = useState({
    employee_first_name: '',
    employee_middle_name: '',
    employee_last_name: '',
    employee_profile_picture: null
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });

  // Alerts
  const [alert, setAlert] = useState({ show: false, type: '', message: '' });

  const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString;
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const calculateTenure = (joiningDate) => {
    if (!joiningDate) return null;
    try {
      const start = new Date(joiningDate);
      const now = new Date();
      const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
      if (diffMonths < 0) return 'Upcoming';
      const years = Math.floor(diffMonths / 12);
      const months = diffMonths % 12;
      if (years === 0) return `${months} mo${months !== 1 ? 's' : ''}`;
      if (months === 0) return `${years} yr${years !== 1 ? 's' : ''}`;
      return `${years} yr${years !== 1 ? 's' : ''} ${months} mo${months !== 1 ? 's' : ''}`;
    } catch {
      return null;
    }
  };

  const showAlert = (type, message) => {
    setAlert({ show: true, type, message });
    setTimeout(() => setAlert({ show: false, type: '', message: '' }), 5000);
  };

  const handleEditProfile = () => {
    setEditForm({
      employee_first_name: profileData?.employee_first_name || '',
      employee_middle_name: profileData?.employee_middle_name || '',
      employee_last_name: profileData?.employee_last_name || '',
      employee_profile_picture: null
    });
    setShowEditModal(true);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdating(true);

    try {
      const updateData = {
        employee_id: profileData?.employee_id,
        ...editForm
      };

      await updateProfile(updateData);
      setShowEditModal(false);
      showAlert('success', 'Profile updated successfully!');

      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      showAlert('danger', error.message || 'Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPassword(true);

    try {
      if (passwordForm.new_password !== passwordForm.confirm_password) {
        throw new Error('New passwords do not match');
      }

      await changePassword(
        passwordForm.current_password,
        passwordForm.new_password,
        passwordForm.confirm_password
      );

      setShowPasswordModal(false);
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      showAlert('success', 'Password changed successfully!');
    } catch (error) {
      showAlert('danger', error.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center py-5" style={{ minHeight: '400px' }}>
        <Spinner animation="border" variant="primary" className="mb-3" />
        <span className="text-muted fs-14 fw-medium">Loading profile details...</span>
      </div>
    );
  }

  if (hasError) {
    return (
      <Alert variant="danger" className="m-4 border-0 shadow-sm rounded-3">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:danger-triangle-bold" className="fs-20 text-danger" />
          <span>{userError || 'Error loading profile data'}</span>
        </div>
      </Alert>
    );
  }

  if (!profileData) {
    return (
      <Alert variant="warning" className="m-4 border-0 shadow-sm rounded-3">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:info-circle-bold" className="fs-20 text-warning" />
          <span>No profile data available.</span>
        </div>
      </Alert>
    );
  }

  const tenure = calculateTenure(profileData.employee_joining_date);

  return (
    <div className="container-fluid pb-4">
      {/* Alert Notification */}
      {alert.show && (
        <Alert
          variant={alert.type}
          dismissible
          onClose={() => setAlert({ show: false, type: '', message: '' })}
          className="border-0 shadow-sm rounded-3 mb-3"
        >
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon
              icon={alert.type === 'success' ? 'solar:check-circle-bold' : 'solar:danger-circle-bold'}
              className="fs-18"
            />
            <span>{alert.message}</span>
          </div>
        </Alert>
      )}

      {/* Page Header */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4 mt-2">
        <div>
          <h4 className="fw-bold mb-1 text-dark-emphasis">My Profile</h4>
          <ol className="breadcrumb mb-0 fs-13">
            <li className="breadcrumb-item">
              <Link href="/dashboards/analytics" className="text-decoration-none text-muted">
                Dashboard
              </Link>
            </li>
            <li className="breadcrumb-item active text-primary fw-medium">My Profile</li>
          </ol>
        </div>

        {/* Action Buttons */}
        <div className="d-flex align-items-center gap-2">
          <Button
            variant="outline-secondary"
            size="sm"
            className="d-inline-flex align-items-center px-3 py-1.5 rounded-2 fs-13"
            onClick={handleEditProfile}
          >
            <IconifyIcon icon="solar:pen-2-broken" className="fs-16 me-1.5" />
            <span>Edit Profile</span>
          </Button>

          <Link
            href="/auth/change-password"
            className="btn btn-outline-primary btn-sm d-inline-flex align-items-center px-3 py-1.5 rounded-2 fs-13"
          >
            <IconifyIcon icon="solar:lock-keyhole-broken" className="fs-16 me-1.5" />
            <span>Change Password</span>
          </Link>
        </div>
      </div>

      {/* Profile Overview Hero Card */}
      <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
        {/* Subtle decorative top accent bar */}
        <div
          style={{
            height: '6px',
            background: 'linear-gradient(90deg, #4f46e5 0%, #3b82f6 50%, #6366f1 100%)'
          }}
        />

        <CardBody className="p-4 p-lg-4">
          <div className="d-flex flex-column flex-md-row align-items-center align-items-md-start gap-4">
            {/* Avatar with Status Indicator */}
            <div className="position-relative">
              <ProfileAvatar
                src={profileData.employee_photo}
                name={profileData.employee_full_name}
                size={105}
              />
              <span
                className="position-absolute bottom-0 end-0 p-1.5 bg-success border border-2 border-white rounded-circle shadow-sm"
                title="Status: Active"
                style={{ transform: 'translate(-5px, -5px)' }}
              />
            </div>

            {/* Profile Identity Details */}
            <div className="flex-grow-1 text-center text-md-start min-w-0">
              <div className="d-flex flex-column flex-md-row align-items-center align-items-md-center justify-content-between gap-2 mb-2">
                <div>
                  <h3 className="fw-bold mb-1 text-dark-emphasis">
                    {profileData.employee_full_name || 'Employee Name'}
                  </h3>
                  <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 fs-13 text-muted">
                    <span className="badge bg-body-tertiary text-dark-emphasis border border-light-subtle rounded-pill px-2.5 py-1 fw-medium d-inline-flex align-items-center">
                      <IconifyIcon icon="solar:user-id-bold-duotone" className="text-primary me-1.5 fs-14" />
                      ID: {profileData.employee_id || 'N/A'}
                    </span>

                    {designationDetails?.title && (
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2.5 py-1 fw-medium d-inline-flex align-items-center">
                        <IconifyIcon icon="solar:case-round-bold-duotone" className="me-1.5 fs-14" />
                        {designationDetails.title}
                      </span>
                    )}

                    {departmentDetails?.name && (
                      <span className="badge bg-info-subtle text-info border border-info-subtle rounded-pill px-2.5 py-1 fw-medium d-inline-flex align-items-center">
                        <IconifyIcon icon="solar:buildings-2-bold-duotone" className="me-1.5 fs-14" />
                        {departmentDetails.name}
                      </span>
                    )}

                    <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2.5 py-1 fw-medium d-inline-flex align-items-center">
                      <IconifyIcon icon="solar:check-circle-bold" className="me-1 fs-13" />
                      {profileData.employee_status || 'Active'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Summary Badges Grid */}
              <div className="row g-2 pt-2 border-top border-light-subtle mt-2">
                <div className="col-auto">
                  <div className="d-inline-flex align-items-center gap-1.5 fs-12 text-muted px-2.5 py-1 rounded-2 bg-body-tertiary">
                    <IconifyIcon icon="solar:calendar-date-bold-duotone" className="text-primary fs-15 me-1" />
                    <span>Joined: <strong>{formatDate(profileData.employee_joining_date) || 'N/A'}</strong></span>
                  </div>
                </div>

                {tenure && (
                  <div className="col-auto">
                    <div className="d-inline-flex align-items-center gap-1.5 fs-12 text-muted px-2.5 py-1 rounded-2 bg-body-tertiary">
                      <IconifyIcon icon="solar:hourglass-line-bold-duotone" className="text-info fs-15 me-1" />
                      <span>Tenure: <strong>{tenure}</strong></span>
                    </div>
                  </div>
                )}

                {profileData.employee_blood_group && (
                  <div className="col-auto">
                    <div className="d-inline-flex align-items-center gap-1.5 fs-12 text-muted px-2.5 py-1 rounded-2 bg-body-tertiary">
                      <IconifyIcon icon="solar:heart-pulse-bold-duotone" className="text-danger fs-15 me-1" />
                      <span>Blood Group: <strong className="text-danger">{profileData.employee_blood_group}</strong></span>
                    </div>
                  </div>
                )}

                {workingLocationDetails?.name && (
                  <div className="col-auto">
                    <div className="d-inline-flex align-items-center gap-1.5 fs-12 text-muted px-2.5 py-1 rounded-2 bg-body-tertiary">
                      <IconifyIcon icon="solar:map-point-bold-duotone" className="text-warning fs-15 me-1" />
                      <span>Location: <strong>{workingLocationDetails.name}</strong></span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Detailed Information Grid */}
      <Row className="g-4">
        {/* Left Column: Personal Information & Contact Details */}
        <Col lg={6}>
          {/* Personal Information Card */}
          <Card className="border-0 shadow-sm rounded-4 h-100 mb-4">
            <CardBody className="p-4">
              <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-light-subtle">
                <div className="d-flex align-items-center">
                  <div className="avatar-xs bg-primary-subtle text-primary rounded-2 d-flex align-items-center justify-content-center me-2" style={{ width: '32px', height: '32px' }}>
                    <IconifyIcon icon="solar:user-id-bold-duotone" className="fs-18" />
                  </div>
                  <h5 className="fw-bold mb-0 text-dark-emphasis fs-16">Personal Information</h5>
                </div>
              </div>

              <Row className="g-2">
                <ProfileInfoField
                  icon="solar:user-broken"
                  label="First Name"
                  value={profileData.employee_first_name}
                  iconColor="primary"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:user-broken"
                  label="Last Name"
                  value={profileData.employee_last_name}
                  iconColor="primary"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:user-broken"
                  label="Middle Name"
                  value={profileData.employee_middle_name}
                  iconColor="secondary"
                  col={6}
                />

                <ProfileInfoField
                  icon={profileData.employee_gender?.toLowerCase() === 'female' ? 'solar:women-bold-duotone' : 'solar:men-bold-duotone'}
                  label="Gender"
                  value={profileData.employee_gender}
                  iconColor="info"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:calendar-bold-duotone"
                  label="Date of Birth"
                  value={formatDate(profileData.employee_date_of_birth)}
                  iconColor="warning"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:heart-pulse-bold-duotone"
                  label="Blood Group"
                  value={profileData.employee_blood_group}
                  badge={profileData.employee_blood_group ? (
                    <Badge bg="danger-subtle" className="text-danger border border-danger-subtle rounded-pill px-2 py-0.5 fs-11">
                      {profileData.employee_blood_group}
                    </Badge>
                  ) : null}
                  iconColor="danger"
                  col={6}
                />
              </Row>
            </CardBody>
          </Card>
        </Col>

        {/* Right Column: Employment & Organization Details */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100 mb-4">
            <CardBody className="p-4">
              <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-light-subtle">
                <div className="d-flex align-items-center">
                  <div className="avatar-xs bg-info-subtle text-info rounded-2 d-flex align-items-center justify-content-center me-2" style={{ width: '32px', height: '32px' }}>
                    <IconifyIcon icon="solar:buildings-bold-duotone" className="fs-18" />
                  </div>
                  <h5 className="fw-bold mb-0 text-dark-emphasis fs-16">Employment & Organization</h5>
                </div>
              </div>

              <Row className="g-2">
                <ProfileInfoField
                  icon="solar:buildings-2-bold-duotone"
                  label="Company"
                  value={profileData.employee_company_details?.name}
                  subValue={profileData.employee_company_details?.short_name ? `Code: ${profileData.employee_company_details.short_name}` : null}
                  iconColor="primary"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:users-group-rounded-bold-duotone"
                  label="Department"
                  value={departmentLoading ? 'Loading...' : departmentDetails?.name}
                  iconColor="info"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:case-bold-duotone"
                  label="Designation"
                  value={designationLoading ? 'Loading...' : designationDetails?.title}
                  badge={designationDetails?.is_management ? (
                    <Badge bg="info-subtle" className="text-info border border-info-subtle rounded-pill px-2 py-0.5 fs-10">
                      Management
                    </Badge>
                  ) : designationDetails?.is_executive ? (
                    <Badge bg="success-subtle" className="text-success border border-success-subtle rounded-pill px-2 py-0.5 fs-10">
                      Executive
                    </Badge>
                  ) : null}
                  iconColor="primary"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:map-point-bold-duotone"
                  label="Working Location"
                  value={workingLocationLoading ? 'Loading...' : workingLocationDetails?.name}
                  subValue={workingLocationDetails?.city ? `${workingLocationDetails.city}${workingLocationDetails.address_line1 ? ` • ${workingLocationDetails.address_line1}` : ''}` : null}
                  iconColor="warning"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:calendar-add-bold-duotone"
                  label="Hiring Date"
                  value={formatDate(profileData.employee_hiring_date)}
                  iconColor="secondary"
                  col={6}
                />

                <ProfileInfoField
                  icon="solar:calendar-check-bold-duotone"
                  label="Joining Date"
                  value={formatDate(profileData.employee_joining_date)}
                  subValue={tenure ? `Tenure: ${tenure}` : null}
                  iconColor="success"
                  col={6}
                />
              </Row>
            </CardBody>
          </Card>
        </Col>

        {/* Full-Width Row: Contact & Communication Details */}
        {profileData.contact_information && (
          <Col lg={12}>
            <Card className="border-0 shadow-sm rounded-4">
              <CardBody className="p-4">
                <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-light-subtle">
                  <div className="d-flex align-items-center">
                    <div className="avatar-xs bg-success-subtle text-success rounded-2 d-flex align-items-center justify-content-center me-2" style={{ width: '32px', height: '32px' }}>
                      <IconifyIcon icon="solar:phone-calling-bold-duotone" className="fs-18" />
                    </div>
                    <h5 className="fw-bold mb-0 text-dark-emphasis fs-16">Contact & Communication</h5>
                  </div>
                </div>

                <Row className="g-2">
                  <ProfileInfoField
                    icon="solar:letter-bold-duotone"
                    label="Official Email"
                    value={profileData.contact_information.employee_office_email}
                    iconColor="primary"
                    col={6}
                  />

                  <ProfileInfoField
                    icon="solar:mailbox-bold-duotone"
                    label="Personal Email"
                    value={profileData.contact_information.employee_personal_email}
                    iconColor="secondary"
                    col={6}
                  />

                  <ProfileInfoField
                    icon="solar:phone-bold-duotone"
                    label="Office Phone"
                    value={profileData.contact_information.employee_office_phone}
                    iconColor="info"
                    col={6}
                  />

                  <ProfileInfoField
                    icon="solar:smartphone-bold-duotone"
                    label="Personal Phone"
                    value={profileData.contact_information.employee_personal_phone}
                    iconColor="success"
                    col={6}
                  />
                </Row>
              </CardBody>
            </Card>
          </Col>
        )}
      </Row>

      {/* Edit Profile Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
        <Form onSubmit={handleUpdateProfile}>
          <Modal.Header closeButton className="border-bottom border-light-subtle px-4 py-3">
            <Modal.Title className="fs-17 fw-bold d-flex align-items-center gap-2 text-dark-emphasis">
              <IconifyIcon icon="solar:pen-2-bold-duotone" className="text-primary fs-20" />
              <span>Edit Profile Information</span>
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-4">
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">First Name <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.employee_first_name}
                    onChange={(e) => setEditForm({ ...editForm, employee_first_name: e.target.value })}
                    required
                    className="rounded-3"
                    placeholder="Enter first name"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">Last Name <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.employee_last_name}
                    onChange={(e) => setEditForm({ ...editForm, employee_last_name: e.target.value })}
                    required
                    className="rounded-3"
                    placeholder="Enter last name"
                  />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">Middle Name</Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.employee_middle_name}
                    onChange={(e) => setEditForm({ ...editForm, employee_middle_name: e.target.value })}
                    className="rounded-3"
                    placeholder="Enter middle name (optional)"
                  />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">Profile Picture</Form.Label>
                  <Form.Control
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditForm({ ...editForm, employee_profile_picture: e.target.files[0] })}
                    className="rounded-3"
                  />
                  <Form.Text className="text-muted fs-12">
                    Upload a high-resolution JPG or PNG photo (maximum 2MB).
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="border-top border-light-subtle px-4 py-3">
            <Button
              variant="outline-secondary"
              size="sm"
              className="px-3 py-1.5 rounded-2 fs-13"
              onClick={() => setShowEditModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={updating}
              className="d-inline-flex align-items-center px-3.5 py-1.5 rounded-2 fs-13 fw-semibold shadow-sm"
            >
              {updating ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:check-circle-bold" className="fs-16 me-1.5" />
                  <span>Save Changes</span>
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Change Password Modal */}
      <Modal show={showPasswordModal} onHide={() => setShowPasswordModal(false)} centered>
        <Form onSubmit={handleChangePassword}>
          <Modal.Header closeButton className="border-bottom border-light-subtle px-4 py-3">
            <Modal.Title className="fs-17 fw-bold d-flex align-items-center gap-2 text-dark-emphasis">
              <IconifyIcon icon="solar:lock-keyhole-bold-duotone" className="text-primary fs-20" />
              <span>Change Password</span>
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-4">
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold fs-13">Current Password <span className="text-danger">*</span></Form.Label>
              <div className="position-relative">
                <Form.Control
                  type={showPassCurrent ? 'text' : 'password'}
                  value={passwordForm.current_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                  required
                  placeholder="Enter current password"
                  className="rounded-3 pe-5"
                />
                <button
                  type="button"
                  className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 text-secondary"
                  onClick={() => setShowPassCurrent(!showPassCurrent)}
                >
                  <IconifyIcon icon={showPassCurrent ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'} className="fs-18" />
                </button>
              </div>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold fs-13">New Password <span className="text-danger">*</span></Form.Label>
              <div className="position-relative">
                <Form.Control
                  type={showPassNew ? 'text' : 'password'}
                  value={passwordForm.new_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                  required
                  minLength={8}
                  placeholder="Enter new password (min 8 chars)"
                  className="rounded-3 pe-5"
                />
                <button
                  type="button"
                  className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 text-secondary"
                  onClick={() => setShowPassNew(!showPassNew)}
                >
                  <IconifyIcon icon={showPassNew ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'} className="fs-18" />
                </button>
              </div>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold fs-13">Confirm New Password <span className="text-danger">*</span></Form.Label>
              <div className="position-relative">
                <Form.Control
                  type={showPassConfirm ? 'text' : 'password'}
                  value={passwordForm.confirm_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                  required
                  minLength={8}
                  placeholder="Re-enter new password"
                  className="rounded-3 pe-5"
                />
                <button
                  type="button"
                  className="btn btn-link position-absolute top-50 end-0 translate-middle-y me-2 p-0 border-0 text-secondary"
                  onClick={() => setShowPassConfirm(!showPassConfirm)}
                >
                  <IconifyIcon icon={showPassConfirm ? 'solar:eye-closed-line-duotone' : 'solar:eye-line-duotone'} className="fs-18" />
                </button>
              </div>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-top border-light-subtle px-4 py-3">
            <Button
              variant="outline-secondary"
              size="sm"
              className="px-3 py-1.5 rounded-2 fs-13"
              onClick={() => setShowPasswordModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={changingPassword}
              className="d-inline-flex align-items-center px-3.5 py-1.5 rounded-2 fs-13 fw-semibold shadow-sm"
            >
              {changingPassword ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:check-circle-bold" className="fs-16 me-1.5" />
                  <span>Update Password</span>
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default MyProfilePage;