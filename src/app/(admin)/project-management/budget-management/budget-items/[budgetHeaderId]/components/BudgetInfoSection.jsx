'use client';

import { useState } from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Collapse, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useModal } from '@/hooks/useModalView';
import TableView from '@/components/table/TableView';
import { boqBudgetingApi } from '../../../utils/budgetApi';
import { useBudgetVersionTableConfig } from '../../../hooks/useBudgetVersionTableConfig';

import BudgetingModal from '../../../components/BudgetingModal';
import formatDateText from '@/utils/formatDateText';

const STATUS_BADGE = {
    Draft: { bg: 'secondary', label: 'Draft' },
    Submitted: { bg: 'warning', label: 'Submitted' },
    Approved: { bg: 'success', label: 'Approved' },
    Rejected: { bg: 'danger', label: 'Rejected' },
    Deleted: { bg: 'dark', label: 'Deleted' },
};

const Field = ({ label, children }) => (
    <Col lg={3} md={4} sm={6} xs={12}>
        <div className="mb-3">
            <small className="d-block mb-1 text-uppercase text-muted"
                style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                {label}
            </small>
            <div className="fw-medium text-dark">{children ?? <span className="text-muted">—</span>}</div>
        </div>
    </Col>
);

const BudgetInfoSection = ({ data, uiPermissions, router, onRefresh }) => {
    const editModal = useModal();
    const { columns } = useBudgetVersionTableConfig();

    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [versionsOpen, setVersionsOpen] = useState(false);

    const handleSave = async (formData) => {
        setSubmitting(true); setModalError('');
        try {
            await boqBudgetingApi.update(data.id, formData);
            editModal.hide();
            onRefresh();
        } catch (err) {
            setModalError(err.message || 'Failed to update budgeting header.');
        } finally {
            setSubmitting(false);
        }
    };

    const statusCfg = STATUS_BADGE[data?.status_display] ?? { bg: 'secondary', label: data?.status_display ?? '—' };
    const isEditable = data?.status_display === 'Draft' || data?.status_display === 'Rejected';

    return (
        <>
            <Card className="mb-3">
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-2">
                            <span className="fw-semibold d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-18" />
                                Budgeting Header Information
                            </span>
                        </div>

                        <div className="d-flex gap-2">

                            {uiPermissions.canUpdate && isEditable && (
                                <AppButton variant="soft-warning" size="sm"
                                    onClick={() => { setModalError(''); editModal.show(); }}>
                                    <IconifyIcon icon="solar:pen-2-broken" className="" /> Edit
                                </AppButton>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardBody>
                    <Row>
                        <Field label="Title">{data?.title}</Field>
                        <Field label="BOQ Header Code">
                            {data?.boq_header_code && (<a
                                href={`/project-management/boq-management/boq-items/${data?.boq_header_code}?from=budget-lines`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none"
                                title="Click to view BOQ Header Details"
                            >
                                {data?.boq_header_code ?? '—'}
                            </a>)}
                        </Field>
                        <Field label="Status">
                            <Badge bg={statusCfg.bg}>{statusCfg.label}</Badge>
                        </Field>
                        <Field label="VAT (%)">
                            {data?.vat !== undefined && data?.vat !== null ? (
                                <span className="font-monospace">
                                    {Number(data.vat).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%
                                </span>
                            ) : '—'}
                        </Field>
                        <Field label="Project">{data?.boq_header_project_name}</Field>
                        <Field label="Project Code">
                            {data?.boq_header_project_code && (<a
                                href={`/project-management/project-works/${data?.boq_header_project_code}?from=budget-lines`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none"
                                title="Click to view Project Details"
                            >
                                {data?.boq_header_project_code ?? '—'}
                            </a>)}
                        </Field>
                        <Field label="Created At">{formatDateText(data?.created_at)}</Field>
                        <Field label="Created By">
                            {data?.created_by?.employee_full_name
                                ? <>
                                    {data.created_by.employee_full_name}
                                    {data.created_by.employee_id && (
                                        <span className="text-muted"> ({data.created_by.employee_id})</span>
                                    )}
                                    {data.created_by.company_name && (
                                        <small className="d-block text-muted">{data.created_by.company_name}</small>
                                    )}
                                </>
                                : '—'}
                        </Field>
                    </Row>

                    {/* Versions — collapsible */}
                    {data?.boq_budget_versions?.length > 0 && (
                        <div className="mt-2">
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
                                <div className="mt-2">
                                    <TableView
                                        data={data.boq_budget_versions}
                                        columns={columns}
                                        showSerial={false}
                                        bordered
                                    />
                                </div>
                            </Collapse>
                        </div>
                    )}
                </CardBody>
            </Card>

            <BudgetingModal
                show={editModal.open}
                mode="edit"
                item={data}
                onHide={() => { editModal.hide(); setModalError(''); }}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />
        </>
    );
};

export default BudgetInfoSection;
