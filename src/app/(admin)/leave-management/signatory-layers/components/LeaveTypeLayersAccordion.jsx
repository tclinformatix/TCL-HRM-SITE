'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, Badge, Table, Spinner, Button, Collapse } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import formatDateText from '@/utils/formatDateText';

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
    onViewLayer,
    onEditLayer,
    onDeleteLayer,
    onHistoryLayer,
    onOpenSignatoriesModal,
    onCreateLayerForPolicy,
    onFetchPolicyLayers,
    navigatingRowId = null,
    searchText = '',
}) => {
    // Track expanded policy IDs in a Set
    const [expandedIds, setExpandedIds] = useState(new Set());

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

    // Automatically expand all matched policies when searching
    useEffect(() => {
        if (searchText && filteredLeaveTypes.length > 0) {
            setExpandedIds(new Set(filteredLeaveTypes.map((lt) => String(lt.id))));
            filteredLeaveTypes.forEach((lt) => {
                onFetchPolicyLayers?.(lt.id);
            });
        }
    }, [searchText, filteredLeaveTypes, onFetchPolicyLayers]);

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
        <div className="d-flex flex-column gap-3">
            {/* Header controls: Total counts + Expand/Collapse All */}
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 px-1">
                <div className="d-flex align-items-center gap-2.5">
                    <div className="avatar-xs rounded-2 bg-light border d-flex align-items-center justify-content-center text-primary">
                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-16" />
                    </div>
                    <span className="fw-semibold text-dark fs-14">
                        Leave Types & Approval Workflows
                    </span>
                    <Badge bg="light" className="text-muted border fs-12 px-2.5 py-1 rounded-pill fw-medium">
                        {filteredLeaveTypes.length} {filteredLeaveTypes.length === 1 ? 'Leave Type' : 'Leave Types'}
                    </Badge>
                </div>

                <div className="d-flex align-items-center gap-2">
                    <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={allExpanded ? handleCollapseAll : handleExpandAll}
                        className="d-inline-flex align-items-center gap-1.5 py-1.5 px-3 rounded-pill fs-12 fw-medium border-light-subtle shadow-none text-body"
                    >
                        <IconifyIcon
                            icon={allExpanded ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'}
                            className="fs-14 text-muted"
                        />
                        <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
                    </Button>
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

                return (
                    <Card
                        key={policyId}
                        className={`border rounded-3 shadow-sm transition-all overflow-hidden mb-0`}
                    >
                        {/* 1. Accordion Header Bar */}
                        <div
                            onClick={() => handleToggleExpand(policyId)}
                            className="py-3 px-3.5 px-md-4 d-flex flex-wrap align-items-center justify-content-between gap-3 cursor-pointer select-none"
                            style={{ cursor: 'pointer' }}
                        >
                            {/* Left: Caret Pill + Icon + Title */}
                            <div className="d-flex align-items-center gap-3">
                                {/* Toggle Caret Icon Container */}
                                <div
                                    className={`avatar-xs rounded-2 border d-flex align-items-center justify-content-center transition-all ${
                                        isExpanded
                                            ? 'bg-light text-primary border-primary border-opacity-50'
                                            : 'bg-light text-muted'
                                    }`}
                                    style={{ width: '28px', height: '28px', minWidth: '28px' }}
                                >
                                    <IconifyIcon
                                        icon="solar:alt-arrow-right-bold"
                                        className="fs-13 transition-transform"
                                        style={{
                                            transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                            transition: 'transform 0.2s ease',
                                        }}
                                    />
                                </div>

                                {/* Leave Type Document Icon */}
                                <div
                                    className="avatar-xs rounded-2 bg-light border d-none d-sm-flex align-items-center justify-content-center text-muted"
                                    style={{ width: '32px', height: '32px', minWidth: '32px' }}
                                >
                                    <IconifyIcon icon="solar:document-text-broken" className="fs-16" />
                                </div>

                                {/* Title & Meta */}
                                <div className="d-flex flex-column gap-0.5">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="fw-semibold text-dark fs-14">
                                            {policyName}
                                        </span>
                                        {policy.short_code && (
                                            <Badge bg="light" className="text-muted border fs-11 fw-normal px-2 py-0.5">
                                                {policy.short_code}
                                            </Badge>
                                        )}
                                    </div>
                                    <span className="text-muted fs-12">
                                        {layersCount === 0
                                            ? 'No approval layers configured'
                                            : `${layersCount} sequential ${layersCount === 1 ? 'layer' : 'layers'} configured`}
                                    </span>
                                </div>
                            </div>

                            {/* Right: Badge + Action Buttons */}
                            <div className="d-flex align-items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
                                <Badge
                                    bg="light"
                                    className="text-muted border px-3 py-1.5 fw-semibold fs-12 rounded-pill d-inline-flex align-items-center gap-1.5"
                                >
                                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-14" />
                                    <span>{layersCount} {layersCount === 1 ? 'Layer' : 'Layers'}</span>
                                </Badge>

                                {can?.create && (
                                    <AppButton
                                        pill
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => onCreateLayerForPolicy?.(policyId, policyName)}
                                        className="d-inline-flex align-items-center gap-1.5 py-1.5 px-3 fs-12 fw-semibold"
                                        title={`Add new signatory layer to ${policyName}`}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="fs-15" />
                                        <span>Add Layer</span>
                                    </AppButton>
                                )}
                            </div>
                        </div>

                        {/* 2. Accordion Collapsible Body */}
                        <Collapse in={isExpanded}>
                            <div>
                                <div className="border-top p-3.5 p-md-4">
                                    {isPolicyLoading ? (
                                        <div className="py-4 text-center">
                                            <Spinner animation="border" size="sm" variant="primary" />
                                            <span className="ms-2 fs-13 text-muted">Loading layers for {policyName}...</span>
                                        </div>
                                    ) : layersCount === 0 ? (
                                        <div className="py-4 text-center rounded-3 border p-4">
                                            <div className="avatar-md mx-auto mb-2 bg-light text-muted rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-22" />
                                            </div>
                                            <div className="fw-medium text-dark fs-13 mb-1">
                                                No Signatory Layers Configured
                                            </div>
                                            <p className="text-muted fs-12 mb-3">
                                                Configure signatory layers for <strong>{policyName}</strong> to define the approval workflow.
                                            </p>
                                            {can?.create && (
                                                <AppButton
                                                    pill
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => onCreateLayerForPolicy?.(policyId, policyName)}
                                                    className="d-inline-flex align-items-center gap-1.5 px-3 py-1.5 fs-12 fw-medium"
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="fs-15" />
                                                    <span>Add First Layer</span>
                                                </AppButton>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="table-responsive rounded-2 border">
                                            <Table hover className="align-middle mb-0 fs-13">
                                                <thead className="table-light text-muted fw-semibold">
                                                    <tr>
                                                        <th style={{ width: '55px' }} className="text-center">#</th>
                                                        <th style={{ width: '120px' }} className="text-center">Layer</th>
                                                        <th>Signatory Department</th>
                                                        <th>Signatories</th>
                                                        <th style={{ width: '150px' }}>Created At</th>
                                                        <th style={{ width: '130px' }} className="text-end">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {layers.map((layer, idx) => {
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
                                                                        idx + 1
                                                                    )}
                                                                </td>

                                                                {/* Layer Badge */}
                                                                <td className="text-center">
                                                                    <Badge
                                                                        bg="light"
                                                                        className="text-primary border px-2.5 py-1.5 fw-bold fs-12 rounded-pill"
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
                                                                            className="text-muted border fw-normal px-2.5 py-1 fs-12 rounded-pill"
                                                                        >
                                                                            All Departments / Unassigned
                                                                        </Badge>
                                                                    )}
                                                                </td>

                                                                {/* Signatories */}
                                                                <td>
                                                                    {signatoriesList.length === 0 ? (
                                                                        <Badge bg="light" className="text-muted border px-2.5 py-1 fs-12 fw-normal rounded-pill">
                                                                            None
                                                                        </Badge>
                                                                    ) : (
                                                                        <div className="d-flex flex-wrap align-items-center gap-2">
                                                                            {/* First Signatory Info */}
                                                                            <div
                                                                                className="d-inline-flex align-items-center gap-2 py-1.5 px-3 rounded-2 bg-light border fs-12 cursor-pointer hover-shadow-sm transition-all"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    onOpenSignatoriesModal?.(layer);
                                                                                }}
                                                                                title="Click to view all signatories"
                                                                            >
                                                                                <IconifyIcon icon="solar:user-broken" className="fs-13 text-primary" />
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
                                                                                    className="text-primary border px-2.5 py-1.5 fw-semibold fs-11 cursor-pointer hover-shadow-sm transition-all"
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

                                                            {/* Actions */}
                                                            <td className="text-end" onClick={(e) => e.stopPropagation()}>
                                                                <div className="d-inline-flex align-items-center justify-content-end gap-1.5">
                                                                    {/* View */}
                                                                    {can?.view && (
                                                                        <Button
                                                                            variant="outline-primary"
                                                                            size="sm"
                                                                            className="btn-icon p-1.5 rounded"
                                                                            onClick={() => onViewLayer?.(layer)}
                                                                            title="View Details"
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" className="fs-14" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Edit */}
                                                                    {can?.update && (
                                                                        <Button
                                                                            variant="outline-warning"
                                                                            size="sm"
                                                                            className="btn-icon p-1.5 rounded"
                                                                            onClick={() => onEditLayer?.(layer)}
                                                                            title="Edit Layer"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Delete */}
                                                                    {can?.delete && (
                                                                        <Button
                                                                            variant="outline-danger"
                                                                            size="sm"
                                                                            className="btn-icon p-1.5 rounded"
                                                                            onClick={() => onDeleteLayer?.(layer)}
                                                                            title="Delete Layer"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-14" />
                                                                        </Button>
                                                                    )}

                                                                    {/* Audit History */}
                                                                    {can?.auditView && (
                                                                        <Button
                                                                            variant="outline-secondary"
                                                                            size="sm"
                                                                            className="btn-icon p-1.5 rounded"
                                                                            onClick={() => onHistoryLayer?.(layer)}
                                                                            title="Audit History"
                                                                        >
                                                                            <IconifyIcon icon="solar:history-broken" className="fs-14" />
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </Table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Collapse>
                </Card>
            );
        })}
    </div>
);
};

export default LeaveTypeLayersAccordion;
