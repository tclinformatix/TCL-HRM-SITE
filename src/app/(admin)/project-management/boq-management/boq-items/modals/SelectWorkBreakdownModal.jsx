'use client';

import React, { useEffect, useState } from 'react';
import { Row, Col, Spinner, Card, Form } from 'react-bootstrap';
import { AppButton, AppModal, GlobalDropdown, IconifyIcon, showToast, useLazyTree } from '@/core';
import { boqLineItemApi } from '../utils/boqItemApi';
import { workBreakdownApi } from '@/app/(admin)/project-management/work-breakdown/utils/workBreakdownApi';

export default function SelectWorkBreakdownModal({
  show,
  onHide,
  onSelect,
  companyId = '',
  preselectedProjectCode = '',
  preselectedWorkTypeId = '',
  canCreateWorkBreakdown = true,
}) {
  const [projectCode, setProjectCode] = useState('');
  const [workTypeId, setWorkTypeId] = useState('');

  const [newName, setNewName] = useState('');
  const [creatingRoot, setCreatingRoot] = useState(false);
  const [creatingChildOfId, setCreatingChildOfId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  // Shared @/core lazy tree engine (replaces manual splice expand/collapse)
  const tree = useLazyTree({
    fetchRoots: async ({ pCode, wtId } = {}) => {
      const activeProject = pCode ?? projectCode;
      const activeWorkType = wtId ?? workTypeId;
      if (!activeProject) return [];
      const res = await boqLineItemApi.getWorkBreakdownHierarchy({
        companyId,
        projectCode: activeProject,
        workTypeId: activeWorkType || undefined,
      });
      return Array.isArray(res?.work_breakdown) ? res.work_breakdown : [];
    },
    fetchChildren: async (parentNode) => {
      const res = await boqLineItemApi.getWorkBreakdownHierarchy({
        companyId,
        projectCode,
        parentId: parentNode.id,
      });
      return Array.isArray(res?.work_breakdown) ? res.work_breakdown : [];
    },
    onError: (_err, context) => {
      showToast(
        context === 'loadRoots'
          ? 'Failed to load root work breakdowns.'
          : 'Failed to load children.',
        'danger'
      );
    },
  });

  useEffect(() => {
    if (show) {
      setProjectCode(preselectedProjectCode || '');
      setWorkTypeId(preselectedWorkTypeId ? String(preselectedWorkTypeId) : '');
      tree.reset();
      setNewName('');
      setCreatingRoot(false);
      setCreatingChildOfId(null);
      setIsCreating(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, preselectedProjectCode, preselectedWorkTypeId]);

  useEffect(() => {
    if (show && projectCode) {
      tree.loadRoots({ pCode: projectCode, wtId: workTypeId });
    } else if (show && !projectCode) {
      tree.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, projectCode, workTypeId]);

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
      onSelect?.(node);
    } catch (err) {
      showToast(err?.message || 'Failed to create Work Breakdown.', 'danger');
    } finally {
      setIsCreating(false);
      setCreatingRoot(false);
      setCreatingChildOfId(null);
      setNewName('');
    }
  };

  const handleProjectChange = (code) => {
    setProjectCode(code || '');
    setWorkTypeId('');
    tree.reset();
  };

  const handleWorkTypeChange = (wtId) => {
    setWorkTypeId(wtId || '');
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
          <GlobalDropdown
            type="erp_pm_project"
            label="Project"
            required
            utilsApi={boqLineItemApi.getUtils}
            companyId={companyId}
            value={projectCode}
            onChange={handleProjectChange}
            placeholder="Select Project"
            disabled={Boolean(preselectedProjectCode)}
            isClearable={!preselectedProjectCode}
          />
        </Col>

        <Col md={6}>
          <GlobalDropdown
            type="erp_pm_work_type"
            label="Work Type"
            required
            utilsApi={boqLineItemApi.getUtils}
            companyId={companyId}
            dependencies={{ project_code: projectCode }}
            value={workTypeId}
            onChange={handleWorkTypeChange}
            placeholder="Select Work Type"
            disabled={Boolean(preselectedWorkTypeId) || !projectCode}
            isClearable={!preselectedWorkTypeId}
          />
        </Col>
      </Row>

      <Card className="border shadow-sm">
        <Card.Header className="py-2 bg-transparent border-bottom d-flex align-items-center justify-content-between">
          <span className="fw-semibold text-dark fs-13">Work Breakdown Tree Explorer</span>
          <div className="d-flex align-items-center gap-2">
            {tree.flatRows.length > 0 && tree.expandedIds.size > 0 && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                onClick={tree.collapseAll}
                title="Collapse all levels"
              >
                <IconifyIcon icon="solar:double-alt-arrow-up-linear" className="me-1" />
                Collapse All
              </AppButton>
            )}
            {canCreateWorkBreakdown && projectCode && workTypeId && (
              <AppButton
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
              </AppButton>
            )}
          </div>
        </Card.Header>
        <Card.Body
          className="p-0"
          style={{ minHeight: '300px', maxHeight: '450px', overflowY: 'auto' }}
        >
          {!projectCode ? (
            <div className="text-center py-5 text-muted fs-13">
              <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
              <h5>No Project Selected</h5>
              <p>Select a project to explore and select a work breakdown.</p>
            </div>
          ) : tree.rootsLoading ? (
            <div className="text-center py-5">
              <Spinner animation="border" role="status" className="text-primary">
                <span className="visually-hidden">Loading...</span>
              </Spinner>
              <p className="mt-2 text-muted">Loading hierarchy tree...</p>
            </div>
          ) : tree.flatRows.length > 0 || creatingRoot ? (
            <div className="table-responsive">
              <table className="table align-middle text-nowrap table-hover mb-0">
                <tbody>
                  {creatingRoot && (
                    <tr>
                      <td style={{ paddingLeft: '12px', paddingTop: '8px', paddingBottom: '8px' }}>
                        <div className="d-flex align-items-center gap-2">
                          <IconifyIcon
                            icon="solar:folder-bold-duotone"
                            className="text-warning fs-18"
                          />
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
                          <AppButton
                            variant="primary"
                            size="sm"
                            onClick={() => handleCreateSave(null)}
                            disabled={isCreating || !newName.trim()}
                          >
                            {isCreating ? 'Saving...' : 'Save'}
                          </AppButton>
                          <AppButton
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setCreatingRoot(false);
                              setNewName('');
                            }}
                            disabled={isCreating}
                          >
                            Cancel
                          </AppButton>
                        </div>
                      </td>
                    </tr>
                  )}

                  {tree.flatRows.map((row) => {
                    const hasChildren = Boolean(row.has_children);
                    const isExpanded = tree.isExpanded(row.id);
                    const isLoading = tree.isLoading(row.id);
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
                                  <button
                                    type="button"
                                    className="btn btn-link btn-sm p-0 me-2 text-decoration-none d-inline-flex align-items-center justify-content-center"
                                    aria-expanded={isExpanded}
                                    aria-label={isExpanded ? 'Collapse branch' : 'Expand branch'}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      tree.toggle(row);
                                    }}
                                    style={{ width: '20px', border: 'none', background: 'transparent' }}
                                    disabled={isLoading}
                                  >
                                    <IconifyIcon
                                      icon={
                                        isExpanded
                                          ? 'solar:alt-arrow-down-bold'
                                          : 'solar:alt-arrow-right-bold'
                                      }
                                      className="text-muted fs-14"
                                      style={{ opacity: isLoading ? 0.5 : 1 }}
                                    />
                                  </button>
                                ) : (
                                  <span
                                    style={{
                                      width: '20px',
                                      display: 'inline-block',
                                      marginRight: '8px',
                                    }}
                                  />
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
                                      icon={
                                        hasChildren
                                          ? isExpanded
                                            ? 'solar:folder-open-bold-duotone'
                                            : 'solar:folder-bold-duotone'
                                          : 'solar:document-bold-duotone'
                                      }
                                      className={`me-2 ${
                                        hasChildren ? 'text-warning' : 'text-primary'
                                      }`}
                                      style={{ fontSize: '1.15rem' }}
                                    />
                                  )}
                                  <div className="d-flex flex-column">
                                    <span className="fw-semibold text-dark fs-13">{row.name}</span>
                                    <small
                                      className="text-muted font-monospace fs-10"
                                      style={{ marginTop: '-2px' }}
                                    >
                                      {row.code}
                                    </small>
                                  </div>
                                </div>
                              </div>

                              <div className="d-flex align-items-center">
                                {canCreateWorkBreakdown && (
                                  <AppButton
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
                                  </AppButton>
                                )}

                                <AppButton
                                  variant="soft-primary"
                                  size="sm"
                                  className="py-1 px-3 fs-12 fw-semibold rounded-pill me-3"
                                  onClick={() => onSelect?.(row)}
                                >
                                  Select
                                </AppButton>
                              </div>
                            </div>
                          </td>
                        </tr>

                        {creatingChildOfId === row.id && (
                          <tr>
                            <td
                              style={{
                                paddingLeft: `${(level + 1) * 24 + 12}px`,
                                paddingTop: '8px',
                                paddingBottom: '8px',
                              }}
                            >
                              <div className="d-flex align-items-center gap-2">
                                <IconifyIcon
                                  icon="solar:folder-bold-duotone"
                                  className="text-warning fs-18"
                                />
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
                                <AppButton
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleCreateSave(row.id)}
                                  disabled={isCreating || !newName.trim()}
                                >
                                  {isCreating ? 'Saving...' : 'Save'}
                                </AppButton>
                                <AppButton
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    setCreatingChildOfId(null);
                                    setNewName('');
                                  }}
                                  disabled={isCreating}
                                >
                                  Cancel
                                </AppButton>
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
}
