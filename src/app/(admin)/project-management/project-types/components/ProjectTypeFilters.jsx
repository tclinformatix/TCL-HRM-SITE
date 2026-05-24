'use client';

import { Button, Card, CardBody, Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

const ProjectTypeFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProjectType,
    onOpenHistory,
}) => {
    return (
        <Card className="mb-3">
            <CardBody className="py-2">
                <Row className="align-items-end g-2">
                    <Col xs={12} md={4} lg={3}>
                        <UniversalSearchableDropdown
                            label="Company"
                            required
                            options={companyOptions}
                            value={company}
                            onChange={(e) => onCompanyChange(e.target.value)}
                            placeholder="Select company..."
                            showIcon={false}
                        />
                    </Col>

                    <Col xs={12} md={8} lg={9} className="d-flex flex-wrap justify-content-start justify-content-md-end gap-2 pb-1">
                        {canCreate && (
                            <Button
                                variant="primary"
                                size="sm"
                                className="text-nowrap"
                                onClick={onCreateProjectType}
                                disabled={!company}
                            >
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Project Type
                            </Button>
                        )}

                        {canAuditViewModel && (
                            <Button
                                variant="secondary"
                                size="sm"
                                className="text-nowrap"
                                onClick={onOpenHistory}
                            >
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                            </Button>
                        )}
                    </Col>
                </Row>
            </CardBody>
        </Card>
    );
};

export default ProjectTypeFilters;
