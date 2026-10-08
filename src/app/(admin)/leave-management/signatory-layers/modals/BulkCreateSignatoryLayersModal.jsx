'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col, Form, Card, CardBody, Badge, Button, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import { guideAnchor } from '@/guidance/anchor';

const extractList = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.results && Array.isArray(data.results)) return data.results;
    if (data.data && Array.isArray(data.data)) return data.data;
    if (typeof data === 'object') {
        return Object.entries(data).map(([k, v]) => ({
            id: k,
            name: typeof v === 'string' ? v : v?.name || v?.leave_type || k,
        }));
    }
    return [];
};

/**
 * BulkCreateSignatoryLayersModal
 * Implements bulk creation of signatory layers:
 * POST /api/service_leave_management/leave-signatory-layers/bulk-create/
 *
 * Payload:
 * {
 *   "leave_policies": [1, 2, 3],
 *   "signatory_location": 10,
 *   "signatory_department": 4, // optional
 *   "layers": [
 *     { "signatories": [11, 12] }, // layer 1
 *     { "signatories": [13] }      // layer 2
 *   ]
 * }
 */
const BulkCreateSignatoryLayersModal = ({
    show,
    onHide,
    onSubmit,
    preselectedCompany = '',
    preselectedLocation = '',
    preselectedDepartment = '',
    submitting = false,
}) => {
    // 1. Form context states
    const [selectedCompany, setSelectedCompany] = useState(
        preselectedCompany ? String(preselectedCompany) : ''
    );
    const [selectedLocation, setSelectedLocation] = useState(
        preselectedLocation ? String(preselectedLocation) : ''
    );
    const [selectedDepartment, setSelectedDepartment] = useState(
        preselectedDepartment ? String(preselectedDepartment) : ''
    );

    // Multi-selected leave policies
    const [selectedPolicies, setSelectedPolicies] = useState([]);

    // Dynamic layers array: [{ signatories: [] }, ...]
    const [layers, setLayers] = useState([{ signatories: [] }]);

    // Errors map
    const [errors, setErrors] = useState({});

    // 2. Dropdown options
    const [companyOptions, setCompanyOptions] = useState([]);
    const [companiesLoading, setCompaniesLoading] = useState(false);

    const [locationOptions, setLocationOptions] = useState([]);
    const [locationsLoading, setLocationsLoading] = useState(false);

    const [departmentOptions, setDepartmentOptions] = useState([]);
    const [departmentsLoading, setDepartmentsLoading] = useState(false);

    const [policyOptions, setPolicyOptions] = useState([]);
    const [policiesLoading, setPoliciesLoading] = useState(false);

    // 3. Employee list for signatories
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
    const [employeeNextUrl, setEmployeeNextUrl] = useState(null);
    const cachedEmployeesRef = useRef(new Map());

    // Load Companies on mount
    useEffect(() => {
        const fetchCompanies = async () => {
            setCompaniesLoading(true);
            try {
                const res = await signatoryLayerApi.getUtils({ static: 'true' });
                const raw = res?.companies || res?.company || [];
                const list = extractList(raw);
                setCompanyOptions(
                    list.map((c) => ({
                        id: String(c.id),
                        name: c.name || c.company_name || `Company #${c.id}`,
                    }))
                );
            } catch (err) {
                console.error('Failed to load companies:', err);
            } finally {
                setCompaniesLoading(false);
            }
        };
        fetchCompanies();
    }, []);

    // Load Locations when company changes
    useEffect(() => {
        if (!selectedCompany) {
            setLocationOptions([]);
            setSelectedLocation('');
            return;
        }
        const fetchLocations = async () => {
            setLocationsLoading(true);
            try {
                const res = await signatoryLayerApi.fetchLocations({ company_id: selectedCompany });
                const list = extractList(res);
                setLocationOptions(
                    list.map((loc) => ({
                        value: String(loc.id),
                        label: loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name,
                    }))
                );
            } catch (err) {
                console.error('Failed to load locations:', err);
            } finally {
                setLocationsLoading(false);
            }
        };
        fetchLocations();
    }, [selectedCompany]);

    // Load Departments when company or location changes
    useEffect(() => {
        if (!selectedCompany) {
            setDepartmentOptions([]);
            setSelectedDepartment('');
            return;
        }
        const fetchDepartments = async () => {
            setDepartmentsLoading(true);
            try {
                const params = { company_id: selectedCompany, department: 'true' };
                if (selectedLocation) params.location_id = selectedLocation;
                const res = await signatoryLayerApi.getUtils(params);
                const list = extractList(res?.departments || res?.department);
                setDepartmentOptions(
                    list.map((d) => ({
                        value: String(d.id),
                        label: d.name,
                    }))
                );
            } catch (err) {
                console.error('Failed to load departments:', err);
            } finally {
                setDepartmentsLoading(false);
            }
        };
        fetchDepartments();
    }, [selectedCompany, selectedLocation]);

    // Load Leave Policies when company or location changes
    useEffect(() => {
        if (!selectedCompany) {
            setPolicyOptions([]);
            setSelectedPolicies([]);
            return;
        }
        const fetchPolicies = async () => {
            setPoliciesLoading(true);
            try {
                let list = [];
                if (selectedLocation) {
                    const res = await signatoryLayerApi.fetchLeaveTypes({
                        company_id: selectedCompany,
                        location_id: selectedLocation,
                    });
                    list = extractList(res);
                } else {
                    const res = await signatoryLayerApi.getUtils({
                        company_id: selectedCompany,
                        leave: 'true',
                    });
                    list = extractList(res?.leave || res?.leaves || res?.leave_policies);
                }

                setPolicyOptions(
                    list.map((p) => ({
                        id: String(p.id),
                        name: p.leave_type || p.name || `Policy #${p.id}`,
                    }))
                );
            } catch (err) {
                console.error('Failed to load leave policies:', err);
            } finally {
                setPoliciesLoading(false);
            }
        };
        fetchPolicies();
    }, [selectedCompany, selectedLocation]);

    // Load Employees for signatories
    const loadEmployees = useCallback(async (companyId, search = '') => {
        if (!companyId) {
            setEmployeesList([]);
            return;
        }
        setLoadingEmployees(true);
        try {
            const params = {
                company_id: companyId,
                employee: 'true',
            };
            if (search) {
                params.employee_search = search;
            }
            const empRes = await signatoryLayerApi.getUtils(params);
            const rawResults =
                empRes?.employees?.results ||
                (Array.isArray(empRes?.employees) ? empRes?.employees : null) ||
                (Array.isArray(empRes?.employee) ? empRes?.employee : null) ||
                empRes?.results ||
                (Array.isArray(empRes) ? empRes : []);

            const formatted = rawResults.map((item) => {
                const empId = String(item.id || item.employee_id || item.pk);
                const officialCode = item.employee_id || item.employee_code || item.code || empId;

                let fullName = '';
                if (item.name) {
                    fullName = item.name;
                } else {
                    fullName = [
                        item.employee_first_name,
                        item.employee_middle_name,
                        item.employee_last_name,
                    ]
                        .filter(Boolean)
                        .join(' ');
                }
                if (!fullName) fullName = `Employee ${officialCode}`;

                const designation =
                    item.employee_designation__title ||
                    (typeof item.designation === 'object'
                        ? item.designation?.name || item.designation?.title
                        : item.designation) ||
                    (typeof item.employee_designation === 'object'
                        ? item.employee_designation?.title || item.employee_designation?.name
                        : item.employee_designation) ||
                    '';

                const department =
                    item.employee_department__name ||
                    (typeof item.department === 'object'
                        ? item.department?.name
                        : item.department) ||
                    (typeof item.employee_department === 'object'
                        ? item.employee_department?.name
                        : item.employee_department) ||
                    '';

                const subtitle = [designation, department].filter(Boolean).join(' • ');

                const empObj = {
                    id: empId,
                    name: `${fullName} (${officialCode})`,
                    subtitle: subtitle || 'Employee',
                };
                cachedEmployeesRef.current.set(empObj.id, empObj);
                return empObj;
            });

            setEmployeesList(formatted);
            setEmployeeNextUrl(empRes?.employees?.next || empRes?.next || null);
        } catch (err) {
            console.error('Failed to load employees:', err);
        } finally {
            setLoadingEmployees(false);
        }
    }, []);

    useEffect(() => {
        if (selectedCompany) {
            loadEmployees(selectedCompany, '');
        }
    }, [selectedCompany, loadEmployees]);

    // Load more employees pagination
    const handleLoadMoreEmployees = async () => {
        if (!employeeNextUrl || loadingMoreEmployees) return;
        setLoadingMoreEmployees(true);
        try {
            const urlObj = new URL(
                employeeNextUrl,
                typeof window !== 'undefined' ? window.location.origin : undefined
            );
            const params = {};
            urlObj.searchParams.forEach((v, k) => {
                params[k] = v;
            });
            if (selectedCompany && !params.company_id) {
                params.company_id = selectedCompany;
            }
            if (!params.employee) {
                params.employee = 'true';
            }

            const empRes = await signatoryLayerApi.getUtils(params);
            const rawResults =
                empRes?.employees?.results ||
                (Array.isArray(empRes?.employees) ? empRes?.employees : null) ||
                (Array.isArray(empRes?.employee) ? empRes?.employee : null) ||
                empRes?.results ||
                [];

            const newItems = rawResults.map((item) => {
                const empId = String(item.id || item.employee_id || item.pk);
                const officialCode = item.employee_id || item.employee_code || item.code || empId;

                let fullName = '';
                if (item.name) {
                    fullName = item.name;
                } else {
                    fullName = [
                        item.employee_first_name,
                        item.employee_middle_name,
                        item.employee_last_name,
                    ]
                        .filter(Boolean)
                        .join(' ');
                }
                if (!fullName) fullName = `Employee ${officialCode}`;

                const designation =
                    item.employee_designation__title ||
                    (typeof item.designation === 'object'
                        ? item.designation?.name || item.designation?.title
                        : item.designation) ||
                    (typeof item.employee_designation === 'object'
                        ? item.employee_designation?.title || item.employee_designation?.name
                        : item.employee_designation) ||
                    '';

                const department =
                    item.employee_department__name ||
                    (typeof item.department === 'object'
                        ? item.department?.name
                        : item.department) ||
                    (typeof item.employee_department === 'object'
                        ? item.employee_department?.name
                        : item.employee_department) ||
                    '';

                const subtitle = [designation, department].filter(Boolean).join(' • ');

                const empObj = {
                    id: empId,
                    name: `${fullName} (${officialCode})`,
                    subtitle: subtitle || 'Employee',
                };
                cachedEmployeesRef.current.set(empObj.id, empObj);
                return empObj;
            });

            setEmployeesList((prev) => {
                const existingIds = new Set(prev.map((e) => e.id));
                const uniqueNew = newItems.filter((e) => !existingIds.has(e.id));
                return [...prev, ...uniqueNew];
            });
            setEmployeeNextUrl(empRes?.employees?.next || empRes?.next || null);
        } catch (err) {
            console.error('Failed to load more employees:', err);
        } finally {
            setLoadingMoreEmployees(false);
        }
    };

    // 4. Policy Multi-Select Handlers
    const handleTogglePolicy = (id) => {
        setSelectedPolicies((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
        if (errors.leave_policies) {
            setErrors((prev) => ({ ...prev, leave_policies: null }));
        }
    };

    const handleSelectAllPolicies = (ids, select) => {
        const strIds = ids.map(String);
        if (select) {
            setSelectedPolicies((prev) => Array.from(new Set([...prev, ...strIds])));
        } else {
            setSelectedPolicies((prev) => prev.filter((id) => !strIds.includes(id)));
        }
        if (errors.leave_policies) {
            setErrors((prev) => ({ ...prev, leave_policies: null }));
        }
    };

    // 5. Dynamic Layer Handlers
    const handleAddLayer = () => {
        setLayers((prev) => [...prev, { signatories: [] }]);
    };

    const handleRemoveLayer = (indexToRemove) => {
        if (layers.length <= 1) return;
        setLayers((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    };

    const handleToggleLayerSignatory = (layerIndex, empId) => {
        setLayers((prev) => {
            const next = [...prev];
            const currentLayer = next[layerIndex];
            const currentSignatories = currentLayer.signatories || [];
            const strId = String(empId);

            const updatedSignatories = currentSignatories.includes(strId)
                ? currentSignatories.filter((id) => id !== strId)
                : [...currentSignatories, strId];

            next[layerIndex] = {
                ...currentLayer,
                signatories: updatedSignatories,
            };
            return next;
        });

        if (errors[`layer_${layerIndex}`]) {
            setErrors((prev) => ({ ...prev, [`layer_${layerIndex}`]: null }));
        }
    };

    const handleSelectAllLayerSignatories = (layerIndex, ids, select) => {
        const strIds = ids.map(String);
        setLayers((prev) => {
            const next = [...prev];
            const currentLayer = next[layerIndex];
            const currentSignatories = currentLayer.signatories || [];

            let updatedSignatories;
            if (select) {
                updatedSignatories = Array.from(new Set([...currentSignatories, ...strIds]));
            } else {
                updatedSignatories = currentSignatories.filter((id) => !strIds.includes(id));
            }

            next[layerIndex] = {
                ...currentLayer,
                signatories: updatedSignatories,
            };
            return next;
        });

        if (errors[`layer_${layerIndex}`]) {
            setErrors((prev) => ({ ...prev, [`layer_${layerIndex}`]: null }));
        }
    };

    // 6. Submit Payload
    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        const newErrors = {};
        if (!selectedCompany) newErrors.company = 'Company is required';
        if (!selectedLocation) newErrors.signatory_location = 'Location is required';
        if (!selectedPolicies || selectedPolicies.length === 0) {
            newErrors.leave_policies = 'At least one leave policy must be selected';
        }

        layers.forEach((layer, idx) => {
            if (!layer.signatories || layer.signatories.length === 0) {
                newErrors[`layer_${idx}`] = `Layer ${idx + 1} must have at least one signatory assigned`;
            }
        });

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            leave_policies: selectedPolicies.map((id) => parseInt(id, 10)),
            signatory_location: parseInt(selectedLocation, 10),
            layers: layers.map((layer) => ({
                signatories: layer.signatories
                    .map((id) => {
                        const str = String(id).trim();
                        return /^\d+$/.test(str) ? parseInt(str, 10) : str;
                    })
                    .filter(Boolean),
            })),
        };

        if (selectedDepartment) {
            payload.signatory_department = parseInt(selectedDepartment, 10);
        }

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-20 text-primary" />
                    <span>Bulk Create Signatory Layers</span>
                </div>
            }
            size="xl"
            guideId="leave-signatory-layers.bulk"
            submitLabel="Create All Layers"
            onSubmit={handleSubmit}
            isSubmitting={submitting}
        >
            <Form onSubmit={handleSubmit} noValidate>
                {/* 1. Hierarchy Configuration Card */}
                <Card className="border shadow-none mb-3 bg-light-subtle">
                    <CardBody className="p-3">
                        <Row className="g-3">
                            {/* Company */}
                            <Col {...guideAnchor('leave-signatory-layers.bulk.field.company')} xs={12} md={4}>
                                <CompanyFilter
                                    options={companyOptions}
                                    value={selectedCompany}
                                    onChange={(e) => {
                                        setSelectedCompany(e.target.value);
                                        setSelectedLocation('');
                                        setSelectedDepartment('');
                                        setSelectedPolicies([]);
                                    }}
                                    required
                                    disabled={submitting || Boolean(preselectedCompany) || companiesLoading}
                                />
                                {errors.company && (
                                    <div className="text-danger fs-12 mt-1">{errors.company}</div>
                                )}
                            </Col>

                            {/* Location */}
                            <Col {...guideAnchor('leave-signatory-layers.bulk.field.signatory_location')} xs={12} md={4}>
                                <UniversalSearchableDropdown
                                    label="Signatory Location"
                                    options={locationOptions}
                                    value={selectedLocation}
                                    onChange={(e) => setSelectedLocation(e.target.value)}
                                    placeholder={
                                        !selectedCompany
                                            ? 'Select company first...'
                                            : locationsLoading
                                            ? 'Loading locations...'
                                            : 'Select location...'
                                    }
                                    disabled={Boolean(preselectedLocation) || !selectedCompany || locationsLoading || submitting}
                                    required
                                    clearable={!preselectedLocation}
                                    error={errors.signatory_location}
                                />
                            </Col>

                            {/* Department (Optional) */}
                            <Col {...guideAnchor('leave-signatory-layers.bulk.field.signatory_department')} xs={12} md={4}>
                                <UniversalSearchableDropdown
                                    label="Signatory Department (Optional)"
                                    options={departmentOptions}
                                    value={selectedDepartment}
                                    onChange={(e) => setSelectedDepartment(e.target.value)}
                                    placeholder={
                                        !selectedCompany
                                            ? 'Select company first...'
                                            : departmentsLoading
                                            ? 'Loading departments...'
                                            : 'No department (Applied to all layers)'
                                    }
                                    disabled={!selectedCompany || departmentsLoading || submitting}
                                    clearable={true}
                                />
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* 2. Leave Policies Multi-Select using SearchableCheckboxList */}
                <Card {...guideAnchor('leave-signatory-layers.bulk.field.leave_policies')} className="border shadow-none mb-3">
                    <CardBody className="p-3">
                        <div className="d-flex flex-wrap align-items-center justify-content-between mb-2">
                            <Form.Label className="fw-semibold text-dark fs-13 mb-0">
                                Select Leave Policies <span className="text-danger">*</span>
                            </Form.Label>
                            <Badge bg="primary" className="bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1 fs-12">
                                {selectedPolicies.length} of {policyOptions.length} Selected
                            </Badge>
                        </div>

                        {policiesLoading ? (
                            <div className="text-center py-3 border rounded bg-light">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <span className="ms-2 fs-13 text-muted">Loading leave policies...</span>
                            </div>
                        ) : policyOptions.length === 0 ? (
                            <div className="text-center py-3 border rounded text-muted fs-13 bg-light">
                                {!selectedCompany
                                    ? 'Select a company first to load leave policies.'
                                    : 'No leave policies found for the selected company/location.'}
                            </div>
                        ) : (
                            <SearchableCheckboxList
                                items={policyOptions}
                                selectedIds={selectedPolicies}
                                onToggle={handleTogglePolicy}
                                onSelectAll={handleSelectAllPolicies}
                                placeholder="Search leave policies..."
                                showSelectAll={true}
                                dropdown={true}
                                disabled={submitting}
                                maxHeight="240px"
                            />
                        )}
                        {errors.leave_policies && (
                            <div className="text-danger fs-12 mt-1">{errors.leave_policies}</div>
                        )}
                    </CardBody>
                </Card>

                {/* 3. Dynamic Sequential Layers Section */}
                <Card className="border shadow-none mb-2">
                    <CardBody className="p-3">
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <div>
                                <h6 className="fw-bold text-dark mb-0 fs-14">
                                    Signatory Approval Layers Configuration
                                </h6>
                                <p className="text-muted fs-12 mb-0">
                                    Configure each sequential layer and assign eligible signatories.
                                </p>
                            </div>

                            <Button
                                {...guideAnchor('leave-signatory-layers.bulk.field.add_layer')}
                                variant="outline-primary"
                                size="sm"
                                onClick={handleAddLayer}
                                className="d-inline-flex align-items-center gap-1.5 fw-medium rounded-pill py-1 px-3 fs-12"
                                disabled={submitting}
                            >
                                <IconifyIcon icon="solar:add-circle-broken" className="fs-15" />
                                <span>Add Another Layer</span>
                            </Button>
                        </div>

                        <div className="d-flex flex-column gap-3" {...guideAnchor('leave-signatory-layers.bulk.field.layers')}>
                            {[...layers]
                                .map((layer, idx) => ({ layer, idx }))
                                .reverse()
                                .map(({ layer, idx }) => {
                                    const layerNum = idx + 1;
                                    const isRemovable = layers.length > 1;
                                    const layerError = errors[`layer_${idx}`];

                                return (
                                    <div
                                        key={idx}
                                        className="p-3 border rounded-3 bg-card position-relative"
                                        style={{ borderLeft: '4px solid var(--bs-primary)' }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <div className="d-flex align-items-center gap-2">
                                                <Badge
                                                    bg="primary"
                                                    className="bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1.5 fw-bold fs-12"
                                                >
                                                    Layer {layerNum}
                                                </Badge>
                                                <span className="fs-12 text-muted">
                                                    ({layer.signatories.length} Signatories Assigned)
                                                </span>
                                            </div>

                                            {isRemovable && (
                                                <Button
                                                    variant="link"
                                                    className="text-danger p-0 d-inline-flex align-items-center gap-1 fs-12 text-decoration-none"
                                                    onClick={() => handleRemoveLayer(idx)}
                                                    disabled={submitting}
                                                    title={`Remove Layer ${layerNum}`}
                                                >
                                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-14" />
                                                    <span>Remove</span>
                                                </Button>
                                            )}
                                        </div>

                                        {/* Multi-Select Signatories for this Layer */}
                                        <div>
                                            <SearchableCheckboxList
                                                items={employeesList}
                                                selectedIds={layer.signatories}
                                                onToggle={(empId) => handleToggleLayerSignatory(idx, empId)}
                                                onSelectAll={(ids, select) =>
                                                    handleSelectAllLayerSignatories(idx, ids, select)
                                                }
                                                placeholder={`Search and select signatories for Layer ${layerNum}...`}
                                                showSelectAll={true}
                                                dropdown={true}
                                                label={`Signatories for Layer ${layerNum}`}
                                                disabled={submitting || !selectedCompany}
                                                hasMore={Boolean(employeeNextUrl)}
                                                onLoadMore={handleLoadMoreEmployees}
                                                loadMoreLoading={loadingMoreEmployees}
                                                onSearchChange={(query) => {
                                                    if (selectedCompany) {
                                                        loadEmployees(selectedCompany, query);
                                                    }
                                                }}
                                                maxHeight="260px"
                                            />
                                            {layerError && (
                                                <div className="text-danger fs-12 mt-1">{layerError}</div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardBody>
                </Card>
            </Form>
        </AppModal>
    );
};

export default BulkCreateSignatoryLayersModal;
