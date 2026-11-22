'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';
import { GroupConflictError, payrollGroupApi } from '../utils/payrollGroupApi';
import { toPickerItems } from '../utils/pickerItems';

const EMPTY = { company: '', name: '', description: '', is_active: true, employee_ids: [] };

/**
 * Create or edit a payroll group and its members. An employee can be in one group only, so
 * picking someone from another group is allowed but confirmed: the first save comes back
 * with the conflicts, the modal lists them, and the second save moves them.
 */
const PayrollGroupFormModal = ({
    show,
    onHide,
    onSaved,
    record = null,
    companies = [],
    preselectedCompany = '',
}) => {
    const isEdit = Boolean(record?.id);
    const [form, setForm] = useState(EMPTY);
    const [employees, setEmployees] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingRecord, setLoadingRecord] = useState(false);
    const [conflicts, setConflicts] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!show) return;
        setConflicts([]);
        if (!isEdit) {
            setForm({ ...EMPTY, company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '') });
            return;
        }
        setLoadingRecord(true);
        payrollGroupApi.getById(record.id)
            .then((data) => setForm({
                company: String(data.company),
                name: data.name || '',
                description: data.description || '',
                is_active: Boolean(data.is_active),
                employee_ids: (data.members || []).map((m) => String(m.id)),
            }))
            .catch((err) => showToast(err.message || 'Failed to load the group.', 'danger'))
            .finally(() => setLoadingRecord(false));
    }, [show, isEdit, record?.id, preselectedCompany, companies]);

    useEffect(() => {
        if (!show || !form.company) return;
        setLoadingEmployees(true);
        payrollGroupApi.employees(form.company)
            .then((rows) => setEmployees(Array.isArray(rows) ? rows : []))
            .catch(() => setEmployees([]))
            .finally(() => setLoadingEmployees(false));
    }, [show, form.company]);

    const items = useMemo(() => toPickerItems(employees, record?.id), [employees, record?.id]);
    const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

    const toggle = (id) => {
        setConflicts([]);
        setForm((prev) => {
            const key = String(id);
            const ids = prev.employee_ids.includes(key)
                ? prev.employee_ids.filter((x) => x !== key)
                : [...prev.employee_ids, key];
            return { ...prev, employee_ids: ids };
        });
    };

    const selectAll = (ids, select) => {
        setConflicts([]);
        setForm((prev) => {
            const next = new Set(prev.employee_ids);
            ids.forEach((id) => (select ? next.add(String(id)) : next.delete(String(id))));
            return { ...prev, employee_ids: Array.from(next) };
        });
    };

    const handleSubmit = async () => {
        if (!form.company || !form.name.trim()) {
            showToast('Company and name are required.', 'danger');
            return;
        }
        setSubmitting(true);
        const payload = { ...form, move_existing: conflicts.length > 0 };
        try {
            const saved = isEdit
                ? await payrollGroupApi.update(record.id, payload)
                : await payrollGroupApi.create(payload);
            showToast(`Group "${saved.name}" saved.`, 'success');
            onSaved?.(saved);
        } catch (err) {
            if (err instanceof GroupConflictError) {
                setConflicts(err.conflicts);
            } else {
                let message = err.message;
                try { message = JSON.parse(err.message).error || message; } catch { /* plain text */ }
                showToast(message || 'Failed to save the group.', 'danger');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={isEdit ? 'Edit Payroll Group' : 'Create Payroll Group'}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={conflicts.length ? `Move ${conflicts.length} & Save` : (isEdit ? 'Save Group' : 'Create Group')}
            submitIcon={conflicts.length ? 'solar:transfer-horizontal-broken' : 'solar:check-circle-broken'}
            submitVariant={conflicts.length ? 'warning' : 'primary'}
            submitting={submitting}
            submitDisabled={submitting || loadingRecord || !form.company || !form.name.trim()}
            loading={loadingRecord}
        >
            <Row className="g-3">
                {!isEdit && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={form.company}
                            onChange={(e) => setForm({ ...EMPTY, company: e.target.value })}
                            required
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                )}
                <Col md={8}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Group Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            maxLength={100}
                            placeholder="e.g. Operators, Drivers"
                            value={form.name}
                            onChange={(e) => set('name', e.target.value)}
                        />
                    </Form.Group>
                </Col>
                <Col md={4} className="d-flex align-items-end">
                    <Form.Check
                        type="switch"
                        id="payroll-group-active-switch"
                        label={form.is_active ? 'Active' : 'Inactive'}
                        checked={form.is_active}
                        onChange={(e) => set('is_active', e.target.checked)}
                        className="fs-13 fw-medium mb-2"
                    />
                </Col>
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">Description</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Optional"
                            value={form.description}
                            onChange={(e) => set('description', e.target.value)}
                        />
                    </Form.Group>
                </Col>
                <Col md={12}>
                    <SearchableCheckboxList
                        label={`Employees (${form.employee_ids.length} selected)`}
                        items={items}
                        selectedIds={form.employee_ids}
                        onToggle={toggle}
                        onSelectAll={selectAll}
                        placeholder="Search by name, ID, location…"
                        emptyText={form.company ? 'No active employees found.' : 'Pick a company first.'}
                        loading={loadingEmployees}
                        maxHeight="300px"
                        dropdown={false}
                        showIdBadge
                        disabled={!form.company}
                    />
                    <Form.Text className="text-muted fs-11">
                        Groups only narrow the payroll records sheet and disbursement lists. They never change
                        calculations, vouchers or reports. An employee can be in one group at a time.
                    </Form.Text>
                </Col>
                {conflicts.length > 0 && (
                    <Col md={12}>
                        <Alert variant="warning" className="mb-0 fs-13">
                            <div className="fw-semibold mb-1">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                {conflicts.length} employee{conflicts.length > 1 ? 's are' : ' is'} already in another group
                            </div>
                            <ul className="mb-1 ps-3">
                                {conflicts.slice(0, 8).map((c) => (
                                    <li key={c.id}>{c.name} ({c.employee_id}) — {c.group}</li>
                                ))}
                                {conflicts.length > 8 && <li>and {conflicts.length - 8} more</li>}
                            </ul>
                            Saving again moves them to this group.
                        </Alert>
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};

export default PayrollGroupFormModal;
