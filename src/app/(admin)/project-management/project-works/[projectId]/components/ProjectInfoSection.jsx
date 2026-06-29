'use client';

import { Col, Row } from 'react-bootstrap';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import formatDateText from '@/utils/formatDateText';
import { formatAmount } from '@/utils/numberFormatter';

const ProjectInfoSection = ({ data }) => {
    return (
        <DetailsCard title="Project Information">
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