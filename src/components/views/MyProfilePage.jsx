// components/MyProfilePage.jsx
'use client';

import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Card, CardBody, Row, Col, Spinner, Alert, Button } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Link from 'next/link';
import { useProfileDetails } from '@/hooks/useProfileDetails';
import { showToast } from '@/utils/toast';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';

// Interactive Profile Avatar Component
const ProfileAvatar = ({
  src,
  name,
  size = 92,
  isUploading = false,
  onAvatarClick,
  onCameraClick,
}) => {
  const [imgError, setImgError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const initials = useMemo(() => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [name]);

  const hasValidPhoto = Boolean(src && src !== 'null' && src !== 'undefined' && !imgError);

  return (
    <div
      className="position-relative flex-shrink-0"
      style={{ width: `${size}px`, height: `${size}px` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Circle Container */}
      <div
        className="position-relative rounded-circle overflow-hidden d-flex align-items-center justify-content-center border shadow-sm"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          backgroundColor: '#f1f5f9',
          borderColor: '#e2e8f0',
          color: '#475569',
          cursor: isUploading ? 'wait' : 'pointer',
          transition: 'all 0.2s ease',
        }}
        onClick={onAvatarClick}
        title={isUploading ? 'Uploading photo...' : 'Click to change photo'}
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
          <span style={{ fontSize: `${Math.round(size * 0.36)}px`, fontWeight: 600, letterSpacing: '0.02em' }}>
            {initials}
          </span>
        )}

        {/* Hover Overlay */}
        {isHovered && !isUploading && (
          <div
            className="position-absolute top-0 start-0 w-100 h-100 rounded-circle d-flex flex-column align-items-center justify-content-center"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.55)',
              backdropFilter: 'blur(1px)',
              color: '#ffffff',
              zIndex: 3,
            }}
          >
            <IconifyIcon icon="solar:camera-bold" className="fs-22 text-white" />
            <span style={{ fontSize: '10px', fontWeight: 700, marginTop: '2px', letterSpacing: '0.5px' }}>
              CHANGE
            </span>
          </div>
        )}

        {/* Uploading State Overlay */}
        {isUploading && (
          <div
            className="position-absolute top-0 start-0 w-100 h-100 rounded-circle d-flex flex-column align-items-center justify-content-center"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              color: '#ffffff',
              zIndex: 4,
            }}
          >
            <Spinner animation="border" size="sm" variant="light" style={{ width: '22px', height: '22px', borderWidth: '2.5px' }} />
            <span style={{ fontSize: '9px', fontWeight: 700, marginTop: '4px', letterSpacing: '0.5px' }}>
              SAVING...
            </span>
          </div>
        )}
      </div>

      {/* Floating Camera Button Badge */}
      <button
        type="button"
        className="position-absolute bottom-0 end-0 rounded-circle shadow-sm border d-flex align-items-center justify-content-center p-0"
        style={{
          width: '30px',
          height: '30px',
          backgroundColor: '#ffffff',
          borderColor: '#cbd5e1',
          zIndex: 5,
          cursor: isUploading ? 'wait' : 'pointer',
          transform: 'translate(3px, 3px)',
          transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        }}
        onMouseEnter={(e) => {
          if (!isUploading) {
            e.currentTarget.style.transform = 'translate(3px, 3px) scale(1.12)';
            e.currentTarget.style.boxShadow = '0 4px 10px rgba(0,0,0,0.18)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translate(3px, 3px) scale(1)';
          e.currentTarget.style.boxShadow = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onCameraClick();
        }}
        title="Upload new profile picture"
        aria-label="Upload new profile picture"
        disabled={isUploading}
      >
        {isUploading ? (
          <Spinner animation="border" size="sm" style={{ width: '12px', height: '12px', borderWidth: '2px', color: '#0d6efd' }} />
        ) : (
          <IconifyIcon icon="solar:camera-bold" className="fs-15 text-primary" />
        )}
      </button>
    </div>
  );
};

