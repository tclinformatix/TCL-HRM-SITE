'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Spinner, Card, Button, Form } from 'react-bootstrap';
import { AppModal, GlobalDropdown, IconifyIcon, showToast } from '@/core';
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

  const [items, setItems] = useState([]);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [loadingIds, setLoadingIds] = useState(new Set());
  const [treeLoading, setTreeLoading] = useState(false);

  const [newName, setNewName] = useState('');
  const [creatingRoot, setCreatingRoot] = useState(false);
  const [creatingChildOfId, setCreatingChildOfId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (show) {
      setProjectCode(preselectedProjectCode || '');
      setWorkTypeId(preselectedWorkTypeId ? String(preselectedWorkTypeId) : '');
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
    setItems([]);
  };

  const handleWorkTypeChange = (wtId) => {
    setWorkTypeId(wtId || '');
    setItems([]);
  };

  const loadRootBreakdowns = useCallback(async () => {
    if (!projectCode) return;
    setTreeLoading(true);
    try {
      const res = await boqLineItemApi.getWorkBreakdownHierarchy({
        companyId,
        projectCode,
        workTypeId: workTypeId || undefined,
      });
      const roots = Array.isArray(res?.work_breakdown) ? res.work_breakdown : [];
      setItems(roots.map((item) => ({ ...item, level: 0 })));
      setExpandedIds(new Set());
      setLoadingIds(new Set());
    } catch {
      showToast('Failed to load root work breakdowns.', 'danger');
    } finally {
      setTreeLoading(false);
    }
  }, [companyId, projectCode, workTypeId]);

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
      const res = await boqLineItemApi.getWorkBreakdownHierarchy({
        companyId,
        projectCode,
        parentId: id,
      });
      const children = Array.isArray(res?.work_breakdown) ? res.work_breakdown : [];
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
    } catch {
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

      const updated = prev.slice(0, idx + 1);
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
          {canCreateWorkBreakdown && projectCode && workTypeId && (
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
          ) : treeLoading ? (
            <div className="text-center py-5">
              <Spinner animation="border" role="status" className="text-primary">
                <span className="visually-hidden">Loading...</span>
              </Spinner>
              <p className="mt-2 text-muted">Loading hierarchy tree...</p>
            </div>
          ) : items.length > 0 || creatingRoot ? (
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
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleCreateSave(null)}
                            disabled={isCreating || !newName.trim()}
                          >
                            {isCreating ? 'Saving...' : 'Save'}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setCreatingRoot(false);
                              setNewName('');
                            }}
                            disabled={isCreating}
                          >
                            Cancel
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )}

                  {items.map((row) => {
                    const hasChildren = Boolean(row.has_children);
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
                                      icon={
                                        isExpanded
                                          ? 'solar:alt-arrow-down-bold'
                                          : 'solar:alt-arrow-right-bold'
                                      }
                                      className="text-muted fs-14"
                                      style={{ opacity: isLoading ? 0.5 : 1 }}
                                    />
                                  </Button>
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
                                          ? 'solar:folder-bold-duotone'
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
                                )}

                                <Button
                                  variant="soft-primary"
                                  size="sm"
                                  className="py-1 px-3 fs-12 fw-semibold rounded-pill me-3"
                                  onClick={() => onSelect?.(row)}
                                >
                                  Select
                                </Button>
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
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleCreateSave(row.id)}
                                  disabled={isCreating || !newName.trim()}
                                >
                                  {isCreating ? 'Saving...' : 'Save'}
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    setCreatingChildOfId(null);
                                    setNewName('');
                                  }}
                                  disabled={isCreating}
                                >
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
}
