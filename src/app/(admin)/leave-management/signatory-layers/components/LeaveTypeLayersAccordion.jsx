'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, Badge, Table, Spinner, Button, Collapse } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import formatDateText from '@/utils/formatDateText';
import { RowActionsDropdown } from '@/components/table/TableView';
import PaginationBar from '@/components/table/PaginationBar';

import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { guideAnchor } from '@/guidance/anchor';

/**
 * LeaveTypeLayersAccordion
 * Displays leave types as modern collapsible accordion sections with theme-consistent styling.
 */
const LeaveTypeLayersAccordion = ({
    leaveTypes = [],
    layersByPolicy = {},
    policyLoadingMap = {},
    loading = false,
    can = {},
    pagination = null,
    pageSize = 20,
    onPageChange,
    onPageSizeChange,
    onViewLayer,
    onEditLayer,
    onDeleteLayer,
    onHistoryLayer,
    onOpenSignatoriesModal,
    onCreateLayerForPolicy,
    onFetchPolicyLayers,
    onBulkCreateClick,
    onOpenHistory,
    navigatingRowId = null,
    searchText = '',
    departmentId = '',
}) => {
    // Track expanded policy IDs in a Set
    const [expandedIds, setExpandedIds] = useState(new Set());

    // Track per-policy table pagination
    const [policyPaginationMap, setPolicyPaginationMap] = useState({});

    const getPolicyPagination = (policyId, totalCount) => {
        const config = policyPaginationMap[policyId] || { page: 1, pageSize: 20 };
        const currentPage = config.page || 1;
        const pageSize = config.pageSize || 20;
        const totalPage = Math.max(1, Math.ceil(totalCount / pageSize));
        return {
            currentPage,
            totalPage,
            pageSize,
            previousPage: currentPage > 1,
            nextPage: currentPage < totalPage,
            totalRecords: totalCount,
        };
    };

    const handlePolicyPageChange = (policyId, newPage) => {
        setPolicyPaginationMap((prev) => ({
            ...prev,
            [policyId]: {
                ...(prev[policyId] || { pageSize: 20 }),
                page: newPage,
            },
        }));
    };

    const handlePolicyPageSizeChange = (policyId, newSize) => {
        setPolicyPaginationMap((prev) => ({
            ...prev,
            [policyId]: {
                page: 1,
                pageSize: newSize,
            },
        }));
    };

    // Filter leave types by search query
    const filteredLeaveTypes = useMemo(() => {
        if (!searchText) return leaveTypes;
        const q = searchText.toLowerCase().trim();
        return leaveTypes.filter((lt) => {
            const name = (lt.leave_type || lt.name || '').toLowerCase();
            const layers = layersByPolicy[String(lt.id)] || [];
            const matchesLayers = layers.some((l) => {
                const dept = (l.signatory_department?.name || '').toLowerCase();
                const emps = (l.signatories || []).some(
                    (e) =>
                        (e.name || '').toLowerCase().includes(q) ||
                        (e.employee_id || '').toLowerCase().includes(q)
                );
                return dept.includes(q) || emps;
            });
            return name.includes(q) || matchesLayers;
        });
    }, [leaveTypes, layersByPolicy, searchText]);

    // Automatically expand and re-fetch layers when searching or filtering by department
    useEffect(() => {
        if (searchText || departmentId) {
            setExpandedIds(new Set(filteredLeaveTypes.map((lt) => String(lt.id))));
            filteredLeaveTypes.forEach((lt) => {
                onFetchPolicyLayers?.(lt.id);
            });
        }
    }, [searchText, departmentId, filteredLeaveTypes, onFetchPolicyLayers]);

    // Re-fetch any expanded policy layers if department filter changes
    useEffect(() => {
        if (expandedIds.size > 0 && !searchText && !departmentId) {
            expandedIds.forEach((policyId) => {
                onFetchPolicyLayers?.(policyId);
            });
        }
    }, [departmentId, onFetchPolicyLayers]);

    const handleToggleExpand = (policyId) => {
        const idStr = String(policyId);
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(idStr)) {
                next.delete(idStr);
            } else {
                next.add(idStr);
                onFetchPolicyLayers?.(policyId);
            }
            return next;
        });
    };

    const handleExpandAll = () => {
        setExpandedIds(new Set(filteredLeaveTypes.map((lt) => String(lt.id))));
        filteredLeaveTypes.forEach((lt) => {
            onFetchPolicyLayers?.(lt.id);
        });
    };

    const handleCollapseAll = () => {
        setExpandedIds(new Set());
    };

    if (loading) {
        return (
            <Card className="border shadow-sm rounded-3">
                <div className="py-5 text-center">
                    <Spinner animation="border" variant="primary" role="status" className="mb-2" />
                    <div className="text-muted fs-13 fw-medium">Loading leave types and signatory layers...</div>
                </div>
            </Card>
        );
    }

    if (!leaveTypes || leaveTypes.length === 0) {
        return (
            <Card className="border shadow-sm rounded-3">
                <div className="py-5 text-center">
                    <div className="avatar-md mx-auto mb-3 bg-light rounded-circle d-flex align-items-center justify-content-center">
                        <IconifyIcon icon="solar:document-text-broken" className="fs-24 text-muted" />
                    </div>
                    <h6 className="fw-semibold text-dark mb-1">No Leave Types Found</h6>
                    <p className="text-muted fs-13 mb-0">
                        There are no active leave policies available for this location.
                    </p>
                </div>
            </Card>
        );
    }

    const allExpanded =
        filteredLeaveTypes.length > 0 &&
        filteredLeaveTypes.every((lt) => expandedIds.has(String(lt.id)));

    return (
        <div className="d-flex flex-column gap-2">
            {/* Header controls: Total counts + Expand/Collapse All */}
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-1 mb-1">
                <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                    <div className="avatar-xs rounded-2 bg-light border d-flex align-items-center justify-content-center text-primary flex-shrink-0" style={{ width: '26px', height: '26px', minWidth: '26px' }}>
                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-15" />
                    </div>
                    <span className="fw-semibold text-dark fs-13 text-nowrap">
                        Leave Types & Approval Workflows
                    </span>
                    <Badge bg="light" className="text-muted border fs-11 px-2 py-0.5 rounded-pill fw-medium">
                        {filteredLeaveTypes.length} {filteredLeaveTypes.length === 1 ? 'Leave Type' : 'Leave Types'}
                    </Badge>
                </div>

                <div className="d-flex align-items-center gap-2">
                    {can?.auditViewModel && onOpenHistory && (
                        <ModelHistoryButton
                            onClick={onOpenHistory}
                            size="sm"
                            style={{ height: '34px', fontSize: '12.5px', fontWeight: '500' }}
                        >
                            Feature Audit History
                        </ModelHistoryButton>
                    )}

                    {can?.create && onBulkCreateClick && (
                        <AppButton {...guideAnchor('leave-signatory-layers.bulk_open')}
                            variant="primary"
                            pill
                            size="sm"
                            onClick={onBulkCreateClick}
                            icon="solar:layers-minimalistic-bold"
                            style={{ height: '34px', fontSize: '12.5px', fontWeight: '600' }}
                        >
                            Bulk Create Layers
                        </AppButton>
                    )}

                    <AppButton {...guideAnchor('leave-signatory-layers.expand')}
                        variant="outline-secondary"
                        pill
                        size="sm"
                        onClick={allExpanded ? handleCollapseAll : handleExpandAll}
                        icon={allExpanded ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'}
                        style={{ height: '34px', fontSize: '12.5px', fontWeight: '500' }}
                    >
                        {allExpanded ? 'Collapse All' : 'Expand All'}
                    </AppButton>
                </div>
            </div>

            {/* Accordion List */}
            {filteredLeaveTypes.map((policy) => {
                const policyId = String(policy.id);
                const policyName = policy.leave_type || policy.name || `Policy #${policyId}`;
                const isExpanded = expandedIds.has(policyId);
                const layers = layersByPolicy[policyId] || [];
                const layersCount = layers.length;
                const isPolicyLoading = Boolean(policyLoadingMap[policyId]);
                const policyPagination = getPolicyPagination(policyId, layersCount);
                const startIndex = (policyPagination.currentPage - 1) * policyPagination.pageSize;
                const paginatedLayers = layers.slice(startIndex, startIndex + policyPagination.pageSize);

                return (
                    <Card
                        key={policyId}
                        className={`border rounded-2 shadow-sm transition-all overflow-hidden mb-0`}
                    >
                        {/* 1. Accordion Header Bar */}
                        <div
                            onClick={() => handleToggleExpand(policyId)}
                            className="py-2 px-3 px-md-3.5 d-flex align-items-center justify-content-between cursor-pointer select-none"
                            style={{ cursor: 'pointer' }}
                        >
                            {/* Left: Caret Pill + Title */}
                            <div className="d-flex align-items-center" style={{ gap: '10px' }}>
                                {/* Toggle Caret Icon Container */}
                                <div
                                    className={`avatar-xs rounded-2 border d-flex align-items-center justify-content-center flex-shrink-0 transition-all ${
                                        isExpanded
                                            ? 'bg-light text-primary border-primary border-opacity-50'
                                            : 'bg-light text-muted'
                                    }`}
                                    style={{ width: '24px', height: '24px', minWidth: '24px' }}
                                >
                                    <IconifyIcon
                                        icon="solar:alt-arrow-right-bold"
                                        className="fs-12 transition-transform"
                                        style={{
                                            transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                            transition: 'transform 0.2s ease',
                                        }}
                                    />
                                </div>

                                {/* Title & Code */}
                                <div className="d-flex align-items-center gap-2">
                                    <span className="fw-semibold text-dark fs-13">
                                        {policyName}
                                    </span>
                                    {policy.short_code && (
                                        <Badge bg="light" className="text-muted border fs-11 fw-normal px-1.5 py-0.5">
                                            {policy.short_code}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 2. Accordion Collapsible Body */}
                        <Collapse in={isExpanded}>
                            <div>
                                <div className="border-top px-3 pb-2.5 pt-2.5">
                                    {isPolicyLoading ? (
                                        <div className="py-3 text-center">
                                            <Spinner animation="border" size="sm" variant="primary" />
                                            <span className="ms-2 fs-12 text-muted">Loading layers for {policyName}...</span>
                                        </div>
                                    ) : layersCount === 0 ? (
                                        <div className="py-3 text-center rounded-2 border p-3 mt-1">
                                            <div className="avatar-sm mx-auto mb-2 bg-light text-muted rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-20" />
                                            </div>
                                            <div className="fw-medium text-dark fs-13 mb-1">
                                                No Signatory Layers Configured
                                            </div>
                                            <p className="text-muted fs-12 mb-2.5">
                                                Configure signatory layers for <strong>{policyName}</strong> to define the approval workflow.
                                            </p>
                                            {can?.create && (
                                                <AppButton {...guideAnchor('leave-signatory-layers.add_first_layer')}
                                                    pill
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => onCreateLayerForPolicy?.(policyId, policyName)}
                                                    className="d-inline-flex align-items-center gap-1.5 px-3 py-1 fs-12 fw-medium"
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="fs-14" />
                                                    <span>Add First Layer</span>
                                                </AppButton>
                                            )}
                                        </div>
                                    ) : (
                                        <div>
                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                <span className="fs-12 text-muted fw-medium">
                                                    {layersCount} sequential approval {layersCount === 1 ? 'layer' : 'layers'} configured
                                                </span>
                                                {can?.create && (
                                                    <AppButton {...guideAnchor('leave-signatory-layers.add_layer')}
                                                        pill
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={() => onCreateLayerForPolicy?.(policyId, policyName)}
                                                        className="d-inline-flex align-items-center gap-1.5 py-1 px-2.5 fs-12 fw-medium"
                                                        title={`Add new signatory layer to ${policyName}`}
                                                    >
                                                        <IconifyIcon icon="solar:add-circle-broken" className="fs-13" />
                                                        <span>Add Layer</span>
                                                    </AppButton>
                                                )}
                                            </div>

                                            <div className="table-responsive rounded-2 border">
                                            <Table hover className="align-middle mb-0 fs-12">
                                                <thead className="table-light text-muted fw-semibold">
                                                    <tr>
                                                        <th style={{ width: '55px' }} className="text-center">#</th>
                                                        <th style={{ width: '120px' }} className="text-center">Layer</th>
                                                        <th>Signatory Department</th>
                                                        <th>Signatories</th>
                                                        <th style={{ width: '150px' }}>Created At</th>
                                                        <th style={{ width: '72px' }} className="text-end pe-3">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {paginatedLayers.map((layer, idx) => {
                                                        const isRowLoading = String(layer.id) === String(navigatingRowId);
                                                        const signatoriesList = layer.signatories || [];
                                                        const totalSignatories = layer.signatory_count ?? signatoriesList.length;
                                                        const firstPerson = signatoriesList[0];
                                                        const remainingCount =
                                                            totalSignatories > 1
                                                                ? totalSignatories - 1
                                                                : signatoriesList.length > 1
                                                                ? signatoriesList.length - 1
                                                                : 0;

                                                        const rowActions = [
                                                            {
                                                                key: 'view',
                                                                label: 'View Details',
                                                                icon: 'solar:eye-broken',
                                                                variant: 'soft-info',
                                                                visible: can?.view !== false,
                                                                onClick: () => onViewLayer?.(layer),
                                                            },
                                                            {
                                                                key: 'edit',
                                                                label: 'Edit',
                                                                icon: 'solar:pen-2-broken',
                                                                variant: 'soft-warning',
                                                                visible: can?.update !== false,
                                                                onClick: () => onEditLayer?.(layer),
                                                            },
                                                            {
                                                                key: 'history',
                                                                label: 'Record Audit History',
                                                                icon: 'solar:history-broken',
                                                                variant: 'soft-secondary',
                                                                visible: can?.auditView !== false || can?.auditViewModel !== false,
                                                                onClick: () => onHistoryLayer?.(layer),
                                                            },
                                                            {
                                                                key: 'delete',
                                                                label: 'Delete',
                                                                icon: 'solar:trash-bin-trash-broken',
                                                                variant: 'soft-danger',
                                                                visible: can?.delete !== false,
                                                                onClick: () => onDeleteLayer?.(layer),
                                                            },
                                                        ];

                                                        return (
                                                            <tr
                                                                key={layer.id || idx}
                                                                onClick={() => onViewLayer?.(layer)}
                                                                className="cursor-pointer"
                                                                style={{ cursor: 'pointer' }}
                                                            >
                                                                {/* Serial / Row Spinner */}
                                                                <td className="text-center text-muted fw-medium font-monospace fs-12">
                                                                    {isRowLoading ? (
                                                                        <Spinner animation="border" size="sm" variant="primary" />
                                                                    ) : (
                                                                        startIndex + idx + 1
                                                                    )}
                                                                </td>

                                                                {/* Layer Badge */}
                                                                <td className="text-center">
                                                                    <Badge
                                                                        bg="light"
                                                                        className="text-primary border px-2 py-0.5 fw-semibold fs-11 rounded-pill"
                                                                    >
                                                                        Layer {layer.signatory_layer || idx + 1}
                                                                    </Badge>
                                                                </td>

                                                                {/* Department */}
                                                                <td>
                                                                    {layer.signatory_department?.name ? (
                                                                        <span className="text-dark fw-medium">
                                                                            {layer.signatory_department.name}
                                                                        </span>
                                                                    ) : (
                                                                        <Badge
                                                                            bg="light"
                                                                            className="text-muted border fw-normal px-2 py-0.5 fs-11 rounded-pill"
                                                                        >
                                                                            All Departments / Unassigned
                                                                        </Badge>
                                                                    )}
                                                                </td>

                                                                {/* Signatories */}
                                                                <td>
                                                                    {signatoriesList.length === 0 ? (
                                                                        <Badge bg="light" className="text-muted border px-2 py-0.5 fs-11 fw-normal rounded-pill">
                                                                            None
                                                                        </Badge>
                                                                    ) : (
                                                                        <div className="d-flex flex-wrap align-items-center gap-1.5">
                                                                            {/* First Signatory Info */}
                                                                            <div
                                                                                className="d-inline-flex align-items-center gap-1.5 py-1 px-2.5 rounded-2 bg-light border fs-12 cursor-pointer hover-shadow-sm transition-all"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    onOpenSignatoriesModal?.(layer);
                                                                                }}
                                                                                title="Click to view all signatories"
                                                                            >
                                                                                <IconifyIcon icon="solar:user-broken" className="fs-12 text-primary" />
                                                                                <span className="fw-medium text-dark text-truncate" style={{ maxWidth: '180px' }}>
                                                                                    {firstPerson.name || firstPerson.employee_id}
                                                                                </span>
                                                                                {firstPerson.designation && (
                                                                                    <span className="text-muted fs-11 ms-1 d-none d-md-inline">
                                                                                        ({firstPerson.designation})
                                                                                    </span>
                                                                                )}
                                                                            </div>

                                                                            {/* +N More Trigger Pill */}
                                                                            {remainingCount > 0 && (
                                                                                <Badge
                                                                                    bg="light"
                                                                                    className="text-primary border px-2 py-1 fw-semibold fs-11 cursor-pointer hover-shadow-sm transition-all"
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        onOpenSignatoriesModal?.(layer);
                                                                                    }}
                                                                                    title="Click to view all signatories"
                                                                                    style={{ cursor: 'pointer' }}
                                                                                >
                                                                                    +{remainingCount} more
                                                                                </Badge>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </td>

                                                                {/* Created At */}
                                                                <td>
                                                                    <span className="text-muted fs-12 font-monospace">
                                                                        {layer.created_at ? formatDateText(layer.created_at) : '—'}
                                                                    </span>
                                                                </td>

                                                                {/* Actions: Hoverable 3 dots dropdown */}
                                                                <td className="text-end pe-3" onClick={(e) => e.stopPropagation()}>
                                                                    <div className="d-flex align-items-center justify-content-end">
                                                                        <RowActionsDropdown
                                                                            actions={rowActions}
                                                                            record={layer}
                                                                            can={can}
                                                                            rowIndex={startIndex + idx}
                                                                            totalRows={layers.length}
                                                                        />
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </Table>
                                        </div>

                                        {/* Table Pagination Footer (SmartTableSection pattern) */}
                                        {layers.length > 0 && (
                                            <div className="mt-2.5 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-2">
                                                <div className="bg-light border border-light-subtle rounded-pill px-2.5 py-0.5 text-muted fs-11 d-inline-flex align-items-center gap-1">
                                                    <span>Page</span>
                                                    <span className="fw-semibold text-primary font-monospace">{policyPagination.currentPage}</span>
                                                    <span className="text-muted">of</span>
                                                    <span className="fw-semibold text-dark font-monospace">{policyPagination.totalPage}</span>
                                                </div>
                                                <PaginationBar
                                                    info={policyPagination}
                                                    onPage={(newPage) => handlePolicyPageChange(policyId, newPage)}
                                                    pageSize={policyPagination.pageSize}
                                                    pageSizeOptions={[10, 20, 50, 100]}
                                                    onPageSizeChange={(newSize) => handlePolicyPageSizeChange(policyId, newSize)}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                                </div>
                            </div>
                        </Collapse>
                    </Card>
                );
            })}

            {/* Pagination Section (Matches SmartTableSection) */}
            {pagination && !loading && filteredLeaveTypes.length > 0 && (
                <div className="mt-2.5 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-2">
                    <div className="bg-light border border-light-subtle rounded-pill px-2.5 py-0.5 text-muted fs-11 d-inline-flex align-items-center gap-1">
                        <span>Page</span>
                        <span className="fw-semibold text-primary font-monospace">{pagination?.currentPage || 1}</span>
                        <span className="text-muted">of</span>
                        <span className="fw-semibold text-dark font-monospace">{pagination?.totalPage || 1}</span>
                    </div>
                    <PaginationBar
                        info={pagination}
                        onPage={onPageChange}
                        pageSize={pageSize}
                        onPageSizeChange={onPageSizeChange}
                    />
                </div>
            )}
        </div>
    );
};

export default LeaveTypeLayersAccordion;
