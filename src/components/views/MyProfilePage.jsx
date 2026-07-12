// components/MyProfilePage.jsx (Enhanced with Edit Functionality)
'use client';

import React, { useState } from 'react';
import Button from '@/components/ui/AppButton';
import { Card, CardBody, Row, Col, Badge, Spinner, Alert, Modal, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import { useProfileDetails } from '@/hooks/useProfileDetails';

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
  const [alert, setAlert] = useState({
 show: false,
type: '',
message: '' 
});

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadgeVariant = (status) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'secondary';
      case 'pending':
        return 'warning';
      case 'terminated':
        return 'danger';
      default:
        return 'primary';
    }
  };

  const showAlert = (type, message) => {
    setAlert({
 show: true,
type,
message 
});
    setTimeout(() => setAlert({
 show: false,
type: '',
message: '' 
}), 5000);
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

      // Refresh page after a short delay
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
      setPasswordForm({
 current_password: '',
new_password: '',
confirm_password: '' 
});
      showAlert('success', 'Password changed successfully!');

    } catch (error) {
      showAlert('danger', error.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <Spinner animation="border" className="me-2" />
        <span>Loading profile...</span>
      </div>
    );
  }

  if (hasError) {
    return (
      <Alert variant="danger" className="m-4">
        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
        {userError || 'Error loading profile data'}
      </Alert>
    );
  }

  if (!profileData) {
    return (
      <Alert variant="warning" className="m-4">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
        No profile data available
      </Alert>
    );
  }

  return (
    <div className="container-fluid">
      {/* Alert */}
      {alert.show && (
        <Alert variant={alert.type} dismissible onClose={() => setAlert({
 show: false,
type: '',
message: '' 
})}>
          {alert.message}
        </Alert>
      )}

      <div className="row">
        <div className="col-12">
          <div className="page-title-box d-flex justify-content-between align-items-center">
            <div>
              <h4 className="page-title">My Profile</h4>
              <ol className="breadcrumb">
                <li className="breadcrumb-item"><a href="/dashboards/analytics">Dashboard</a></li>
                <li className="breadcrumb-item active">My Profile</li>
              </ol>
            </div>
            <div>
              <Button
                variant="outline-primary"
                size="sm"
                className="me-2"
                onClick={handleEditProfile}
              >
                <IconifyIcon icon="solar:pen-2-broken" className="" />
                Edit Profile
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => setShowPasswordModal(true)}
              >
                <IconifyIcon icon="solar:lock-keyhole-broken" className="" />
                Change Password
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Row>
        {/* Profile Header Card */}
        <Col lg={4}>
          <Card>
            <CardBody className="text-center">
              <div className="mb-3">
                {profileData.employee_photo && profileData.employee_photo !== 'null' ? (
                  <Image
                    src={profileData.employee_photo}
                    alt="Profile"
                    width={120}
                    height={120}
                    className="rounded-circle border border-3 border-light shadow"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    className="rounded-circle border border-3 border-light shadow bg-primary d-flex align-items-center justify-content-center mx-auto"
                    style={{
 width: '120px',
height: '120px' 
}}
                  >
                    <IconifyIcon icon="solar:user-broken" className="text-white" style={{ fontSize: '60px' }} />
                  </div>
                )}
              </div>

              <h4 className="mb-1">{profileData.employee_full_name}</h4>
              <p className="text-muted mb-2">
                <IconifyIcon icon="solar:id-card-broken" className="" />
                {profileData.employee_id}
              </p>

              {designationDetails && (
                <p className="text-muted mb-3">
                  <IconifyIcon icon="solar:case-minimalistic-broken" className="" />
                  {designationLoading ? (
                    <Spinner size="sm" />
                  ) : (
                    designationDetails.title
                  )}
                </p>
              )}

              <Badge
                bg={getStatusBadgeVariant(profileData.employee_status)}
                className="fs-12 px-3 py-2"
              >
                {profileData.employee_status}
              </Badge>
            </CardBody>
          </Card>
        </Col>

        {/* Basic Information */}
        <Col lg={8}>
          <Card>
            <CardBody>
              <h5 className="card-title mb-3">
                <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                Basic Information
              </h5>

              <Row>
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">First Name</label>
                    <p className="form-control-plaintext">{profileData.employee_first_name || 'N/A'}</p>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Last Name</label>
                    <p className="form-control-plaintext">{profileData.employee_last_name || 'N/A'}</p>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Middle Name</label>
                    <p className="form-control-plaintext">{profileData.employee_middle_name || 'N/A'}</p>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Gender</label>
                    <p className="form-control-plaintext">{profileData.employee_gender || 'N/A'}</p>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Date of Birth</label>
                    <p className="form-control-plaintext">{formatDate(profileData.employee_date_of_birth)}</p>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Blood Group</label>
                    <p className="form-control-plaintext">{profileData.employee_blood_group || 'N/A'}</p>
                  </div>
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <Row className="mt-3">
        {/* Company Information */}
        <Col lg={6}>
          <Card>
            <CardBody>
              <h5 className="card-title mb-3">
                <IconifyIcon icon="solar:buildings-broken" className="me-2" />
                Company Information
              </h5>

              {profileData.employee_company_details && (
                <>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Company</label>
                    <p className="form-control-plaintext">{profileData.employee_company_details.name}</p>
                  </div>

                  {profileData.employee_company_details.short_name && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Short Name</label>
                      <p className="form-control-plaintext">{profileData.employee_company_details.short_name}</p>
                    </div>
                  )}

                  {departmentDetails && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Department</label>
                      {departmentLoading ? (
                        <div className="form-control-plaintext">
                          <Spinner size="sm" className="me-2" />
                          Loading...
                        </div>
                      ) : (
                        <p className="form-control-plaintext">{departmentDetails.name}</p>
                      )}
                    </div>
                  )}

                  {designationDetails && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Designation</label>
                      {designationLoading ? (
                        <div className="form-control-plaintext">
                          <Spinner size="sm" className="me-2" />
                          Loading...
                        </div>
                      ) : (
                        <div className="form-control-plaintext">
                          <div>{designationDetails.title}</div>
                          {designationDetails.description && (
                            <small className="text-muted">{designationDetails.description}</small>
                          )}
                          <div className="mt-1">
                            {designationDetails.is_management && (
                              <Badge bg="info" size="sm" className="me-1">Management</Badge>
                            )}
                            {designationDetails.is_executive && (
                              <Badge bg="success" size="sm">Executive</Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {appointmentLocationDetails && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Appointment Location</label>
                      {appointmentLocationLoading ? (
                        <div className="form-control-plaintext">
                          <Spinner size="sm" className="me-2" />
                          Loading...
                        </div>
                      ) : (
                        <div className="form-control-plaintext">
                          <div>{appointmentLocationDetails.name}</div>
                          <small className="text-muted">{appointmentLocationDetails.location_type}</small>
                        </div>
                      )}
                    </div>
                  )}

                  {workingLocationDetails && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Working Location</label>
                      {workingLocationLoading ? (
                        <div className="form-control-plaintext">
                          <Spinner size="sm" className="me-2" />
                          Loading...
                        </div>
                      ) : (
                        <div className="form-control-plaintext">
                          <div>{workingLocationDetails.name}</div>
                          <small className="text-muted">
                            {workingLocationDetails.address_line1}, {workingLocationDetails.city}
                          </small>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </CardBody>
          </Card>
        </Col>

        {/* Employment Details */}
        <Col lg={6}>
          <Card>
            <CardBody>
              <h5 className="card-title mb-3">
                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                Employment Details
              </h5>

              <div className="mb-3">
                <label className="form-label fw-semibold">Hiring Date</label>
                <p className="form-control-plaintext">{formatDate(profileData.employee_hiring_date)}</p>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Joining Date</label>
                <p className="form-control-plaintext">{formatDate(profileData.employee_joining_date)}</p>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Employment Status</label>
                <p className="form-control-plaintext">
                  <Badge bg={getStatusBadgeVariant(profileData.employee_status)}>
                    {profileData.employee_status}
                  </Badge>
                </p>
              </div>

              {profileData.employee_termination_date && (
                <div className="mb-3">
                  <label className="form-label fw-semibold">Termination Date</label>
                  <p className="form-control-plaintext">{formatDate(profileData.employee_termination_date)}</p>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Contact Information - Keep existing implementation */}
      {profileData.contact_information && (
        <Row className="mt-3">
          <Col lg={12}>
            <Card>
              <CardBody>
                <h5 className="card-title mb-3">
                  <IconifyIcon icon="solar:phone-broken" className="me-2" />
                  Contact Information
                </h5>

                <Row>
                  <Col md={6}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Personal Email</label>
                      <p className="form-control-plaintext">
                        {profileData.contact_information.employee_personal_email || 'N/A'}
                      </p>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Office Email</label>
                      <p className="form-control-plaintext">
                        {profileData.contact_information.employee_office_email || 'N/A'}
                      </p>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Personal Phone</label>
                      <p className="form-control-plaintext">
                        {profileData.contact_information.employee_personal_phone || 'N/A'}
                      </p>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Office Phone</label>
                      <p className="form-control-plaintext">
                        {profileData.contact_information.employee_office_phone || 'N/A'}
                      </p>
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>
        </Row>
      )}

      {/* Edit Profile Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg">
        <Form onSubmit={handleUpdateProfile}>
          <Modal.Header closeButton>
            <Modal.Title>Edit Profile</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>First Name</Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.employee_first_name}
                    onChange={(e) => setEditForm({
 ...editForm,
employee_first_name: e.target.value 
})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Last Name</Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.employee_last_name}
                    onChange={(e) => setEditForm({
 ...editForm,
employee_last_name: e.target.value 
})}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group className="mb-3">
                  <Form.Label>Middle Name</Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.employee_middle_name}
                    onChange={(e) => setEditForm({
 ...editForm,
employee_middle_name: e.target.value 
})}
                  />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group className="mb-3">
                  <Form.Label>Profile Picture</Form.Label>
                  <Form.Control
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditForm({
 ...editForm,
employee_profile_picture: e.target.files[0] 
})}
                  />
                  <Form.Text className="text-muted">
                    Choose a new profile picture to update your current photo.
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={updating}>
              {updating ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Updating...
                </>
              ) : (
                'Update Profile'
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Change Password Modal */}
      <Modal show={showPasswordModal} onHide={() => setShowPasswordModal(false)}>
        <Form onSubmit={handleChangePassword}>
          <Modal.Header closeButton>
            <Modal.Title>Change Password</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Current Password</Form.Label>
              <Form.Control
                type="password"
                value={passwordForm.current_password}
                onChange={(e) => setPasswordForm({
 ...passwordForm,
current_password: e.target.value 
})}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>New Password</Form.Label>
              <Form.Control
                type="password"
                value={passwordForm.new_password}
                onChange={(e) => setPasswordForm({
 ...passwordForm,
new_password: e.target.value 
})}
                required
                minLength={8}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Confirm New Password</Form.Label>
              <Form.Control
                type="password"
                value={passwordForm.confirm_password}
                onChange={(e) => setPasswordForm({
 ...passwordForm,
confirm_password: e.target.value 
})}
                required
                minLength={8}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowPasswordModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={changingPassword}>
              {changingPassword ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Changing...
                </>
              ) : (
                'Change Password'
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default MyProfilePage;