import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardHeader, CardTitle, Alert } from 'react-bootstrap';
import Link from 'next/link';

const EmployeeDocuments = ({ employee }) => {
    if (!employee) return null;

    // Collect all available documents
    const documents = [];

    // Employee Photo
    if (employee.employee_photo) {
        documents.push({
            name: 'Employee Photo',
            type: 'Profile',
            icon: 'solar:user-broken',
            url: employee.employee_photo,
            color: 'info'
        });
    }

    // Educational Documents
    if (employee.educational_information) {
        const eduInfo = employee.educational_information;
        const certificates = [
            { key: 'employee_ssc_certificate', name: 'SSC Certificate' },
            { key: 'employee_hsc_certificate', name: 'HSC Certificate' },
            { key: 'employee_diploma_certificate', name: 'Diploma Certificate' },
            { key: 'employee_bachelor_certificate', name: 'Bachelor Certificate' },
            { key: 'employee_master_certificate', name: 'Master Certificate' },
            { key: 'employee_phd_certificate', name: 'PhD Certificate' }
        ];

        certificates.forEach(cert => {
            if (eduInfo[cert.key]) {
                documents.push({
                    name: cert.name,
                    type: 'Educational',
                    icon: 'solar:document-broken',
                    url: eduInfo[cert.key],
                    color: 'success'
                });
            }
        });
    }

    // Nationality Documents
    if (employee.nationality_information) {
        const natInfo = employee.nationality_information;
        const identityDocs = [
            { key: 'employee_national_id_scanned_copy', name: 'National ID Copy', icon: 'solar:card-broken' },
            { key: 'employee_passport_scanned_copy', name: 'Passport Copy', icon: 'solar:passport-broken' },
            { key: 'employee_other_nationality_document', name: 'Other Nationality Document', icon: 'solar:document-broken' }
        ];

        identityDocs.forEach(doc => {
            if (natInfo[doc.key]) {
                documents.push({
                    name: doc.name,
                    type: 'Identity',
                    icon: doc.icon,
                    url: natInfo[doc.key],
                    color: 'primary'
                });
            }
        });
    }

    // Work Experience Documents
    if (employee.work_experience?.employee_previous_organization_experience_certificate) {
        documents.push({
            name: 'Experience Certificate',
            type: 'Work Experience',
            icon: 'solar:case-broken',
            url: employee.work_experience.employee_previous_organization_experience_certificate,
            color: 'warning'
        });
    }

    // Group documents by type for summary
    const documentsByType = documents.reduce((acc, doc) => {
        acc[doc.type] = (acc[doc.type] || 0) + 1;
        return acc;
    }, {});

    const getFileExtension = (url) => {
        try {
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            const extension = pathname.split('.').pop().toLowerCase();
            return extension;
        } catch {
            return 'file';
        }
    };

    const getFileIcon = (url) => {
        const extension = getFileExtension(url);
        switch (extension) {
            case 'pdf':
                return 'solar:file-text-broken';
            case 'doc':
            case 'docx':
                return 'solar:document-broken';
            case 'jpg':
            case 'jpeg':
            case 'png':
            case 'gif':
                return 'solar:gallery-broken';
            default:
                return 'solar:file-broken';
        }
    };

    const handleDownload = (url, filename) => {
        // Create a temporary anchor element to trigger download
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || 'document';
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleView = (url) => {
        window.open(url, '_blank');
    };

    return (
        <Card className="mb-3">
            <CardHeader className="d-flex align-items-center justify-content-between">
                <CardTitle as={'h4'}>Documents</CardTitle>
                {/* <Link href={`/employees/${employee.employee_id}/documents`}>
                    <Button variant="outline-primary" size="sm">
                        <IconifyIcon icon="solar:eye-broken" className="me-1" />
                        Manage
                    </Button>
                </Link> */}
            </CardHeader>
            <CardBody>
                {documents.length > 0 ? (
                    <>
                        <div className="d-flex flex-column gap-3">
                            {documents.slice(0, 6).map((doc, index) => (
                                <div key={index} className="d-flex align-items-center gap-3 p-2 border rounded">
                                    <div className={`avatar-sm bg-${doc.color} bg-opacity-10 rounded flex-centered`}>
                                        <IconifyIcon
                                            icon={getFileIcon(doc.url)}
                                            className={`text-${doc.color} fs-18`}
                                        />
                                    </div>
                                    <div className="flex-grow-1">
                                        <p className="mb-1 text-dark fw-medium fs-14">{doc.name}</p>
                                        <p className="text-muted mb-0 fs-12">
                                            {doc.type} • {getFileExtension(doc.url).toUpperCase()}
                                        </p>
                                    </div>
                                    <div className="d-flex gap-1">
                                        <Button
                                            variant="light"
                                            size="sm"
                                            onClick={() => handleView(doc.url)}
                                            title="View Document"
                                        >
                                            <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                        </Button>
                                        <Button
                                            variant="light"
                                            size="sm"
                                            onClick={() => handleDownload(doc.url, doc.name)}
                                            title="Download Document"
                                        >
                                            <IconifyIcon icon="solar:download-broken" className="fs-16" />
                                        </Button>
                                    </div>
                                </div>
                            ))}

                            {documents.length > 6 && (
                                <div className="text-center mt-2">
                                    <Link href={`/employees/${employee.employee_id}/documents`}>
                                        <Button variant="outline-primary" size="sm">
                                            <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                            View {documents.length - 6} More Documents
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Document Summary */}
                        <div className="mt-4 pt-3 border-top">
                            <h6 className="mb-3">Document Summary</h6>
                            <div className="row g-2 text-center">
                                {Object.entries(documentsByType).map(([type, count], index) => {
                                    const colors = {
                                        'Educational': 'success',
                                        'Identity': 'primary',
                                        'Work Experience': 'warning',
                                        'Profile': 'info'
                                    };
                                    const color = colors[type] || 'secondary';

                                    return (
                                        <div key={type} className="col-6">
                                            <div className={`bg-${color} bg-opacity-10 rounded p-2`}>
                                                <h6 className={`text-${color} mb-0`}>{count}</h6>
                                                <p className="text-muted mb-0 fs-11">{type}</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="mt-3 text-center">
                                <small className="text-muted">
                                    Total: {documents.length} document{documents.length !== 1 ? 's' : ''} available
                                </small>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="text-center py-4">
                        <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                        <h6 className="text-muted">No Documents</h6>
                        <p className="text-muted mb-3">No documents have been uploaded for this employee.</p>
                        <Link href={`/employees/${employee.employee_id}/edit`}>
                            <Button variant="primary" size="sm">
                                <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                Upload Documents
                            </Button>
                        </Link>
                    </div>
                )}

                {/* Missing Documents Alert */}
                {documents.length > 0 && documents.length < 5 && (
                    <div className="mt-3">
                        <Alert variant="warning" className="py-2">
                            <small>
                                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                <strong>Tip:</strong> Consider uploading additional documents like educational certificates or identity documents for a complete profile.
                            </small>
                        </Alert>
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

export default EmployeeDocuments;