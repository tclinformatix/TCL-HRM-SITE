'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form, Button, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { subAnchor } from '@/guidance/anchor';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { companyDepartmentApi } from '../utils/companyDepartmentApi';

const DEFAULT_ROW = () => ({
    id: Math.random().toString(36).substr(2, 9),
    name: '',
    department_id_prefix: '0',
    location: '',
    parent_department: '',
    department_type: [],
    description: '',
});

const BulkCreateDepartmentModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    guideId,
}) => {
    const [selectedCompany, setSelectedCompany] = useState('');
    const [lookupLoading, setLookupLoading] = useState(false);
    const [rows, setRows] = useState([DEFAULT_ROW(), DEFAULT_ROW()]);
    const [errors, setErrors] = useState({});

    const [lookups, setLookups] = useState({
        locations: [],
        parentDepartments: [],
        departmentTypes: [],
    });

    const loadCompanyLookups = useCallback(async (companyId) => {
        if (!companyId) {
            setLookups({
                locations: [],
                parentDepartments: [],
                departmentTypes: [],
            });
            return;
        }

        setLookupLoading(true);
        try {
            const res = await companyDepartmentApi.getUtils({
                company_id: companyId,
                location: 'true',
                department: 'true',
                department_type: 'true',
            });

            const locs = (res?.locations?.results || res?.locations || []).map((l) => ({
                value: String(l.id),
                label: l.location_code ? `${l.name} (${l.location_code})` : l.name,
            }));

            const pDepts = (res?.parent_departments?.results || res?.parent_departments || []).map((d) => ({
                value: String(d.id),
                label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
            }));

            const dTypes = (res?.department_types?.results || res?.department_types || []).map((t) => ({
                id: t.id,
                name: t.department_type || t.name,
                description: t.description || '',
            }));

            setLookups({
                locations: locs,
                parentDepartments: pDepts,
                departmentTypes: dTypes,
            });
        } catch (err) {
            console.error('Failed to load department lookups for bulk create:', err);
        } finally {
            setLookupLoading(false);
        }
    }, []);

    useEffect(() => {
        if (show) {
            const initialCompany = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(initialCompany);
            setRows([DEFAULT_ROW(), DEFAULT_ROW()]);
            setErrors({});

            if (initialCompany) {
                loadCompanyLookups(initialCompany);
            }
        }
    }, [show, preselectedCompany, companies, loadCompanyLookups]);

    const handleCompanyChange = (newCompanyId) => {
        setSelectedCompany(newCompanyId);
        loadCompanyLookups(newCompanyId);
    };

    const handleAddRow = () => {
        setRows((prev) => [...prev, DEFAULT_ROW()]);
    };

    const handleRemoveRow = (rowId) => {
        if (rows.length <= 1) return;
        setRows((prev) => prev.filter((r) => r.id !== rowId));
        setErrors((prev) => {
            const next = { ...prev };
            delete next[rowId];
            return next;
        });
    };

    const handleRowChange = (rowId, key, value) => {
        setRows((prev) =>
            prev.map((r) => (r.id === rowId ? { ...r, [key]: value } : r))
        );
        if (errors[rowId]?.[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                if (next[rowId]) {
                    delete next[rowId][key];
                    if (Object.keys(next[rowId]).length === 0) delete next[rowId];
                }
                return next;
            });
        }
    };

    const handleDepartmentTypeToggle = (rowId, typeId) => {
        const idNum = Number(typeId);
        setRows((prev) =>
            prev.map((r) => {
                if (r.id !== rowId) return r;
                const current = Array.isArray(r.department_type) ? r.department_type : [];
                const exists = current.includes(idNum);
                const updated = exists ? current.filter((id) => id !== idNum) : [...current, idNum];
                return { ...r, department_type: updated };
            })
        );
    };

    const validate = () => {
        const newErrors = {};
        let isValid = true;

        if (!selectedCompany) {
            newErrors.company = 'Company is required.';
            isValid = false;
        }

        rows.forEach((r, idx) => {
            const rowErr = {};
            if (!r.name?.trim()) {
                rowErr.name = `Department #${idx + 1}: Name is required.`;
                isValid = false;
            }
            if (r.department_id_prefix === '' || r.department_id_prefix === null || r.department_id_prefix === undefined) {
                rowErr.department_id_prefix = `Department #${idx + 1}: Prefix is required.`;
                isValid = false;
            } else if (!/^\d+$/.test(String(r.department_id_prefix).trim())) {
                rowErr.department_id_prefix = `Department #${idx + 1}: Prefix must be a non-negative integer.`;
                isValid = false;
            }

            if (!Array.isArray(r.department_type) || r.department_type.length === 0) {
                rowErr.department_type = `Department #${idx + 1}: At least one Department Type is required.`;
                isValid = false;
            }

            if (Object.keys(rowErr).length > 0) {
                newErrors[r.id] = rowErr;
            }
        });

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        const departments = rows.map((r) => ({
            company: Number(selectedCompany),
            name: r.name.trim(),
            department_id_prefix: String(r.department_id_prefix).trim(),
            location: r.location ? Number(r.location) : null,
            parent_department: r.parent_department ? Number(r.parent_department) : null,
            department_type: Array.isArray(r.department_type) ? r.department_type : [],
            description: r.description?.trim() || '',
        }));

        onSubmit({ departments });
    };

    const hasAnyInvalidRow = rows.some((r) => !r.name?.trim() || !r.department_type?.length);

    return (
        <AppModal
            guideId={guideId}
            show={show}
            onHide={onHide}
            title="Bulk Create Departments"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={`Create ${rows.length} Department${rows.length > 1 ? 's' : ''}`}
            submitting={submitting || lookupLoading}
            submitDisabled={hasAnyInvalidRow || !selectedCompany}
        >
            <div className="d-flex flex-column gap-3">
                {/* Header Controls */}
                <Row className="align-items-center g-2 bg-body-tertiary p-2 rounded border">
                    <Col md={5} {...subAnchor(guideId, 'field.company')}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            label="Target Company"
                            required={true}
                            disabled={submitting}
                        />
                        {errors.company && (
                            <small className="text-danger d-block mt-1">{errors.company}</small>
                        )}
                    </Col>
                    <Col md={7} className="d-flex justify-content-end align-items-center gap-2 pt-3">
                        <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={handleAddRow}
                            disabled={submitting || lookupLoading}
                            className="d-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                            Add Another Row
                        </Button>
                        <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => setRows([DEFAULT_ROW(), DEFAULT_ROW()])}
                            disabled={submitting || lookupLoading}
                            className="d-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:restart-broken" className="fs-16" />
                            Reset Rows
                        </Button>
                    </Col>
                </Row>

                {/* Rows Form List */}
                <div className="d-flex flex-column gap-3" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                    {rows.map((row, index) => {
                        const rowErr = errors[row.id] || {};
                        return (
                            <Card key={row.id} className="border shadow-none mb-0">
                                <Card.Header className="bg-body-tertiary py-2 px-3 d-flex justify-content-between align-items-center">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge bg-primary fs-11">#{index + 1}</span>
                                        <span className="fw-semibold fs-13 text-body-emphasis">
                                            {row.name || 'New Department'}
                                        </span>
                                    </div>
                                    {rows.length > 1 && (
                                        <Button
                                            variant="soft-danger"
                                            size="sm"
                                            onClick={() => handleRemoveRow(row.id)}
                                            disabled={submitting}
                                            className="p-1 line-height-1"
                                            title="Remove Row"
                                        >
                                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-16 text-danger" />
                                        </Button>
                                    )}
                                </Card.Header>
                                <Card.Body className="p-3">
                                    <Row className="g-3 align-items-start">
                                        {/* Name */}
                                        <Col md={4}>
                                            <Form.Group className="d-flex flex-column">
                                                <Form.Label className="fw-semibold fs-13 mb-1">
                                                    Department Name <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="e.g. Frontend Engineering"
                                                    value={row.name}
                                                    onChange={(e) => handleRowChange(row.id, 'name', e.target.value)}
                                                    isInvalid={!!rowErr.name}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>

                                        {/* Prefix */}
                                        <Col md={2}>
                                            <Form.Group className="d-flex flex-column">
                                                <Form.Label className="fw-semibold fs-13 mb-1">
                                                    ID Prefix <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="e.g. 101"
                                                    value={row.department_id_prefix}
                                                    onChange={(e) => handleRowChange(row.id, 'department_id_prefix', e.target.value)}
                                                    isInvalid={!!rowErr.department_id_prefix}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>

                                        {/* Location */}
                                        <Col md={3}>
                                            <UniversalSearchableDropdown
                                                label="Location"
                                                options={lookups.locations}
                                                value={row.location || ''}
                                                onChange={(e) => handleRowChange(row.id, 'location', e.target.value)}
                                                placeholder="Select Location (Optional)"
                                                showIcon={false}
                                                disabled={submitting || lookupLoading}
                                            />
                                        </Col>

                                        {/* Parent Department */}
                                        <Col md={3}>
                                            <UniversalSearchableDropdown
                                                label="Parent Department"
                                                options={lookups.parentDepartments}
                                                value={row.parent_department || ''}
                                                onChange={(e) => handleRowChange(row.id, 'parent_department', e.target.value)}
                                                placeholder="Select Parent (Optional)"
                                                showIcon={false}
                                                disabled={submitting || lookupLoading}
                                            />
                                        </Col>

                                        {/* Department Types */}
                                        <Col md={6}>
                                            <SearchableCheckboxList
                                                label="Department Types"
                                                required={true}
                                                items={lookups.departmentTypes}
                                                selectedIds={row.department_type.map(String)}
                                                onToggle={(typeId) => handleDepartmentTypeToggle(row.id, typeId)}
                                                onSelectAll={(ids, select) => {
                                                    const idsNum = ids.map(Number);
                                                    setRows((prev) =>
                                                        prev.map((r) => {
                                                            if (r.id !== row.id) return r;
                                                            const current = Array.isArray(r.department_type) ? r.department_type : [];
                                                            if (select) {
                                                                const combined = Array.from(new Set([...current, ...idsNum]));
                                                                return { ...r, department_type: combined };
                                                            } else {
                                                                return { ...r, department_type: current.filter((id) => !idsNum.includes(id)) };
                                                            }
                                                        })
                                                    );
                                                }}
                                                placeholder="Search types..."
                                                emptyText="No types available."
                                                showIdBadge={false}
                                                dropdown={true}
                                                disabled={submitting || lookupLoading}
                                            />
                                            {errors[row.id]?.department_type && (
                                                <small className="text-danger d-block mt-1">{errors[row.id].department_type}</small>
                                            )}
                                        </Col>

                                        {/* Description */}
                                        <Col md={6}>
                                            <Form.Group className="d-flex flex-column">
                                                <Form.Label className="fw-semibold fs-13 mb-1">Description / Notes</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Brief purpose notes..."
                                                    value={row.description}
                                                    onChange={(e) => handleRowChange(row.id, 'description', e.target.value)}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        );
                    })}
                </div>
            </div>
        </AppModal>
    );
};

export default BulkCreateDepartmentModal;
