'use client';

import React, { useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { AppModal, IconifyIcon, TableView, formatDate, showToast } from '@/core';
import StatusBadge from '@/components/planning/StatusBadge';
import { templateApi } from '../../../utils/structureApi';
import { useTemplateItemsTableConfig } from '../hooks/useTemplateItemsTableConfig';

const TemplateDetailModal = ({ show, onHide, templateId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const { columns } = useTemplateItemsTableConfig();

  useEffect(() => {
    if (!show || !templateId) return;
    let alive = true;
    setLoading(true);
    templateApi
      .get(templateId)
      .then((res) => {
        if (alive) setData(res?.data || res);
      })
      .catch((err) => {
        if (!alive) return;
        showToast(err.message || 'Failed to fetch template details.', 'danger');
        onHide();
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [show, templateId, onHide]);

  const items = data?.items || data?.template_items || [];

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      loading={loading}
      loadingMessage="Loading template details…"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:copy-broken" className="fs-20" />
          Template Details
        </span>
      }
    >
      {data ? (
        <div className="px-1">
          <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom flex-wrap gap-2">
            <div>
              <h4 className="mb-1 text-dark fw-bold">{data.name}</h4>
              <div className="d-flex align-items-center gap-2 text-muted small">
                <span className="bg-light px-2 py-0.5 rounded fw-semibold">
                  {data.template_type_display || data.template_type}
                </span>
                <span>•</span>
                <span>{data.company_name}</span>
              </div>
            </div>
            <StatusBadge
              value={data.is_active ? 'active' : 'inactive'}
              status_display={data.is_active ? 'Active' : 'Inactive'}
            />
          </div>

          <Row className="g-3">
            <Col md={12}>
              <div className="p-3 bg-light rounded border border-light-subtle">
                <div className="text-muted small fw-semibold text-uppercase mb-1 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:document-text-broken" className="text-primary" />
                  Description
                </div>
                <div className="text-dark fs-14 fw-normal" style={{ whiteSpace: 'pre-wrap' }}>
                  {data.description || 'No description provided.'}
                </div>
              </div>
            </Col>

            <Col md={6}>
              <div className="p-3 bg-light rounded border border-light-subtle h-100">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:widget-broken" className="text-primary" />
                  Category Classification
                </div>
                <div>
                  <div className="fw-medium text-dark">{data.category_name || '—'}</div>
                  {data.category && <div className="text-muted small">ID: {data.category}</div>}
                </div>
              </div>
            </Col>

            <Col md={6}>
              <div className="p-3 bg-light rounded border border-light-subtle h-100">
                <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:clock-circle-broken" className="text-primary" />
                  Audit Logs
                </div>
                <div className="xs-text text-muted">
                  <div className="mb-1">Created By: {data.created_by || '—'}</div>
                  <div className="mb-1">
                    Created: {data.created_at ? formatDate(data.created_at) : '—'}
                  </div>
                  <div>Updated: {data.updated_at ? formatDate(data.updated_at) : '—'}</div>
                </div>
              </div>
            </Col>

            <Col md={12} className="pt-2">
              <div className="text-muted small fw-semibold text-uppercase mb-2 d-flex align-items-center gap-1">
                <IconifyIcon icon="solar:checklist-broken" className="text-primary" />
                Template Items ({items.length})
              </div>
              {items.length === 0 ? (
                <div className="p-3 border rounded text-center text-muted small bg-light bg-opacity-50">
                  No items in this template yet.
                </div>
              ) : (
                <div className="border rounded overflow-hidden">
                  <TableView
                    data={items}
                    columns={columns}
                    loading={false}
                    showSerial={true}
                    bordered={false}
                    emptyText="No items found."
                  />
                </div>
              )}
            </Col>
          </Row>
        </div>
      ) : (
        <div className="text-center py-5 text-muted">Failed to load details.</div>
      )}
    </AppModal>
  );
};

export default TemplateDetailModal;
