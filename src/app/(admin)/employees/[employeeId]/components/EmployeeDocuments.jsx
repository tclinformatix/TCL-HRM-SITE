import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap';
import Link from 'next/link';

const EmployeeDocuments = ({ employee }) => {
    if (!employee) return null;

    // Collect all available documents
    const documents = [];

    // Educational Documents
    if (employee.educational_information) {
        const eduInfo = employee.educational_information;
        if (eduInfo.employee_ssc_certificate) {
            documents.push({
                name: 'SSC Certificate',
                type: 'Educational',
                icon: 'solar:document-broken',
                url: eduInfo.employee_ssc_certificate,
                color: 'success'
            });
        }
        if (eduInfo.employee_hsc_certificate) {
            documents.push({
                name: 'HSC Certificate',
                type: 'Educational',
                icon: 'solar:document-broken',
                url: eduInfo.employee_hsc_certificate,
                color: 'success'
            });
        }
        if (eduInfo.employee_bachelor_certificate) {
            documents.push({
                name: 'Bachelor Certificate',
                type: 'Educational',
                icon: 'solar:document-broken',
                url: eduInfo.employee_bachelor_certificate,
                color: 'success'
            });
        }
        if (eduInfo.employee_master_certificate) {
            documents.push({
                name: 'Master Certificate',
                type: 'Educational',
                icon: 'solar:document-broken',
                url: eduInfo.employee_master_certificate,
                color: 'success'
            });
        }
    }

    // Nationality Documents
    if (employee.nationality_information) {
        const natInfo = employee.nationality_information;
        if (natInfo.employee_national_id_scanned_copy) {
            documents.push({
                name: 'National ID Copy',
                type: 'Identity',
                icon: 'solar:card-broken',
                url: natInfo.employee_national_id_scanned_copy,
                color: 'primary'
            });
        }
        if (natInfo.employee_passport_scanned_copy) {
            documents.push({
                name: 'Passport Copy',
                type: 'Identity',
                icon: 'solar:passport-broken',
                url: natInfo.employee_passport_scanned_copy,
                color: 'primary'
            });
        }
    }

    // Work Experience Documents
    if (employee.work_experience?.employee_previous_organization_experience_certificate) {
        documents.push({
            name: 'Experience Certificate',
            type: 'Work Experience',
            icon: 'solar:case-broken',
            url: employee.work_experience.employee_previous_organization_experience_certificate,
            color: 'info'
        });
    }

    return (
        <Card>
            <CardHeader className="d-flex align-items-center justify-content-between">
                <CardTitle as={'h4'}>Documents</CardTitle>
                <Link href={`/employees/${employee.employee_id}/documents`}>
                    <Button variant="outline-primary" size="sm">
                        <IconifyIcon icon="solar:eye-broken" className="me-1" />
                        View All
                    </Button>
                </Link>
            </CardHeader>
            <CardBody>
                {documents.length > 0 ? (
                    <div className="d-flex flex-column gap-3">
                        {documents.slice(0, 5).map((doc, index) => (
                            <div key={index} className="d-flex align-items-center gap-3 p-2 border rounded">
                                <div className={`avatar-sm bg-${doc.color} bg-opacity-10 rounded flex-centered`}>
                                    <IconifyIcon
                                        icon={doc.icon}
                                        className={`text-${doc.color} fs-18`}
                                    />
                                </div>
                                <div className="flex-grow-1">
                                    <p className="mb-1 text-dark fw-medium fs-14">{doc.name}</p>
                                    <p className="text-muted mb-0 fs-12">{doc.type}</p>
                                </div>
                                <div>
                                    <Button
                                        variant="light"
                                        size="sm"
                                        onClick={() => window.open(doc.url, '_blank')}
                                        title="Download Document"
                                    >
                                        <IconifyIcon icon="solar:download-broken" className="fs-16" />
                                    </Button>
                                </div>
                            </div>
                        ))}

                        {documents.length > 5 && (
                            <div className="text-center mt-2">
                                <Link href={`/employees/${employee.employee_id}/documents`}>
                                    <Button variant="outline-primary" size="sm">
                                        View {documents.length - 5} More Documents
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </div>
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

                {/* Document Summary */}
                {documents.length > 0 && (
                    <div className="mt-4 pt-3 border-top">
                        <div className="row g-2 text-center">
                            <div className="col-4">
                                <div className="bg-success bg-opacity-10 rounded p-2">
                                    <h6 className="text-success mb-0">
                                        {documents.filter(doc => doc.type === 'Educational').length}
                                    </h6>
                                    <p className="text-muted mb-0 fs-11">Educational</p>
                                </div>
                            </div>
                            <div className="col-4">
                                <div className="bg-primary bg-opacity-10 rounded p-2">
                                    <h6 className="text-primary mb-0">
                                        {documents.filter(doc => doc.type === 'Identity').length}
                                    </h6>
                                    <p className="text-muted mb-0 fs-11">Identity</p>
                                </div>
                            </div>
                            <div className="col-4">
                                <div className="bg-info bg-opacity-10 rounded p-2">
                                    <h6 className="text-info mb-0">
                                        {documents.filter(doc => doc.type === 'Work Experience').length}
                                    </h6>
                                    <p className="text-muted mb-0 fs-11">Experience</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

export default EmployeeDocuments;