'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Form, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppBadge,
  AppButton,
  UniversalSearchableDropdown,
  FEATURE_KEYS,
  guideAnchor,
  showToast,
  useFeaturePermissions,
} from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';

const DEFAULT_LEVELS = {
  OPTIONAL: 'Optional',
  REQUIRED: 'Required',
  HIDDEN: 'Hidden',
};

const normalizeFieldChoices = (utils) => {
  const src =
    utils?.asset_field_choices ||
    utils?.field_choices ||
    utils?.asset_fields ||
    {};
  if (Array.isArray(src)) {
    return src
      .map((item) => {
        const value = String(item?.value ?? item?.id ?? item?.field_name ?? item ?? '').trim();
        const label = String(item?.label ?? item?.name ?? item ?? value).trim();
        return value ? { value, label } : null;
      })
      .filter(Boolean);
  }
  return Object.entries(src).map(([value, label]) => ({ value, label: String(label) }));
};

/**
 * Shared inline Field Requirements card used by both `asset-category/[id]`
 * and `asset-sub-category/[id]` (optionally showing inherited category rules).
 * Loads choices via explicit MetadataBuilder `?static=true` flag.
 */
const AssetFieldRequirementsCard = ({
  title = 'Asset Field Requirements',
  ownerId,
  companyId,
  subCategoryId = null,
  requirements = [],
  inheritedRequirements = null,
  utilsApi,
  onAddRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
  onGetHistory,
  onChanged,
  guideId,
}) => {
  const { can: fieldReqCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_FIELD_REQUIREMENT);

  const [items, setItems] = useState(requirements);
  const [fieldChoices, setFieldChoices] = useState([]);
  const [requirementLevels, setRequirementLevels] = useState(DEFAULT_LEVELS);
  const [newReq, setNewReq] = useState({ field_name: '', requirement: 'OPTIONAL' });
  const [savingId, setSavingId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);

  useEffect(() => {
    setItems(Array.isArray(requirements) ? requirements : []);
  }, [requirements]);

  useEffect(() => {
    if (!utilsApi) return;
    let active = true;
    (async () => {
      try {
        const data = await utilsApi({ static: 'true' });
        if (!active) return;
        setFieldChoices(normalizeFieldChoices(data));
        const levels = data?.asset_field_requirement_level;
        if (levels && typeof levels === 'object' && Object.keys(levels).length > 0) {
          setRequirementLevels(levels);
        }
      } catch {
        // Non-fatal; fallback levels stay usable
      }
    })();
    return () => {
      active = false;
    };
  }, [utilsApi]);

  const requirementOptions = useMemo(
    () =>
      Object.entries(
        Object.keys(requirementLevels || {}).length > 0 ? requirementLevels : DEFAULT_LEVELS
      ).map(([value, label]) => ({ value, label })),
    [requirementLevels]
  );

  const availableFields = useMemo(() => {
    const used = new Set(
      [...items, ...(Array.isArray(inheritedRequirements) ? inheritedRequirements : [])]
        .map((r) => String(r?.field_name || r?.field || r?.asset_field || '').trim().toLowerCase())
        .filter(Boolean)
    );
    return fieldChoices.filter((opt) => {
      const val = String(opt.value || '').trim().toLowerCase();
      const lbl = String(opt.label || '').trim().toLowerCase();
      if (newReq.field_name && String(opt.value) === String(newReq.field_name)) return true;
      return !used.has(val) && !used.has(lbl);
    });
  }, [fieldChoices, items, inheritedRequirements, newReq.field_name]);

  const handleAdd = useCallback(async () => {
    if (!fieldReqCan.create) {
      showToast('You do not have permission to create field requirements.', 'danger');
      return;
    }
    if (!newReq.field_name) {
      showToast('Select a field first.', 'warning');
      return;
    }
    setAdding(true);
    try {
      const created = await onAddRequirement({
        company_id: companyId,
        sub_category_id: subCategoryId,
        field_name: newReq.field_name,
        requirement: newReq.requirement,
      });
      if (created) setItems((prev) => [...prev, created]);
      setNewReq({ field_name: '', requirement: requirementOptions[0]?.value || 'OPTIONAL' });
      showToast('Field requirement added.', 'success');
      onChanged?.();
    } catch (err) {
      showToast(err.message || 'Failed to add field requirement.', 'danger');
    } finally {
      setAdding(false);
    }
  }, [fieldReqCan.create, newReq, onAddRequirement, companyId, subCategoryId, requirementOptions, onChanged]);

  const handleUpdate = useCallback(
    async (reqId, level) => {
      if (!fieldReqCan.update) return;
      setSavingId(reqId);
      try {
        await onUpdateRequirement(reqId, { requirement: level });
        setItems((prev) =>
          prev.map((item) => (item.id === reqId ? { ...item, requirement: level } : item))
        );
        showToast('Field requirement updated.', 'success');
        onChanged?.();
      } catch (err) {
        showToast(err.message || 'Failed to update field requirement.', 'danger');
      } finally {
        setSavingId(null);
      }
    },
    [fieldReqCan.update, onUpdateRequirement, onChanged]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      await onDeleteRequirement(deleteTarget.id);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast('Field requirement deleted.', 'success');
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      showToast(err.message || 'Failed to delete field requirement.', 'danger');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, onDeleteRequirement, onChanged]);

  const renderEditableTable = () => (
    <div className="table-responsive">
      <Table hover size="sm" className="mb-0 align-middle">
        <thead className="bg-light">
          <tr>
            <th className="text-muted ps-2 py-2">Field Name</th>
            <th style={{ width: 220 }} className="text-muted py-2">
              Requirement
            </th>
            {(fieldReqCan.update || fieldReqCan.delete || fieldReqCan.auditView) && (
              <th style={{ width: 110 }} className="text-muted pe-2 py-2">
                Action
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="ps-2 py-2 text-dark fw-medium fs-13">
                {item.field_name || item.field || '—'}
              </td>
              <td className="py-2">
                {fieldReqCan.update ? (
                  <Form.Select
                    value={String(item.requirement || 'OPTIONAL').toUpperCase()}
                    onChange={(e) => handleUpdate(item.id, e.target.value)}
                    disabled={savingId === item.id}
                    size="sm"
                  >
                    {requirementOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Form.Select>
                ) : (
                  <AppBadge variant="secondary" size="sm">
                    {requirementLevels[String(item.requirement || '').toUpperCase()] ||
                      item.requirement ||
                      'OPTIONAL'}
                  </AppBadge>
                )}
              </td>
              {(fieldReqCan.update || fieldReqCan.delete || fieldReqCan.auditView) && (
                <td className="pe-2 py-2">
                  <div className="d-flex align-items-center gap-1">
                    {fieldReqCan.auditView && onGetHistory && (
                      <AppButton
                        variant="soft-secondary"
                        size="sm"
                        icon="solar:history-broken"
                        onClick={() => setHistoryTarget(item)}
                        title="View requirement history"
                      />
                    )}
                    {fieldReqCan.delete && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-minimalistic-broken"
                        onClick={() => setDeleteTarget(item)}
                        title="Delete requirement"
                      />
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}

          {fieldReqCan.create && (
            <tr>
              <td className="ps-2 py-2">
                <UniversalSearchableDropdown
                  options={availableFields}
                  value={newReq.field_name}
                  onChange={(e) =>
                    setNewReq((prev) => ({
                      ...prev,
                      field_name: e?.target ? e.target.value : e,
                    }))
                  }
                  placeholder="Select field..."
                  showIcon={false}
                  compact
                />
              </td>
              <td className="py-2">
                <Form.Select
                  value={newReq.requirement}
                  onChange={(e) =>
                    setNewReq((prev) => ({ ...prev, requirement: e.target.value }))
                  }
                  disabled={adding}
                  size="sm"
                >
                  {requirementOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Form.Select>
              </td>
              <td className="pe-2 py-2">
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  loading={adding}
                  onClick={handleAdd}
                  disabled={adding || !newReq.field_name}
                  title="Add requirement"
                />
              </td>
            </tr>
          )}
        </tbody>
      </Table>
    </div>
  );

  return (
    <>
      <Card className="border-0 shadow-sm mb-3" {...guideAnchor(guideId)}>
        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
          <h6 className="mb-0 fw-bold text-dark">{title}</h6>
          <AppBadge variant="info" size="sm">
            {items.length} configured
          </AppBadge>
        </CardHeader>
        <CardBody className="p-3">
          {!fieldReqCan.view ? (
            <AccessDeniedView featureName={FEATURE_KEYS.ASSET_FIELD_REQUIREMENT} />
          ) : Array.isArray(inheritedRequirements) ? (
            <Row className="g-3">
              <Col lg={5} md={12}>
                <div className="fw-semibold text-muted fs-13 mb-2">
                  Inherited From Category ({inheritedRequirements.length})
                </div>
                {inheritedRequirements.length === 0 ? (
                  <div className="text-muted fs-12 p-3 border rounded bg-light-subtle">
                    No category-level field requirements inherited.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <Table hover size="sm" className="mb-0 align-middle">
                      <thead className="bg-light">
                        <tr>
                          <th className="text-muted ps-2 py-2">Field Name</th>
                          <th className="text-muted py-2">Requirement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inheritedRequirements.map((item, idx) => (
                          <tr key={item.id || idx}>
                            <td className="ps-2 py-2 fs-13 fw-medium">
                              {item.field_name || item.field || '—'}
                            </td>
                            <td className="py-2">
                              <AppBadge variant="secondary" size="sm">
                                {requirementLevels[String(item.requirement || '').toUpperCase()] ||
                                  item.requirement ||
                                  'OPTIONAL'}
                              </AppBadge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </Col>
              <Col lg={7} md={12}>
                <div className="fw-semibold text-muted fs-13 mb-2">
                  Sub-Category Specific Requirements
                </div>
                {renderEditableTable()}
              </Col>
            </Row>
          ) : (
            renderEditableTable()
          )}
        </CardBody>
      </Card>

      <ActionConfirmModal
        show={Boolean(deleteTarget)}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this field requirement?"
        itemName={deleteTarget?.field_name || deleteTarget?.field || 'Field requirement'}
        submitting={deleting}
      />

      {historyTarget && onGetHistory && (
        <RecordHistoryModal
          show={Boolean(historyTarget)}
          onHide={() => setHistoryTarget(null)}
          fetchData={() => onGetHistory(ownerId, historyTarget.id)}
          modelName={`Field Requirement: ${historyTarget?.field_name || ''}`}
        />
      )}
    </>
  );
};

export default AssetFieldRequirementsCard;
