import { useState, useEffect, useMemo } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { costCenterApi } from '../../utils/costCenterApi';

const empty = {
    cost_center_name: '',
short_name: '',
cost_center_type: '',
is_active: true,
    cost_center_location: '',
cost_center_project: '',
manager: '',
is_payroll_default: false,
};

const CostCenterModal = ({ show, mode, costCenter, types = [], companyId, onHide, onSave, submitting, error = '' }) => {
    const [formData, setFormData] = useState(empty);
    const [errors, setErrors] = useState({});
    const [locations, setLocations] = useState([]);
    const [projects, setProjects] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [utilsLoading, setUtilsLoading] = useState(false);

    useEffect(() => {
        if (!show) return;
        if (mode === 'edit' && costCenter) {
            setFormData({
                cost_center_name: costCenter.cost_center_name || '',
                short_name: costCenter.short_name || '',
                cost_center_type: costCenter.cost_center_type ?? '',
                is_active: costCenter.is_active ?? true,
                cost_center_location: costCenter.cost_center_location ?? '',
                cost_center_project: costCenter.cost_center_project ?? '',
                manager: costCenter.manager ?? '',
                is_payroll_default: costCenter.is_payroll_default ?? false,
            });
        } else {
            setFormData(empty);
        }
        setErrors({});
    }, [show, mode, costCenter]);

    useEffect(() => {
        if (!show || !companyId) return;
        (async () => {
            try {
                setUtilsLoading(true);
                const res = await costCenterApi.getUtils(companyId);
                setLocations(res?.locations || []);
                setProjects(res?.projects || []);
                setEmployees(res?.employees || []);
            } catch {
                setLocations([]); setProjects([]); setEmployees([]);
            } finally {
                setUtilsLoading(false);
            }
        })();
    }, [show, companyId]);

    const typeOptions = useMemo(
        () => types.map((t) => ({ label: t.type_name, value: t.id })),
        [types]
    );
    const locationOptions = useMemo(
        () => locations.map((l) => ({ label: l.location_name, value: l.id })),
        [locations]
    );
    const projectOptions = useMemo(
        () => projects.map((p) => ({ label: `${p.project_name} (${p.project_code})`, value: p.project_code })),
        [projects]
    );
    const managerOptions = useMemo(
        () => employees.map((e) => ({ label: `${e.employee_full_name} (${e.employee_id})`, value: e.employee_id })),
        [employees]
    );

    const change = (field, value) => {
        setFormData((p) => {
            const next = { ...p, [field]: value };
            // is_payroll_default only means something for a centre tied to a location, and
            // only for an active one — clearing either would leave a stale default sitting
            // on a centre that can no longer carry it.
            if (field === 'cost_center_location' && !value) next.is_payroll_default = false;
            if (field === 'is_active' && !value) next.is_payroll_default = false;
            return next;
        });
        if (errors[field]) setErrors((p) => { const n = { ...p }; delete n[field]; return n; });
    };

    const validate = () => {
        const e = {};
        if (!formData.cost_center_name.trim()) e.cost_center_name = 'Name is required';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const submit = (e) => {
        e.preventDefault();
        if (!validate()) return;
        onSave({
            ...formData,
            cost_center_type: formData.cost_center_type || null,
            cost_center_location: formData.cost_center_location || null,
            cost_center_project: formData.cost_center_project || null,
            manager: formData.manager || null,
        });
    };

    const title = mode === 'create' ? 'Add Cost Center' : 'Edit Cost Center';

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:pie-chart-2-broken" className="me-2" />
                    {title}
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={submit}>
                <Modal.Body style={{ maxHeight: 'calc(85vh - 130px)', overflowY: 'auto' }}>
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            {error}
                        </Alert>
                    )}
                    <Row>
                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., Head Office, Project Alpha"
                                    value={formData.cost_center_name}
                                    onChange={(e) => change('cost_center_name', e.target.value)}
                                    isInvalid={!!errors.cost_center_name}
                                    maxLength={100}
                                />
                                <Form.Control.Feedback type="invalid">{errors.cost_center_name}</Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Short Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="e.g., HO"
                                    value={formData.short_name}
                                    onChange={(e) => change('short_name', e.target.value)}
                                    maxLength={50}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                    <Row>
                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <UniversalSearchableDropdown
                                    label="Type"
                                    name="cost_center_type"
                                    options={typeOptions}
                                    value={formData.cost_center_type}
                                    onChange={(e) => change('cost_center_type', e.target.value)}
                                    placeholder="Select type"
                                    showIcon={false}
                                />
                                <Form.Text className="text-muted">
                                    Manage the list of types from the “Types” button on the cost-center list.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Status</Form.Label>
                                <Form.Check
                                    type="switch"
                                    id="cc-active-switch"
                                    label={formData.is_active ? 'Active' : 'Inactive'}
                                    checked={formData.is_active}
                                    onChange={(e) => change('is_active', e.target.checked)}
                                    className="mt-2"
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                    <Row>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <UniversalSearchableDropdown
                                    label="Location"
                                    name="cost_center_location"
                                    options={locationOptions}
                                    value={formData.cost_center_location}
                                    onChange={(e) => change('cost_center_location', e.target.value)}
                                    placeholder="Select location"
                                    showIcon={false}
                                    loading={utilsLoading}
                                    disabled={utilsLoading}
                                />
                                {formData.cost_center_location && (
                                    <Form.Check
                                        type="switch"
                                        id="cc-payroll-default-switch"
                                        label="Payroll default for this location"
                                        checked={formData.is_payroll_default}
                                        onChange={(e) => change('is_payroll_default', e.target.checked)}
                                        disabled={!formData.is_active}
                                        className="mt-2"
                                    />
                                )}
                                <Form.Text className="text-muted">
                                    Only needed where this location has more than one active
                                    cost centre — payroll charges salary to the default.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <UniversalSearchableDropdown
                                    label="Project"
                                    name="cost_center_project"
                                    options={projectOptions}
                                    value={formData.cost_center_project}
                                    onChange={(e) => change('cost_center_project', e.target.value)}
                                    placeholder="Select project"
                                    showIcon={false}
                                    loading={utilsLoading}
                                    disabled={utilsLoading}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <UniversalSearchableDropdown
                                    label="Manager"
                                    name="manager"
                                    options={managerOptions}
                                    value={formData.manager}
                                    onChange={(e) => change('manager', e.target.value)}
                                    placeholder="Select manager"
                                    showIcon={false}
                                    loading={utilsLoading}
                                    disabled={utilsLoading}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
                    <AppButton variant="primary" type="submit" disabled={submitting}>
                        {submitting ? (
                            <><Spinner animation="border" size="sm" className="" />Saving…</>
                        ) : (
                            <><IconifyIcon icon="solar:check-circle-broken" className="" />{mode === 'create' ? 'Create' : 'Update'}</>
                        )}
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default CostCenterModal;
