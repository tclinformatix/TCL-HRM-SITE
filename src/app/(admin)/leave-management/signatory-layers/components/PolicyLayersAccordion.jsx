'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, Table, Spinner, Collapse } from 'react-bootstrap';
import { AppButton, AppBadge, IconifyIcon, PaginationBar } from '@/core';
import { RowActionsDropdown } from '@/components/table/TableView';
import TableSearch from '@/components/table/TableSearch';
import GlobalDropdown from '@/components/form/GlobalDropdown';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import { useSignatoryLayerColumns } from '../hooks/useSignatoryLayerColumns';
import { guideAnchor } from '@/guidance/anchor';

/**
 * PolicyLayersAccordion
 * Displays leave types as collapsible accordion sections with approval layers.
 */
export const PolicyLayersAccordion = ({
  leaveTypes = [],
  layersByPolicy = {},
  policyLoadingMap = {},
  loading = false,
  can = {},
  companyId = '',
  locationId = '',
  pagination = null,
  pageSize = 20,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onDepartmentChange,
  onViewLayer,
  onEditLayer,
  onDeleteLayer,
  onHistoryLayer,
  onOpenSignatoriesModal,
  onCreateLayerForPolicy,
  onFetchPolicyLayers,
  onBulkCreateClick,
  onOpenHistory,
  searchText = '',
  departmentId = '',
}) => {
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [localSearch, setLocalSearch] = useState(searchText);
  const { columns } = useSignatoryLayerColumns({ onOpenSignatoriesModal });

  useEffect(() => {
    setLocalSearch(searchText || '');
  }, [searchText]);

  useEffect(() => {
    if (!onSearchChange) return undefined;
    if (localSearch === (searchText || '')) return undefined;
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, 350);
    return () => clearTimeout(timer);
  }, [localSearch, searchText, onSearchChange]);

  // Reset expanded policies when company/location changes
  useEffect(() => {
    setExpandedIds(new Set());
  }, [companyId, locationId]);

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

  // Auto-expand & re-fetch layers when searching or filtering by department.
  // Depends strictly on leaveTypes (NOT filteredLeaveTypes/layersByPolicy) to avoid an infinite fetch loop.
  useEffect(() => {
    if (!searchText && !departmentId) return;
    if (!Array.isArray(leaveTypes) || leaveTypes.length === 0) return;
    setExpandedIds(new Set(leaveTypes.map((lt) => String(lt.id))));
    leaveTypes.forEach((lt) => {
      onFetchPolicyLayers?.(lt.id);
    });
  }, [searchText, departmentId, leaveTypes, onFetchPolicyLayers]);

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

  const allExpanded =
    filteredLeaveTypes.length > 0 &&
    filteredLeaveTypes.every((lt) => expandedIds.has(String(lt.id)));

  return (
    <div className="d-flex flex-column">
      {/* Header Controls: Count + Search/Department Filters + Action Buttons */}
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2.5 px-1 mb-2.5"
        style={{ marginBottom: '12px' }}
      >
        <div className="d-flex align-items-center flex-wrap gap-2 min-w-0">
          <div
            className="avatar-xs rounded-2 bg-body-tertiary border d-flex align-items-center justify-content-center text-primary flex-shrink-0"
            style={{ width: '30px', height: '30px' }}
          >
            <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-16" />
          </div>
          <span className="fw-semibold text-body fs-14 text-break">
            Leave Policies & Approval Workflows
          </span>
          <AppBadge variant="secondary" size="sm" pill>
            {pagination?.totalRecords ?? filteredLeaveTypes.length}{' '}
            {(pagination?.totalRecords ?? filteredLeaveTypes.length) === 1 ? 'Policy' : 'Policies'}
          </AppBadge>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 w-100 w-lg-auto">
          {onSearchChange && (
            <div className="flex-grow-1 flex-sm-grow-0" style={{ minWidth: '180px' }}>
              <TableSearch
                value={localSearch}
                onChange={setLocalSearch}
                placeholder="Search policies or signatories..."
                size="sm"
                width="100%"
              />
            </div>
          )}

          {onDepartmentChange && companyId && (
            <div className="flex-grow-1 flex-sm-grow-0" style={{ minWidth: '165px' }}>
              <GlobalDropdown
                type="department"
                showLabel={false}
                placeholder="All Departments"
                companyId={companyId}
                dependencies={{ locationId }}
                utilsApi={signatoryLayerApi.getUtils}
                value={departmentId || ''}
                onChange={(val) => onDepartmentChange(val || '')}
                isClearable
                size="sm"
              />
            </div>
          )}

          {can?.auditViewModel && onOpenHistory && (
            <ModelHistoryButton
              onClick={onOpenHistory}
              size="sm"
              style={{ height: '32px', fontSize: '12px', fontWeight: '500' }}
            >
              Audit History
            </ModelHistoryButton>
          )}

          {can?.create && onBulkCreateClick && (
            <AppButton
              {...guideAnchor('leave-signatory-layers.bulk_open')}
              variant="primary"
              pill
              size="sm"
              onClick={onBulkCreateClick}
              icon="solar:layers-minimalistic-bold"
              style={{ height: '32px', fontSize: '12px', fontWeight: '600' }}
            >
              Bulk Create Layers
            </AppButton>
          )}

          <AppButton
            {...guideAnchor('leave-signatory-layers.expand')}
            variant="outline-secondary"
            pill
            size="sm"
            onClick={allExpanded ? handleCollapseAll : handleExpandAll}
            icon={allExpanded ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'}
            style={{ height: '32px', fontSize: '12px', fontWeight: '500' }}
          >
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </AppButton>
        </div>
      </div>

      {/* Policies Accordion List with Balanced Gaps */}
      {loading ? (
        <Card className="border shadow-sm rounded-3">
          <div className="py-5 text-center">
            <Spinner animation="border" variant="primary" role="status" className="mb-2" />
            <div className="text-muted fs-13 fw-medium">Loading leave types and signatory layers...</div>
          </div>
        </Card>
      ) : filteredLeaveTypes.length === 0 ? (
        <Card className="border shadow-sm rounded-3">
          <div className="py-5 text-center px-3">
            <div className="avatar-md mx-auto mb-3 bg-body-tertiary rounded-circle d-flex align-items-center justify-content-center">
              <IconifyIcon icon="solar:document-text-broken" className="fs-24 text-muted" />
            </div>
            <h6 className="fw-semibold text-body mb-1">No Leave Types Found</h6>
            <p className="text-muted fs-13 mb-0">
              {searchText || departmentId
                ? 'No leave policies match your current search or department filter.'
                : 'There are no active leave policies available for this location.'}
            </p>
          </div>
        </Card>
      ) : (
      <div className="d-flex flex-column mb-2" style={{ gap: '8px' }}>
        {filteredLeaveTypes.map((policy) => {
          const policyId = String(policy.id);
          const panelId = `policy-layers-panel-${policyId}`;
          const policyName = policy.leave_type || policy.name || 'Leave Policy';
          const isExpanded = expandedIds.has(policyId);
          const layers = layersByPolicy[policyId] || [];
          const layersCount = layers.length;
          const isPolicyLoading = Boolean(policyLoadingMap[policyId]);

          return (
            <Card
              key={policyId}
              className={`policy-accordion-item border rounded-2 shadow-none transition-all overflow-hidden ${
                isExpanded ? 'border-primary border-opacity-40' : ''
              }`}
              style={{ marginBottom: '8px' }}
            >
              {/* 1. Accordion Header Bar */}
              <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls={panelId}
                onClick={() => handleToggleExpand(policyId)}
                className={`policy-accordion-header w-100 border-0 text-start py-1 px-2 px-sm-3 d-flex flex-wrap align-items-center justify-content-between gap-2 cursor-pointer select-none bg-transparent transition-all ${
                  isExpanded ? 'border-bottom border-secondary-subtle' : ''
                }`}
                style={{ cursor: 'pointer', paddingTop: '6px', paddingBottom: '6px' }}
              >
                <span className="d-flex align-items-center gap-2 min-w-0">
                  <span
                    className={`avatar-xs rounded-2 border d-flex align-items-center justify-content-center flex-shrink-0 transition-all ${
                      isExpanded
                        ? 'bg-primary bg-opacity-10 text-primary border-primary border-opacity-50'
                        : 'bg-body-tertiary text-muted'
                    }`}
                    style={{ width: '28px', height: '28px' }}
                  >
                    <IconifyIcon
                      icon="solar:alt-arrow-right-bold"
                      className="fs-13 transition-transform"
                      style={{
                        transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  </span>

                  <span className="d-flex align-items-center flex-wrap gap-2 min-w-0">
                    <span className="fw-semibold text-body fs-14 text-break">{policyName}</span>
                    {policy.short_code && (
                      <AppBadge variant="secondary" size="sm">
                        {policy.short_code}
                      </AppBadge>
                    )}
                  </span>
                </span>

                {/* Right side: only show number of layers when opened */}
                {isExpanded && (
                  <span className="d-flex align-items-center gap-2">
                    {isPolicyLoading ? (
                      <AppBadge variant="secondary" size="sm">
                        <Spinner
                          animation="border"
                          size="sm"
                          style={{ width: '10px', height: '10px' }}
                          className="me-1"
                        />
                        Loading...
                      </AppBadge>
                    ) : (
                      <AppBadge variant={layersCount > 0 ? 'primary' : 'secondary'} size="sm">
                        {layersCount} {layersCount === 1 ? 'Layer' : 'Layers'}
                      </AppBadge>
                    )}
                  </span>
                )}
              </button>

              {/* 2. Accordion Collapsible Body */}
              <Collapse in={isExpanded}>
                <div id={panelId}>
                  <div className="px-2 px-sm-3 pb-3 pt-2 bg-body-tertiary">
                    {isPolicyLoading ? (
                      <div className="py-3 text-center">
                        <Spinner animation="border" size="sm" variant="primary" />
                        <span className="ms-2 fs-12 text-muted">Loading layers for {policyName}...</span>
                      </div>
                    ) : layersCount === 0 ? (
                      <div className="py-3 text-center rounded-2 border bg-body p-3 my-1">
                        <div className="avatar-sm mx-auto mb-2 bg-body-tertiary text-muted rounded-circle d-flex align-items-center justify-content-center">
                          <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-20" />
                        </div>
                        <div className="fw-medium text-body fs-13 mb-1">
                          No Signatory Layers Configured
                        </div>
                        <p className="text-muted fs-12 mb-2.5">
                          Configure signatory layers for <strong>{policyName}</strong> to define the approval workflow.
                        </p>
                        {can?.create && (
                          <AppButton
                            {...guideAnchor('leave-signatory-layers.add_first_layer')}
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
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                          <span className="fs-12 text-muted fw-medium">
                            {layersCount} sequential approval {layersCount === 1 ? 'layer' : 'layers'} configured
                          </span>
                          {can?.create && (
                            <AppButton
                              {...guideAnchor('leave-signatory-layers.add_layer')}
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

                        <div className="table-responsive rounded-2 border bg-body">
                          <Table hover className="align-middle mb-0 fs-12">
                            <thead className="bg-body-tertiary text-muted fw-semibold">
                              <tr>
                                <th style={{ width: '50px' }} className="text-center py-2">#</th>
                                {columns.map((col) => (
                                  <th
                                    key={col.key}
                                    className={`${col.headerClassName || ''} py-2`}
                                    style={col.align === 'center' ? { textAlign: 'center' } : {}}
                                  >
                                    {col.label}
                                  </th>
                                ))}
                                <th style={{ width: '70px' }} className="text-end pe-3 py-2">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {layers.map((layer, idx) => {
                                const rowActions = [
                                  {
                                    key: 'view',
                                    label: 'View Details',
                                    icon: 'solar:eye-broken',
                                    variant: 'soft-info',
                                    visible: Boolean(can?.view),
                                    onClick: () => onViewLayer?.(layer),
                                  },
                                  {
                                    key: 'edit',
                                    label: 'Edit',
                                    icon: 'solar:pen-2-broken',
                                    variant: 'soft-warning',
                                    visible: Boolean(can?.update),
                                    onClick: () => onEditLayer?.(layer),
                                  },
                                  {
                                    key: 'history',
                                    label: 'Audit History',
                                    icon: 'solar:history-broken',
                                    variant: 'soft-secondary',
                                    visible: Boolean(can?.auditView),
                                    onClick: () => onHistoryLayer?.(layer),
                                  },
                                  {
                                    key: 'delete',
                                    label: 'Delete',
                                    icon: 'solar:trash-bin-trash-broken',
                                    variant: 'soft-danger',
                                    visible: Boolean(can?.delete),
                                    onClick: () => onDeleteLayer?.(layer),
                                  },
                                ];

                                return (
                                  <tr key={layer.id || idx}>
                                    <td className="text-center text-muted fw-medium font-monospace py-2">
                                      {idx + 1}
                                    </td>
                                    {columns.map((col) => {
                                      const val = layer[col.key];
                                      return (
                                        <td key={col.key} className={`${col.className || ''} py-2`}>
                                          {col.render ? col.render(val, layer) : val ?? '—'}
                                        </td>
                                      );
                                    })}
                                    <td className="text-end pe-3 py-2">
                                      <RowActionsDropdown actions={rowActions} record={layer} can={can} />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Collapse>
            </Card>
          );
        })}
      </div>
      )}

      {pagination && (pagination.totalPage > 1 || pagination.totalRecords > pageSize) && (
        <div className="d-flex justify-content-end mt-2">
          <PaginationBar
            pagination={pagination}
            pageSize={pageSize}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      )}

      <style jsx global>{`
        .policy-accordion-item {
          margin-bottom: 8px !important;
        }
        .policy-accordion-item:last-child {
          margin-bottom: 0 !important;
        }
        .policy-accordion-header:hover {
          background-color: var(--bs-tertiary-bg) !important;
        }
      `}</style>
    </div>
  );
};

export default PolicyLayersAccordion;
