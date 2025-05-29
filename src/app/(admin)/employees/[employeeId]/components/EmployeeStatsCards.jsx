import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, Col, ProgressBar, Row } from 'react-bootstrap';

const EmployeeStatsCards = ({ employee }) => {
    if (!employee) return null;

    // Calculate years of service
    const calculateYearsOfService = () => {
        if (!employee.employee_joining_date) return 0;
        const joiningDate = new Date(employee.employee_joining_date);
        const today = new Date();
        const yearsDiff = today.getFullYear() - joiningDate.getFullYear();
        const monthsDiff = today.getMonth() - joiningDate.getMonth();
        const totalMonths = yearsDiff * 12 + monthsDiff;
        return Math.max(0, Math.floor(totalMonths / 12));
    };

    // Calculate total documents available
    const calculateDocumentsCount = () => {
        let count = 0;
        if (employee.educational_information) {
            const eduInfo = employee.educational_information;
            [
                'employee_ssc_certificate',
                'employee_hsc_certificate',
                'employee_diploma_certificate',
                'employee_bachelor_certificate',
                'employee_master_certificate',
                'employee_phd_certificate'
            ].forEach(cert => {
                if (eduInfo[cert]) count++;
            });
        }
        if (employee.nationality_information) {
            const natInfo = employee.nationality_information;
            [
                'employee_national_id_scanned_copy',
                'employee_passport_scanned_copy',
                'employee_other_nationality_document'
            ].forEach(doc => {
                if (natInfo[doc]) count++;
            });
        }
        if (employee.work_experience?.employee_previous_organization_experience_certificate) {
            count++;
        }
        return count;
    };

    // Determine profile completion percentage
    const calculateProfileCompletion = () => {
        let totalFields = 0;
        let completedFields = 0;

        // Basic Information (8 fields)
        const basicFields = [
            'employee_first_name', 'employee_last_name', 'employee_company',
            'employee_department', 'employee_designation', 'employee_status',
            'employee_hiring_date', 'employee_joining_date'
        ];
        totalFields += basicFields.length;
        basicFields.forEach(field => {
            if (employee[field]) completedFields++;
        });

        // Contact Information (4 main fields)
        if (employee.contact_information) {
            const contactFields = [
                'employee_personal_contact_no', 'employee_personal_email',
                'employee_present_address', 'employee_permanent_address'
            ];
            totalFields += contactFields.length;
            contactFields.forEach(field => {
                if (employee.contact_information[field]) completedFields++;
            });
        } else {
            totalFields += 4;
        }

        // Personal Information (4 main fields)
        if (employee.personal_information) {
            const personalFields = [
                'employee_gender', 'employee_date_of_birth',
                'employee_fathers_name', 'employee_mothers_name'
            ];
            totalFields += personalFields.length;
            personalFields.forEach(field => {
                if (employee.personal_information[field]) completedFields++;
            });
        } else {
            totalFields += 4;
        }

        return Math.round((completedFields / totalFields) * 100);
    };

    const statsData = [
        {
            title: 'Years of Service',
            value: calculateYearsOfService(),
            icon: 'solar:calendar-broken',
            count: `${calculateYearsOfService()} Year${calculateYearsOfService() !== 1 ? 's' : ''}`,
            progress: Math.min((calculateYearsOfService() / 10) * 100, 100), // Max 10 years scale
            variant: 'success'
        },
        {
            title: 'Documents Available',
            value: calculateDocumentsCount(),
            icon: 'solar:documents-broken',
            count: `${calculateDocumentsCount()} Document${calculateDocumentsCount() !== 1 ? 's' : ''}`,
            progress: Math.min((calculateDocumentsCount() / 8) * 100, 100), // Max 8 documents
            variant: 'warning'
        },
        {
            title: 'Profile Completion',
            value: calculateProfileCompletion(),
            icon: 'solar:user-check-broken',
            count: `${calculateProfileCompletion()}%`,
            progress: calculateProfileCompletion(),
            variant: 'primary'
        }
    ];

    return (
        <Card>
            <CardBody>
                <Row>
                    {statsData.map((stat, idx) => (
                        <Col lg={4} key={idx}>
                            <div className="border p-3 rounded">
                                <div className="d-flex gap-3 align-items-center">
                                    <div className={`avatar bg-${stat.variant} bg-opacity-10 rounded flex-centered`}>
                                        <IconifyIcon
                                            icon={stat.icon}
                                            width={28}
                                            height={28}
                                            className={`fs-28 text-${stat.variant}`}
                                        />
                                    </div>
                                    <div>
                                        <p className="text-dark fw-semibold fs-16 mb-0">{stat.title}</p>
                                        <p className="mb-0 text-muted">{stat.title.includes('Service') ? 'Experience' : 'Status'}</p>
                                    </div>
                                </div>
                                <div className="d-flex justify-content-between mt-4">
                                    <p className="mb-1 text-dark fw-medium fs-15">{stat.title}</p>
                                    <div>
                                        <p className="mb-0 text-dark fw-semibold fs-15">{stat.count}</p>
                                    </div>
                                </div>
                                <ProgressBar
                                    style={{ height: 10 }}
                                    striped
                                    animated
                                    variant={stat.variant}
                                    className="mt-2"
                                    now={stat.progress}
                                />
                            </div>
                        </Col>
                    ))}
                </Row>
            </CardBody>
        </Card>
    );
};

export default EmployeeStatsCards;