// Clean Professional Key-Value Field with proper copy button and badges
const InfoItem = ({ label, value, rawValue, subtext, href, isCopyable = false }) => {
  const [copied, setCopied] = useState(false);

  const copyTarget = rawValue !== undefined 
    ? rawValue 
    : (typeof value === 'string' || typeof value === 'number' ? value : '');

  const handleCopy = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(String(text));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasValue = value !== undefined && value !== null && value !== '';
  const displayVal = hasValue ? value : '—';

  return (
    <div className="py-2.5 px-3 rounded-2 border border-transparent hover-border-subtle transition-all">
      <div className="text-muted fs-11 fw-semibold text-uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className="d-flex align-items-center justify-content-between gap-2">
        <div className="d-flex align-items-center flex-wrap gap-2 min-w-0">
          {href && hasValue ? (
            <a
              href={href}
              className="text-decoration-none text-dark-emphasis fw-semibold fs-14 text-truncate hover-primary"
            >
              {displayVal}
            </a>
          ) : React.isValidElement(displayVal) ? (
            displayVal
          ) : (
            <span className={`fs-14 ${!hasValue ? 'text-muted fw-normal' : 'text-dark-emphasis fw-semibold'} text-truncate`}>
              {displayVal}
            </span>
          )}
          {subtext && <span className="text-muted fs-12 fw-normal">({subtext})</span>}
        </div>

        {isCopyable && hasValue && copyTarget && (
          <button
            type="button"
            onClick={() => handleCopy(copyTarget)}
            className="btn btn-sm btn-link p-1 text-muted border-0 opacity-75 hover-opacity-100 d-inline-flex align-items-center justify-content-center text-decoration-none"
            title={copied ? 'Copied!' : 'Copy to clipboard'}
            style={{ width: '28px', height: '28px', borderRadius: '6px' }}
          >
            {copied ? (
              <IconifyIcon icon="solar:check-circle-bold" className="fs-16 text-success" />
            ) : (
              <IconifyIcon icon="solar:copy-linear" className="fs-16 text-secondary" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

// Section Card Header
const SectionHeader = ({ title }) => (
  <div className="pb-2 mb-3 border-bottom border-light-subtle">
    <h5 className="fw-semibold text-dark-emphasis fs-15 mb-0">{title}</h5>
  </div>
);

const MyProfilePage = () => {
  const { profile, loading, error, hasError, refetch, updateProfilePicture } = useProfileDetails();
  const fileInputRef = useRef(null);

  const [isUploading, setIsUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState(null);
  const [photoVersion, setPhotoVersion] = useState(Date.now());
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  useEffect(() => {
    setLocalPreview(null);
    setPhotoVersion(Date.now());
  }, [profile?.picture]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, JPEG, WEBP, etc.)', 'warning');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image file size must be less than 5MB', 'danger');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Create optimistic local preview
    const objectUrl = URL.createObjectURL(file);
    setLocalPreview(objectUrl);
    setIsUploading(true);

    try {
      await updateProfilePicture(file);
      setPhotoVersion(Date.now());
    } catch (err) {
      console.error('Failed to update profile picture:', err);
      setLocalPreview(null);
      showToast(err.message || 'Failed to update profile picture', 'danger');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
      const [year, month, day] = dateString.split('-');
      if (year && month && day) {
        const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
        return date.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        });
      }
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString;
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const calculateAge = (dateString) => {
    if (!dateString) return null;
    try {
      const [year, month, day] = dateString.split('-');
      const dob = year && month && day 
        ? new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10))
        : new Date(dateString);
      const diffMs = Date.now() - dob.getTime();
      const ageDate = new Date(diffMs);
      const age = Math.abs(ageDate.getUTCFullYear() - 1970);
      return isNaN(age) ? null : `${age} yrs`;
    } catch {
      return null;
    }
  };

  const capitalize = (text) => {
    if (!text) return null;
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  };

  if (loading && !profile) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center py-5" style={{ minHeight: '400px' }}>
        <Spinner animation="border" variant="secondary" size="sm" className="mb-2" />
        <span className="text-muted fs-13">Loading profile...</span>
      </div>
    );
  }

  if (hasError && !profile) {
    return (
      <div className="container-fluid py-4">
        <Alert variant="danger" className="border-0 shadow-sm rounded-3">
          <div className="d-flex align-items-center justify-content-between">
            <div>
              <h6 className="fw-semibold mb-1">Failed to load profile</h6>
              <p className="mb-0 fs-13 text-muted">{error || 'An unexpected error occurred while fetching your profile.'}</p>
            </div>
            <Button variant="outline-danger" size="sm" onClick={refetch}>
              Retry
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  const contact = profile?.contact_information || {};
  const company = profile?.company || {};
  const department = profile?.department || {};
  const designation = profile?.designation || {};
  const workingLocation = profile?.working_location || {};
  const age = calculateAge(profile?.date_of_birth);
  const formattedDob = formatDate(profile?.date_of_birth);

  const photoSrc = localPreview || (profile?.picture ? `${profile.picture}${profile.picture.includes('?') ? '&' : '?'}v=${photoVersion}` : null);
  const hasPhoto = Boolean(photoSrc && photoSrc !== 'null' && photoSrc !== 'undefined');

  return (
    <div className="container-fluid pb-4">
      {/* Page Header Bar */}
      <div className="mb-3 mt-2">
        <h4 className="fw-bold text-dark-emphasis mb-1">My Profile</h4>
        <div className="d-inline-flex align-items-center gap-1.5 fs-12 text-muted">
          <Link
            href="/dashboards/analytics"
            className="text-decoration-none text-muted hover-primary transition-all"
          >
            Dashboard
          </Link>
          <IconifyIcon icon="solar:alt-arrow-right-linear" className="fs-12 text-muted opacity-60" />
          <span className="text-dark-emphasis fw-medium">My Profile</span>
        </div>
      </div>

      {/* Hidden File Input for Image Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {/* Profile Overview Hero Card */}
      <Card className="border shadow-none rounded-3 mb-4 bg-white">
        <CardBody className="p-4">
          <div className="d-flex flex-column flex-md-row align-items-center align-items-md-start gap-4">
            {/* Interactive Avatar */}
            <ProfileAvatar
              src={photoSrc}
              name={profile?.full_name}
              size={92}
              isUploading={isUploading}
              onAvatarClick={() => {
                if (!isUploading) fileInputRef.current?.click();
              }}
              onCameraClick={() => {
                if (!isUploading) fileInputRef.current?.click();
              }}
            />

            {/* Profile Info Summary */}
            <div className="flex-grow-1 text-center text-md-start min-w-0">
              <div className="d-flex flex-column flex-md-row align-items-center align-items-md-center justify-content-between gap-3 mb-1">
                <div>
                  <h3 className="fw-bold text-dark-emphasis fs-20 mb-1">
                    {profile?.full_name || 'User Profile'}
                  </h3>
                  <div className="text-muted fs-14 fw-normal">
                    {designation?.title ? designation.title : 'No Designation'}
                    {department?.name && <span> • {department.name}</span>}
                  </div>
                </div>

                {/* Quick Profile Actions */}
                <div className="d-flex align-items-center gap-2">
                  {hasPhoto && (
                    <Button
                      variant="light"
                      size="sm"
                      className="border text-dark-emphasis fw-medium fs-13 d-inline-flex align-items-center gap-1.5"
                      onClick={() => setShowPhotoModal(true)}
                    >
                      <IconifyIcon icon="solar:eye-bold" className="fs-15 text-muted" />
                      View Photo
                    </Button>
                  )}
                  <Button
                    variant="outline-primary"
                    size="sm"
                    className="fw-medium fs-13 d-inline-flex align-items-center gap-1.5"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {isUploading ? (
                      <>
                        <Spinner animation="border" size="sm" style={{ width: '13px', height: '13px' }} />
                        <span>Updating...</span>
                      </>
                    ) : (
                      <>
                        <IconifyIcon icon="solar:camera-bold" className="fs-15" />
                        <span>Change Photo</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Status & Identity Chips */}
              <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 pt-2 mt-1">
                {profile?.employee_id && (
                  <span className="badge bg-light text-dark-emphasis border px-2.5 py-1.5 fw-medium fs-12 rounded-2">
                    ID: {profile.employee_id}
                  </span>
                )}

                {profile?.employee_status && (
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1.5 fw-medium fs-12 rounded-2">
                    {profile.employee_status}
                  </span>
                )}

                {workingLocation?.name && (
                  <span className="badge bg-light text-secondary border px-2.5 py-1.5 fw-medium fs-12 rounded-2">
                    {workingLocation.name}
                  </span>
                )}

                {company?.name && (
                  <span className="badge bg-light text-secondary border px-2.5 py-1.5 fw-medium fs-12 rounded-2">
                    {company.short_name || company.name}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Information Cards Grid */}
      <Row className="g-3">
        {/* Card 1: Personal Details */}
        <Col lg={6}>
          <Card className="border shadow-none rounded-3 h-100 bg-white">
            <CardBody className="p-4">
              <SectionHeader title="Personal Information" />
              <Row className="g-2">
                <Col sm={6}>
                  <InfoItem label="Full Name" value={profile?.full_name} />
                </Col>
                <Col sm={6}>
                  <InfoItem label="Employee ID" value={profile?.employee_id} />
                </Col>
                <Col sm={6}>
                  <InfoItem label="Gender" value={capitalize(profile?.gender)} />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="Date of Birth"
                    value={formattedDob}
                    subtext={age}
                  />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="Blood Group"
                    value={
                      profile?.blood_group ? (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2.5 py-1 fs-12 fw-semibold rounded-pill">
                          {profile.blood_group}
                        </span>
                      ) : null
                    }
                    rawValue={profile?.blood_group}
                  />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="Account Status"
                    value={
                      <span className={`badge ${profile?.employee_status?.toLowerCase() === 'active' ? 'bg-success-subtle text-success border-success-subtle' : 'bg-secondary-subtle text-secondary border-secondary-subtle'} border px-2.5 py-1 fs-12 fw-semibold rounded-pill`}>
                        {profile?.employee_status || 'Active'}
                      </span>
                    }
                    rawValue={profile?.employee_status || 'Active'}
                  />
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>

        {/* Card 2: Organizational Information */}
        <Col lg={6}>
          <Card className="border shadow-none rounded-3 h-100 bg-white">
            <CardBody className="p-4">
              <SectionHeader title="Employment & Organization" />
              <Row className="g-2">
                <Col sm={12}>
                  <InfoItem
                    label="Company"
                    value={
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="text-dark-emphasis fw-semibold fs-14">{company?.name || '—'}</span>
                        {company?.short_name && (
                          <span className="badge bg-info-subtle text-info border border-info-subtle px-2 py-0.5 fs-11 fw-semibold rounded-2">
                            {company.short_name}
                          </span>
                        )}
                      </div>
                    }
                    rawValue={company?.name}
                  />
                </Col>
                <Col sm={6}>
                  <InfoItem label="Department" value={department?.name} />
                </Col>
                <Col sm={6}>
                  <InfoItem label="Designation" value={designation?.title} />
                </Col>
                <Col sm={6}>
                  <InfoItem label="Working Location" value={workingLocation?.name} />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="User Role"
                    value={
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fs-12 fw-semibold rounded-pill">
                        {profile?.is_superuser ? 'Superuser' : profile?.is_employee ? 'Employee' : 'User'}
                      </span>
                    }
                    rawValue={profile?.is_superuser ? 'Superuser' : profile?.is_employee ? 'Employee' : 'User'}
                  />
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>

        {/* Card 3: Contact Details */}
        <Col lg={6}>
          <Card className="border shadow-none rounded-3 h-100 bg-white">
            <CardBody className="p-4">
              <SectionHeader title="Contact Information" />
              <Row className="g-2">
                <Col sm={6}>
                  <InfoItem
                    label="Personal Email"
                    value={contact?.personal_email}
                    href={contact?.personal_email ? `mailto:${contact.personal_email}` : null}
                    isCopyable
                  />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="Office Email"
                    value={contact?.office_email}
                    href={contact?.office_email ? `mailto:${contact.office_email}` : null}
                    isCopyable={Boolean(contact?.office_email)}
                  />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="Personal Contact"
                    value={contact?.personal_contact_no}
                    isCopyable
                  />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="Office Contact"
                    value={contact?.office_contact_no}
                    isCopyable
                  />
                </Col>
                <Col sm={6}>
                  <InfoItem
                    label="Alternative Contact"
                    value={contact?.alternative_contact_no}
                    isCopyable
                  />
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>

        {/* Card 4: Address Details */}
        <Col lg={6}>
          <Card className="border shadow-none rounded-3 h-100 bg-white">
            <CardBody className="p-4">
              <SectionHeader title="Address Information" />
              <Row className="g-2">
                <Col sm={12}>
                  <InfoItem
                    label="Present Address"
                    value={contact?.present_address}
                    isCopyable
                  />
                </Col>
                <Col sm={12}>
                  <InfoItem
                    label="Permanent Address"
                    value={contact?.permanent_address}
                    isCopyable
                  />
                </Col>
              </Row>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Full Size Photo Preview Modal */}
      <AppModal
        show={showPhotoModal}
        onHide={() => setShowPhotoModal(false)}
        centered
        size="md"
        title={
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-20" />
            <span className="fs-15 fw-bold">{profile?.full_name || 'My Profile Picture'}</span>
          </div>
        }
        showSubmit={false}
        cancelLabel="Close"
        cancelVariant="outline-secondary"
        extraRight={
          <AppButton
            variant="soft-primary"
            icon="solar:camera-bold"
            disabled={isUploading}
            onClick={() => {
              setShowPhotoModal(false);
              fileInputRef.current?.click();
            }}
          >
            Change Photo
          </AppButton>
        }
      >
        <div className="text-center">
          <div
            className="position-relative mx-auto rounded-3 overflow-hidden d-flex align-items-center justify-content-center"
            style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              minHeight: '280px',
              maxHeight: '65vh',
            }}
          >
            {photoSrc && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={photoSrc}
                alt={profile?.full_name || 'Profile Picture'}
                style={{
                  maxWidth: '100%',
                  maxHeight: '65vh',
                  objectFit: 'contain',
                  display: 'block',
                  borderRadius: '6px',
                }}
              />
            )}
          </div>
          <div className="mt-3 text-muted fs-12 d-flex justify-content-center align-items-center gap-2 flex-wrap">
            {designation?.title && <span>{designation.title}</span>}
            {department?.name && (
              <>
                <span>&middot;</span>
                <span>{department.name}</span>
              </>
            )}
            {company?.name && (
              <>
                <span>&middot;</span>
                <span>{company.name}</span>
              </>
            )}
          </div>
        </div>
      </AppModal>
    </div>
  );
};

export default MyProfilePage;