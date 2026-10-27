'use client';

import { Row, Form } from 'react-bootstrap';
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard';
import formatDateText from '@/utils/formatDateText';
import { formatAmount } from '@/utils/numberFormatter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const ProjectInfoSection = ({
    data,
    isEditing,
    formData,
    onChange,
    fields = [],
}) => {
    const locationField = fields.find((f) => f.label === 'Location') || {};
    const managerField = fields.find((f) => f.label === 'Manager') || {};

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
                    options={locationField.options || []}
                    fetchOptions={locationField.fetchOptions}
                    value={formData?.project_location ?? ''}
                    onChange={(e) => onChange('project_location', e.target.value)}
                    placeholder={locationField.placeholder || 'Select Location'}
                    showIcon={false}
                    disabled={locationField.disabled}
                    valueKey="value"
                    labelKey="label"
                    hasMore={locationField.hasMore}
                    nextUrl={locationField.nextUrl}
                    initialLabel={data?.project_location?.location_name || undefined}
                />
            </DetailsFormField>

            <DetailsFormField label="Manager" xl={3} lg={4} sm={6}>
                <UniversalSearchableDropdown
                    options={managerField.options || []}
                    fetchOptions={managerField.fetchOptions}
                    value={formData?.manager ?? ''}
                    onChange={(e) => onChange('manager', e.target.value)}
                    placeholder={managerField.placeholder || 'Search manager…'}
                    disabled={managerField.disabled}
                    showIcon={false}
                    valueKey="value"
                    labelKey="label"
                    hasMore={managerField.hasMore}
                    nextUrl={managerField.nextUrl}
                    initialLabel={
                        data?.manager?.employee_id
                            ? (data.manager.employee_full_name ? `${data.manager.employee_full_name} (${data.manager.employee_id})` : String(data.manager.employee_id))
                            : undefined
                    }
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
            <DetailsField label="Client" xl={3} lg={4} sm={6} value={data.customer_name || 'Internal project'} />
            <DetailsField label="Created" xl={3} lg={4} sm={6} value={formatDateText(data.created_at)} />
            <DetailsField label="Last Updated" xl={3} lg={4} sm={6} value={formatDateText(data.updated_at)} />
        </DetailsCard>
    );
};

export default ProjectInfoSection;