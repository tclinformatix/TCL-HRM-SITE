'use client';

import { useState } from 'react';
import { Badge, Collapse, Col, Form, Row } from 'react-bootstrap';
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard';
import TableView from '@/components/table/TableView';
import { useBudgetVersionTableConfig } from '../../../hooks/useBudgetVersionTableConfig';
import formatDateText from '@/utils/formatDateText';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const STATUS_BADGE = {
    Draft: { bg: 'secondary', label: 'Draft' },
    Submitted: { bg: 'warning', label: 'Submitted' },
    Approved: { bg: 'success', label: 'Approved' },
    Rejected: { bg: 'danger', label: 'Rejected' },
    Deleted: { bg: 'dark', label: 'Deleted' },
};

const BudgetInfoSection = ({ data, isEditing, formData, onChange }) => {
    const { columns } = useBudgetVersionTableConfig();
    const [versionsOpen, setVersionsOpen] = useState(false);

    const statusCfg = STATUS_BADGE[data?.status_display] ?? { bg: 'secondary', label: data?.status_display ?? '—' };

    const editContent = (
        <Row className="g-3">
            <DetailsFormField label="Title" required xl={3} lg={4} sm={6}>
                <Form.Control
                    type="text"
                    value={formData?.title ?? ''}
                    onChange={(e) => onChange('title', e.target.value)}
                    required
                />
            </DetailsFormField>

            <DetailsFormField label="VAT (%)" xl={3} lg={4} sm={6}>
                <Form.Control
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    value={formData?.vat ?? ''}
                    onChange={(e) => onChange('vat', e.target.value)}
                    placeholder="e.g. 15"
                />
            </DetailsFormField>

            <DetailsFormField label="BOQ Header Code" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.boq_header_code || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Status" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.status_display || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Project" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.boq_header_project_name || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Project Code" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.boq_header_project_code || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Created At" xl={3} lg={4} sm={6}>
                <Form.Control value={formatDateText(data?.created_at) || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Created By" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.created_by?.employee_full_name || ''} disabled />
            </DetailsFormField>
        </Row>
    );

    return (
        <DetailsCard title="Budgeting Header Information" isEditing={isEditing} editContent={editContent} className="h-auto">
            <DetailsField label="Title" xl={3} lg={4} sm={6} value={data?.title} />
            <DetailsField label="BOQ Header Code" xl={3} lg={4} sm={6}>
                {data?.boq_header_code ? (
                    <a
                        href={`/project-management/boq-management/boq-items/${data?.boq_header_code}?from=budget-lines`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
                        title="Click to view BOQ Header Details"
                    >
                        {data?.boq_header_code}
                    </a>
                ) : (
                    '—'
                )}
            </DetailsField>
            <DetailsField label="Status" xl={3} lg={4} sm={6}>
                <Badge bg={statusCfg.bg}>{statusCfg.label}</Badge>
            </DetailsField>
            <DetailsField label="VAT (%)" xl={3} lg={4} sm={6}>
                {data?.vat !== undefined && data?.vat !== null ? (
                    <span className="font-monospace">
                        {Number(data.vat).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%
                    </span>
                ) : (
                    '—'
                )}
            </DetailsField>
            <DetailsField label="Project" xl={3} lg={4} sm={6} value={data?.boq_header_project_name} />
            <DetailsField label="Project Code" xl={3} lg={4} sm={6}>
                {data?.boq_header_project_code ? (
                    <a
                        href={`/project-management/project-works/${data?.boq_header_project_code}?from=budget-lines`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
                        title="Click to view Project Details"
                    >
                        {data?.boq_header_project_code}
                    </a>
                ) : (
                    '—'
                )}
            </DetailsField>
            <DetailsField label="Created At" xl={3} lg={4} sm={6} value={formatDateText(data?.created_at)} />
            <DetailsField label="Created By" xl={3} lg={4} sm={6}>
                {data?.created_by?.employee_full_name ? (
                    <>
                        {data.created_by.employee_full_name}
                        {data.created_by.employee_id && (
                            <span className="text-muted"> ({data.created_by.employee_id})</span>
                        )}
                        {data.created_by.company_name && (
                            <small className="d-block text-muted">{data.created_by.company_name}</small>
                        )}
                    </>
                ) : (
                    '—'
                )}
            </DetailsField>

            {/* Versions — collapsible table */}
            {data?.boq_budget_versions?.length > 0 && (
                <Col xs={12} className="mt-3">
                    <button
                        type="button"
                        className="btn btn-link p-0 text-decoration-none d-flex align-items-center gap-1"
                        style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}
                        onClick={() => setVersionsOpen(o => !o)}
                        aria-expanded={versionsOpen}
                    >
                        <IconifyIcon
                            icon={versionsOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                            className="fs-14 text-muted"
                        />
                        <span className="text-uppercase text-muted fw-semibold">
                            Budget Versions
                        </span>
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal ms-1" style={{ fontSize: '0.65rem' }}>
                            {data.boq_budget_versions.length}
                        </Badge>
                    </button>

                    <Collapse in={versionsOpen}>
                        <div className="mt-2 w-100">
                            <TableView
                                data={data.boq_budget_versions}
                                columns={columns}
                                showSerial={false}
                                bordered
                            />
                        </div>
                    </Collapse>
                </Col>
            )}
        </DetailsCard>
    );
};

export default BudgetInfoSection;
