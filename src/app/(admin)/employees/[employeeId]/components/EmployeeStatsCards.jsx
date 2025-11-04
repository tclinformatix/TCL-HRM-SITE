import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, Col, ProgressBar, Row } from 'react-bootstrap';

const EmployeeStatsCards = ({ employee, completionStats }) => {
    if (!employee) return null;

    // Calculate years of service
    const calculateYearsOfService = () => {
        if (!employee.employee_joining_date) return 0;
        const joiningDate = new Date(employee.employee_joining_date);
        const today = new Date();
        const yearsDiff = today.getFullYear() - joiningDate.getFullYear();
        const monthsDiff = today.getMonth() - joiningDate.getMonth();
        const daysDiff = today.getDate() - joiningDate.getDate();

        let years = yearsDiff;
        if (monthsDiff < 0 || (monthsDiff === 0 && daysDiff < 0)) {
            years--;
        }

        return Math.max(0, years);
    };

    // Calculate months of service for more precise calculation
    const calculateMonthsOfService = () => {
        if (!employee.employee_joining_date) return 0;
        const joiningDate = new Date(employee.employee_joining_date);
        const today = new Date();
        const yearsDiff = today.getFullYear() - joiningDate.getFullYear();
        const monthsDiff = today.getMonth() - joiningDate.getMonth();
        const daysDiff = today.getDate() - joiningDate.getDate();

        let totalMonths = yearsDiff * 12 + monthsDiff;
        if (daysDiff < 0) {
            totalMonths--;
        }

        return Math.max(0, totalMonths);
    };

    // Calculate total documents available
    const calculateDocumentsCount = () => {
        let count = 0;

        // Educational certificates
        if (employee.educational_information) {
            const eduInfo = employee.educational_information;
            [
                'employee_psc_certificate',
                'employee_jsc_certificate',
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

        // Nationality documents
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

        // Work experience certificate
        if (employee.work_experience?.employee_previous_organization_experience_certificate) {
            count++;
        }

        return count;
    };

    const yearsOfService = calculateYearsOfService();
    const monthsOfService = calculateMonthsOfService();
    const documentsCount = calculateDocumentsCount();

    // ✅ FIXED: Use completion stats passed from parent instead of calculating here
    // This ensures both places show the same percentage (78% in this case)
    const profileCompletion = completionStats?.completionPercentage || 0;

    // Format service display
    const getServiceDisplay = () => {
        if (yearsOfService >= 1) {
            return `${yearsOfService} Year${yearsOfService !== 1 ? 's' : ''}`;
        } else {
            return `${monthsOfService} Month${monthsOfService !== 1 ? 's' : ''}`;
        }
    };

    const statsData = [
        {
            title: 'Years of Service',
            value: yearsOfService,
            icon: 'solar:calendar-broken',
            count: getServiceDisplay(),
            variant: 'success'
        },
        {
            title: 'Documents Available',
            value: documentsCount,
            icon: 'solar:documents-broken',
            count: `${documentsCount} Document${documentsCount !== 1 ? 's' : ''}`,
            variant: 'warning'
        },
        {
            title: 'Profile Completion',
            value: profileCompletion,
            icon: 'solar:user-check-broken',
            count: `${profileCompletion}%`,
            progress: profileCompletion,
            variant: profileCompletion >= 80 ? 'success' : profileCompletion >= 60 ? 'warning' : 'danger'
        }
    ];

    return (
        <Card className="mb-3">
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
                                        <p className="mb-0 text-muted">
                                            {stat.title.includes('Service') ? 'Experience' :
                                                stat.title.includes('Documents') ? 'Available' : 'Progress'}
                                        </p>
                                    </div>
                                </div>
                                <div className="d-flex justify-content-between mt-4">
                                    <p className="mb-1 text-dark fw-medium fs-15">{stat.title}</p>
                                    <div>
                                        <p className="mb-0 text-dark fw-semibold fs-15">{stat.count}</p>
                                    </div>
                                </div>
                                {stat.progress !== undefined ? (
                                    <ProgressBar
                                        style={{ height: 10 }}
                                        striped
                                        animated
                                        variant={stat.variant}
                                        className="mt-2"
                                        now={stat.progress}
                                    />
                                ) :
                                    <div className="mt-2" style={{ height: 10 }}>

                                    </div>
                                }

                                {/* Additional info for each stat */}
                                <div className="mt-2">
                                    {stat.title.includes('Service') && (
                                        <small className="text-muted">
                                            {employee.employee_joining_date ?
                                                `Joined: ${new Date(employee.employee_joining_date).toLocaleDateString()}` :
                                                'No joining date set'
                                            }
                                        </small>
                                    )}
                                    {stat.title.includes('Documents') && (
                                        <small className="text-muted">
                                            {documentsCount > 0 ?
                                                'Including photo, certificates & ID docs' :
                                                'No documents uploaded'
                                            }
                                        </small>
                                    )}
                                    {stat.title.includes('Profile') && (
                                        <small className={`text-${stat.variant}`}>
                                            {profileCompletion >= 80 ? 'Profile Complete' :
                                                profileCompletion >= 60 ? 'Almost Complete' :
                                                    'Needs Completion'}
                                        </small>
                                    )}
                                </div>
                            </div>
                        </Col>
                    ))}
                </Row>
            </CardBody>
        </Card>
    );
};

export default EmployeeStatsCards;