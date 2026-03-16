'use client';

import { useState, useMemo } from 'react';
import { Badge, Button, Card, CardBody, CardHeader } from 'react-bootstrap';
import IconifyIcon  from '@/components/wrappers/IconifyIcon';
import TableView    from '@/components/TableView';
import { useModal } from '@/hooks/useModalView';

const fmt = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const WORK_STATUS = {
    pending:     { bg: 'warning',   label: 'Pending'     },
    planned:     { bg: 'info',      label: 'Planned'     },
    in_progress: { bg: 'primary',   label: 'In Progress' },
    paused:      { bg: 'secondary', label: 'Paused'      },
    delayed:     { bg: 'danger',    label: 'Delayed'     },
    cancelled:   { bg: 'dark',      label: 'Cancelled'   },
    completed:   { bg: 'success',   label: 'Completed'   },
    closed:      { bg: 'success',   label: 'Closed'      },
};

const WorksSection = ({ works, can, projectCode, companyId }) => {

    const [selectedWork, setSelectedWork] = useState(null);

    const workModal     = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    const columns = useMemo(() => [
        {
            key: 'project_work_id', label: 'Work ID',
            render: val => (
                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal font-monospace">
                    {val ?? '—'}
                </Badge>
            ),
        },
        { key: 'project_work_name', label: 'Work Name' },
        {
            key: 'project_work_status', label: 'Status',
            render: val => {
                const s = WORK_STATUS[val] ?? { bg: 'secondary', label: val ?? '—' };
                return (
                    <Badge bg={s.bg} className="bg-opacity-10 fw-normal" style={{ color: `var(--bs-${s.bg})` }}>
                        {s.label}
                    </Badge>
                );
            },
        },
        { key: 'expected_delivery_date', label: 'Expected Delivery', render: fmt },
        { key: 'created_at',             label: 'Created',           render: fmt },
    ], []);

    const actions = useMemo(() => [
        { key: 'view',    label: 'View',         icon: 'solar:eye-broken',                    variant: 'soft-primary',   visible: true,               onClick: w => { setSelectedWork(w); workModal.show();    } },
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: can.canUpdate,      onClick: w => { setSelectedWork(w); workModal.show();    } },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: can.canDelete,      onClick: w => { setSelectedWork(w); deleteModal.show();  } },
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: can.canAuditView,   onClick: w => { setSelectedWork(w); recordHistory.show(); } },
    ], [can, workModal, deleteModal, recordHistory]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <>
            {/* ── Action Buttons ───────────────────────────────── */}
            <Card className="mb-3">
                <CardBody className="py-2">
                    <div className="d-flex flex-wrap gap-2 align-items-center justify-content-end">
                        {can.canCreate && (
                            <Button variant="primary" size="sm">
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add Work
                            </Button>
                        )}
                        <Button variant="soft-info"      size="sm" disabled>
                            <IconifyIcon icon="solar:chart-broken"         className="me-1" /> Reports
                        </Button>
                        <Button variant="soft-warning"   size="sm" disabled>
                            <IconifyIcon icon="solar:calendar-broken"      className="me-1" /> Timeline
                        </Button>
                        <Button variant="soft-secondary" size="sm" disabled>
                            <IconifyIcon icon="solar:file-download-broken" className="me-1" /> Export
                        </Button>
                        {can.canAuditViewModel && (
                            <Button variant="secondary" size="sm" onClick={historyModal.show}>
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                            </Button>
                        )}
                    </div>
                </CardBody>
            </Card>

            {/* ── Works Table ──────────────────────────────────── */}
            <Card className="mb-3">
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">
                        <span className="fw-semibold d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18" />
                            Works
                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                {works.length}
                            </Badge>
                        </span>
                    </div>
                </CardHeader>
                <CardBody className="p-0">
                    <TableView
                        data={works}
                        columns={columns}
                        actions={actions}
                        emptyText="No works have been added to this project yet."
                    />
                </CardBody>
            </Card>

            {/* ── Work Modals (wire up when Work CRUD is ready) ── */}
            {/* <WorkModal show={workModal.open} work={selectedWork} projectCode={projectCode}
                companyId={companyId} onHide={() => { workModal.hide(); setSelectedWork(null); }}
                onSave={handleSaveWork} /> */}

            {/* <DeleteConfirmModal show={deleteModal.open} title="Delete Work"
                message="Are you sure you want to delete this work item?"
                itemName={selectedWork?.project_work_name}
                onHide={() => { deleteModal.hide(); setSelectedWork(null); }}
                onConfirm={handleDeleteWork} /> */}

            {/* <RecordHistoryModal show={recordHistory.open} modelName="Project Work"
                fetchData={() => projectApi.getHistory(selectedWork?.project_work_id)}
                onHide={() => { recordHistory.hide(); setSelectedWork(null); }} /> */}
        </>
    );
};

export default WorksSection;