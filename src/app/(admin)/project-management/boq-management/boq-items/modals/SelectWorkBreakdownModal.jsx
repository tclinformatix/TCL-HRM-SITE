'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Spinner, Card, Button, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { boqLineItemApi } from '../utils/boqItemApi';
import { workBreakdownApi } from '@/app/(admin)/project-management/work-breakdown/utils/workBreakdownApi';
import { showToast } from '@/utils/toast';

const SelectWorkBreakdownModal = ({
    show,
    onHide,
    onSelect,
    companyId = '',
    preselectedProjectCode = '',
    preselectedWorkTypeId = '',
}) => {
    const [projectCode, setProjectCode] = useState('');
    const [workTypeId, setWorkTypeId] = useState('');

    const [items, setItems] = useState([]);
    const [expandedIds, setExpandedIds] = useState(new Set());
    const [loadingIds, setLoadingIds] = useState(new Set());
    const [treeLoading, setTreeLoading] = useState(false);

    // New inline creation states
    const [newName, setNewName] = useState('');
    const [creatingRoot, setCreatingRoot] = useState(false);
    const [creatingChildOfId, setCreatingChildOfId] = useState(null);
    const [isCreating, setIsCreating] = useState(false);

    // Reset fields on show
    useEffect(() => {
        if (show) {
            setProjectCode(preselectedProjectCode || '');
            setWorkTypeId(preselectedWorkTypeId || '');
            setItems([]);
            setExpandedIds(new Set());
            setLoadingIds(new Set());
            setNewName('');
            setCreatingRoot(false);
            setCreatingChildOfId(null);
            setIsCreating(false);
        }
    }, [show, preselectedProjectCode, preselectedWorkTypeId]);

    const handleCreateSave = async (parentId = null) => {
        if (!newName.trim() || !projectCode || !workTypeId) return;
        setIsCreating(true);
        try {
            const created = await workBreakdownApi.create({
                company: companyId,
                project: projectCode,
                work_type: Number(workTypeId),
                parent: parentId,
                name: newName.trim(),
            });
            showToast('Work Breakdown created successfully.', 'success');
            const node = created?.data ?? created;
            onSelect(node);
        } catch (err) {
            showToast(err.message || 'Failed to create Work Breakdown.', 'danger');
        } finally {
            setIsCreating(false);
            setCreatingRoot(false);
            setCreatingChildOfId(null);
            setNewName('');
        }
    };

    // Cascading dropdown config
    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project_code',
            responseKey: 'projects',
            valueKey: 'project_code',
            labelKey: (p) => (p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || ''),
            label: 'Project',
        },
        work_type: {
            dependsOn: 'project',
            apiKey: 'work_type',
            queryParamKey: 'work_type_id',
            responseKey: 'work_type',
            valueKey: 'id',
            labelKey: 'work_type',
            label: 'Work Type',
        },
    }), []);

    const { fields } = useDependencyDropdowns(
        boqLineItemApi.getUtils,
        {
            company: { value: companyId, queryParamKey: 'company_id' },
            project: { ...dropdownFields.project, value: projectCode },
            work_type: { ...dropdownFields.work_type, value: workTypeId },
        },
        {
            autoFetch: show,
            syncToUrl: false,
        }
    );

    const projectField = fields.find(f => f.queryParamKey === 'project_code');
    const workTypeField = fields.find(f => f.queryParamKey === 'work_type_id');

    const handleProjectChange = (code) => {
        setProjectCode(code);
        setWorkTypeId('');
        setItems([]);
    };

    const handleWorkTypeChange = (wtId) => {
        setWorkTypeId(wtId);
        setItems([]);
    };

    // Load root work breakdowns
    const loadRootBreakdowns = useCallback(async () => {
        if (!projectCode) return;
        setTreeLoading(true);
        try {
            const res = await boqLineItemApi.getUtils({
                companyId,
                projectCode,
                work_type_id: workTypeId || undefined,
                work_breakdown_hierarchy: true,
            });
            const roots = res?.work_breakdown || [];
            setItems(roots.map(item => ({ ...item, level: 0 })));
            setExpandedIds(new Set());
            setLoadingIds(new Set());
        } catch (err) {
            showToast('Failed to load root work breakdowns.', 'danger');
        } finally {
            setTreeLoading(false);
        }
    }, [companyId, projectCode, workTypeId]);

    // Reload root tree when project or work type changes
    useEffect(() => {
        if (show && projectCode) {
            loadRootBreakdowns();
        }
    }, [show, projectCode, workTypeId, loadRootBreakdowns]);

    const expandNode = async (id, level) => {
        setLoadingIds((prev) => {
            const next = new Set(prev);
            next.add(id);
            return next;
        });
        try {
            const res = await boqLineItemApi.getUtils({
                companyId,
                projectCode,
                parent_id: id,
                work_breakdown_hierarchy: true,
            });
            const children = res?.work_breakdown || [];
            const mappedChildren = children.map((c) => ({ ...c, level: level + 1 }));

            setItems((prev) => {
                const idx = prev.findIndex((item) => item.id === id);
                if (idx === -1) return prev;
                const updated = [...prev];
                updated.splice(idx + 1, 0, ...mappedChildren);
                return updated;
            });

            setExpandedIds((prev) => {
                const next = new Set(prev);
                next.add(id);
                return next;
            });
        } catch (err) {
            showToast('Failed to load children.', 'danger');
        } finally {
            setLoadingIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }
    };

    const collapseNode = (id, level) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
        });

        setItems((prev) => {
            const idx = prev.findIndex((item) => item.id === id);
            if (idx === -1) return prev;

            const updated = [];
            for (let i = 0; i <= idx; i++) {
                updated.push(prev[i]);
            }
            for (let i = idx + 1; i < prev.length; i++) {
                if (prev[i].level <= level) {
                    updated.push(prev[i]);
                }
            }
            return updated;
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Select Work Breakdown"
            size="lg"
            showFooter={false}
        >
            <Row className="g-3 mb-4">
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label={projectField?.label || 'Project'}
                        required
                        options={projectField?.options || []}
                        fetchOptions={projectField?.fetchOptions}
                        value={projectCode}
                        onChange={(e) => handleProjectChange(e.target.value)}
                        placeholder="Select Project"
                        showIcon={false}
                        disabled={!!preselectedProjectCode || projectField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={projectField?.hasMore}
                        nextUrl={projectField?.nextUrl}
                    />
                </Col>

                <Col md={6}>
                    <UniversalSearchableDropdown
                        label={workTypeField?.label || 'Work Type'}
                        required
                        options={workTypeField?.options || []}
                        fetchOptions={workTypeField?.fetchOptions}
                        value={workTypeId}
                        onChange={(e) => handleWorkTypeChange(e.target.value)}
                        placeholder="Select Work Type"
                        showIcon={false}
                        disabled={!!preselectedWorkTypeId || !projectCode || workTypeField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={workTypeField?.hasMore}
                        nextUrl={workTypeField?.nextUrl}
                    />
                </Col>
            </Row>

            <Card className="border shadow-sm">
                <Card.Header className="py-2 bg-transparent border-bottom d-flex align-items-center justify-content-between">
                    <span className="fw-semibold text-dark fs-13">Work Breakdown Tree Explorer</span>
                    {projectCode && workTypeId && (
                        <Button
                            variant="primary"
                            size="sm"
                            className="py-1 px-3 fs-12 fw-semibold rounded-pill"
                            onClick={() => {
                                setCreatingRoot(true);
                                setCreatingChildOfId(null);
                                setNewName('');
                            }}
                            disabled={creatingRoot || isCreating}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                            Create Root
                        </Button>
                    )}
                </Card.Header>
                <Card.Body className="p-0" style={{ minHeight: '300px', maxHeight: '450px', overflowY: 'auto' }}>
                    {!projectCode ? (
                        <div className="text-center py-5 text-muted fs-13">
                            <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                            <h5>No Project Selected</h5>
                            <p>Select a project to explore and select a work breakdown.</p>
                        </div>
                    ) : treeLoading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" role="status" className="text-primary">
                                <span className="visually-hidden">Loading...</span>
                            </Spinner>
                            <p className="mt-2 text-muted">Loading hierarchy tree...</p>
                        </div>
                    ) : (items.length > 0 || creatingRoot) ? (
                        <div className="table-responsive">
                            <table className="table align-middle text-nowrap table-hover mb-0">
                                <tbody>
                                    {/* Inline Root creation row */}
                                    {creatingRoot && (
                                        <tr>
                                            <td style={{ paddingLeft: '12px', paddingTop: '8px', paddingBottom: '8px' }}>
                                                <div className="d-flex align-items-center gap-2">
                                                    <IconifyIcon icon="solar:folder-bold-duotone" className="text-warning fs-18" />
                                                    <Form.Control
                                                        size="sm"
                                                        autoFocus
                                                        placeholder="Root breakdown name..."
                                                        value={newName}
                                                        onChange={(e) => setNewName(e.target.value)}
                                                        disabled={isCreating}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' && newName.trim()) {
                                                                handleCreateSave(null);
                                                            } else if (e.key === 'Escape') {
                                                                setCreatingRoot(false);
                                                                setNewName('');
                                                            }
                                                        }}
                                                    />
                                                    <Button variant="primary" size="sm" onClick={() => handleCreateSave(null)} disabled={isCreating || !newName.trim()}>
                                                        {isCreating ? 'Saving...' : 'Save'}
                                                    </Button>
                                                    <Button variant="secondary" size="sm" onClick={() => { setCreatingRoot(false); setNewName(''); }} disabled={isCreating}>
                                                        Cancel
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    )}

                                    {items.map((row) => {
                                        const hasChildren = !!row.has_children;
                                        const isExpanded = expandedIds.has(row.id);
                                        const isLoading = loadingIds.has(row.id);
                                        const level = row.level || 0;
                                        const indent = level * 24;

                                        return (
                                            <React.Fragment key={row.id}>
                                                <tr className="account-tree-row">
                                                    <td
                                                        style={{
                                                            paddingLeft: `${indent + 12}px`,
                                                            paddingTop: '12px',
                                                            paddingBottom: '12px',
                                                        }}
                                                    >
                                                        <div className="d-flex align-items-center justify-content-between">
                                                            <div className="d-flex align-items-center">
                                                                {hasChildren ? (
                                                                    <Button
                                                                        variant="link"
                                                                        size="sm"
                                                                        className="p-0 me-2 text-decoration-none d-inline-flex align-items-center justify-content-center"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            if (isExpanded) {
                                                                                collapseNode(row.id, level);
                                                                            } else {
                                                                                expandNode(row.id, level);
                                                                            }
                                                                        }}
                                                                        style={{ width: '20px', border: 'none', background: 'transparent' }}
                                                                        disabled={isLoading}
                                                                    >
                                                                        <IconifyIcon
                                                                            icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                                                            className="text-muted fs-14"
                                                                            style={{ opacity: isLoading ? 0.5 : 1 }}
                                                                        />
                                                                    </Button>
                                                                ) : (
                                                                    <span style={{ width: '20px', display: 'inline-block', marginRight: '8px' }}></span>
                                                                )}

                                                                <div className="d-flex align-items-center">
                                                                    {isLoading ? (
                                                                        <div
                                                                            className="spinner-border spinner-border-sm text-warning me-2"
                                                                            role="status"
                                                                            style={{ width: '1rem', height: '1rem', borderWidth: '1.5px' }}
                                                                        />
                                                                    ) : (
                                                                        <IconifyIcon
                                                                            icon={hasChildren ? 'solar:folder-bold-duotone' : 'solar:document-bold-duotone'}
                                                                            className={`me-2 ${hasChildren ? 'text-warning' : 'text-primary'}`}
                                                                            style={{ fontSize: '1.15rem' }}
                                                                        />
                                                                    )}
                                                                    <div className="d-flex flex-column">
                                                                        <span className="fw-semibold text-dark fs-13">
                                                                            {row.name}
                                                                        </span>
                                                                        <small className="text-muted font-monospace fs-10" style={{ marginTop: '-2px' }}>
                                                                            {row.code}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="d-flex align-items-center">
                                                                {/* Create child breakdown button */}
                                                                <Button
                                                                    variant="soft-secondary"
                                                                    size="sm"
                                                                    className="p-1 d-inline-flex align-items-center justify-content-center me-2 rounded-circle"
                                                                    style={{ width: '28px', height: '28px' }}
                                                                    title="Create Child"
                                                                    onClick={() => {
                                                                        setCreatingChildOfId(row.id);
                                                                        setCreatingRoot(false);
                                                                        setNewName('');
                                                                    }}
                                                                    disabled={isCreating}
                                                                >
                                                                    <IconifyIcon icon="solar:add-circle-broken" className="fs-14" />
                                                                </Button>
                                                                
                                                                <Button
                                                                    variant="soft-primary"
                                                                    size="sm"
                                                                    className="py-1 px-3 fs-12 fw-semibold rounded-pill me-3"
                                                                    onClick={() => onSelect(row)}
                                                                >
                                                                    Select
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>

                                                {/* Inline Child creation row */}
                                                {creatingChildOfId === row.id && (
                                                    <tr>
                                                        <td style={{ paddingLeft: `${(level + 1) * 24 + 12}px`, paddingTop: '8px', paddingBottom: '8px' }}>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <IconifyIcon icon="solar:folder-bold-duotone" className="text-warning fs-18" />
                                                                <Form.Control
                                                                    size="sm"
                                                                    autoFocus
                                                                    placeholder="Child breakdown name..."
                                                                    value={newName}
                                                                    onChange={(e) => setNewName(e.target.value)}
                                                                    disabled={isCreating}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter' && newName.trim()) {
                                                                            handleCreateSave(row.id);
                                                                        } else if (e.key === 'Escape') {
                                                                            setCreatingChildOfId(null);
                                                                            setNewName('');
                                                                        }
                                                                    }}
                                                                />
                                                                <Button variant="primary" size="sm" onClick={() => handleCreateSave(row.id)} disabled={isCreating || !newName.trim()}>
                                                                    {isCreating ? 'Saving...' : 'Save'}
                                                                </Button>
                                                                <Button variant="secondary" size="sm" onClick={() => { setCreatingChildOfId(null); setNewName(''); }} disabled={isCreating}>
                                                                    Cancel
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-5 text-muted fs-13">
                            <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                            <h5>No Work Breakdowns Found</h5>
                            <p>No work breakdowns match the selected filters.</p>
                        </div>
                    )}
                </Card.Body>
            </Card>
        </AppModal>
    );
};

export default SelectWorkBreakdownModal;
