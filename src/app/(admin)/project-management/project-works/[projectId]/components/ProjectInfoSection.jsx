'use client';

import { Col, Row, Form } from 'react-bootstrap';
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard';
import formatDateText from '@/utils/formatDateText';
import { formatAmount } from '@/utils/numberFormatter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';

const ProjectInfoSection = ({
    data,
    isEditing,
    formData,
    onChange,
    locations = [],
    managers = [],
    locationsLoading = false,
    managersLoading = false,
}) => {
    const locationOptions = useOpt(locations, 'id', 'location_name');
    const managerOptions  = useOpt(managers, 'employee_id', e => e.employee_id ? `${e.employee_full_name} (${e.employee_id})` : e.employee_full_name);

    const editContent = (
        <Row className="g-3">
            <DetailsFormField label="Project Name" required xl={3} lg={4} sm={6}>
                <Form.Control
                    type="text"
                    value={formData?.project_name ?? ''}
                    onChange={(e) => onChange('project_name', e.target.value)}
                    required
                />
            </DetailsFormField>

            <DetailsFormField label="Short Name" xl={3} lg={4} sm={6}>
                <Form.Control
                    type="text"
                    value={formData?.short_name ?? ''}
                    onChange={(e) => onChange('short_name', e.target.value)}
                    placeholder="e.g. DRR-P2"
                    maxLength={50}
                />
            </DetailsFormField>

            <DetailsFormField label="Project Value" xl={3} lg={4} sm={6}>
                <Form.Control
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formData?.project_value ?? ''}
                    onChange={(e) => onChange('project_value', e.target.value)}
                    placeholder="e.g. 5000000.00"
                />
            </DetailsFormField>

            <DetailsFormField label="Location" xl={3} lg={4} sm={6}>
                <UniversalSearchableDropdown
                    options={locationOptions}
                    value={formData?.project_location ?? ''}
                    onChange={(e) => onChange('project_location', e.target.value)}
                    placeholder={locationsLoading ? 'Loading locations…' : 'Select Location'}
                    disabled={locationsLoading}
                    showIcon={false}
                />
            </DetailsFormField>

            <DetailsFormField label="Manager" xl={3} lg={4} sm={6}>
                <UniversalSearchableDropdown
                    options={managerOptions}
                    value={formData?.manager ?? ''}
                    onChange={(e) => onChange('manager', e.target.value)}
                    placeholder={!formData?.project_location ? 'Select location first' : managersLoading ? 'Loading managers…' : 'Select Manager'}
                    disabled={!formData?.project_location || managersLoading}
                    showIcon={false}
                />
            </DetailsFormField>

            <DetailsFormField label="Project Code" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.project_code || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Project Type" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.project_type?.type_name || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Company" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.project_type?.company?.company_name || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Created" xl={3} lg={4} sm={6}>
                <Form.Control value={formatDateText(data?.created_at) || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Last Updated" xl={3} lg={4} sm={6}>
                <Form.Control value={formatDateText(data?.updated_at) || ''} disabled />
            </DetailsFormField>
        </Row>
    );

    return (
        <DetailsCard title="Project Information" isEditing={isEditing} editContent={editContent}>
            <DetailsField label="Project Code" xl={3} lg={4} sm={6} fontMonospace fwSemibold value={data.project_code} />
            <DetailsField label="Project Name" xl={3} lg={4} sm={6} value={data.project_name} />
            <DetailsField label="Short Name" xl={3} lg={4} sm={6} value={data.short_name} />
            <DetailsField label="Project Type" xl={3} lg={4} sm={6} value={data.project_type?.type_name} />
            <DetailsField label="Company" xl={3} lg={4} sm={6} value={data.project_type?.company?.company_name} />
            <DetailsField 
                label="Location" 
                xl={3} 
                lg={4} 
                sm={6} 
                value={data.project_location?.location_name ?? (typeof data.project_location === 'string' ? data.project_location : null)} 
            />
            <DetailsField 
                label="Manager" 
                xl={3} 
                lg={4} 
                sm={6} 
                value={data.manager?.employee_full_name 
                    ? `${data.manager.employee_full_name}${data.manager.employee_id ? ` (${data.manager.employee_id})` : ''}` 
                    : (typeof data.manager === 'string' ? data.manager : null)} 
            />
            <DetailsField label="Project Value" xl={3} lg={4} sm={6} value={data.project_value ? formatAmount(data.project_value) : null} />
            <DetailsField label="Created" xl={3} lg={4} sm={6} value={formatDateText(data.created_at)} />
            <DetailsField label="Last Updated" xl={3} lg={4} sm={6} value={formatDateText(data.updated_at)} />
        </DetailsCard>
    );
};

export default ProjectInfoSection;