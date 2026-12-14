'use client';

import React from 'react';
import { Badge } from 'react-bootstrap';
import { AppButton, AppModal, IconifyIcon } from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';

const TemplateItemManagementModal = ({
  show,
  onHide,
  template,
  items = [],
  loading = false,
  can,
  onAddItem,
  onDeleteItem,
}) => (
  <AppModal
    show={show}
    onHide={onHide}
    size="lg"
    showSubmit={false}
    cancelLabel="Close"
    loading={loading}
    loadingMessage="Loading template items…"
    title={
      <span className="d-inline-flex align-items-center gap-2">
        <IconifyIcon icon="solar:folder-open-broken" className="fs-20" />
        Manage Template Items — {template?.name}
      </span>
    }
  >
    <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
      <div>
        <span className="text-muted small">Template: </span>
        <span className="fw-semibold text-dark">{template?.name}</span>
      </div>
      {can?.update && (
        <AppButton
          variant="soft-primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={onAddItem}
        >
          Add Template Item
        </AppButton>
      )}
    </div>

    {items.length === 0 ? (
      <InfoAlert variant="info" className="mb-0">
        No items added yet. Click &quot;Add Template Item&quot; to begin building the template
        hierarchy tree.
      </InfoAlert>
    ) : (
      <div
        className="d-flex flex-column gap-2"
        style={{ maxHeight: '450px', overflowY: 'auto' }}
      >
        {items.map((it) => (
          <div
            key={it.id}
            className="d-flex align-items-center justify-content-between border rounded p-2 bg-light bg-opacity-50 hover-shadow transition-all"
          >
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {it.wbs_code && (
                <span className="font-monospace text-primary bg-primary bg-opacity-10 px-1.5 py-0.5 rounded small fw-bold">
                  {it.wbs_code}
                </span>
              )}
              <span className="fw-semibold text-dark fs-13">{it.name}</span>
              <Badge bg="light" className="text-muted border px-2 py-1">
                {it.item_type}
              </Badge>
              {it.default_duration_days != null && (
                <span className="text-muted small d-flex align-items-center gap-0.5">
                  <IconifyIcon icon="solar:clock-circle-broken" />
                  {it.default_duration_days} days
                </span>
              )}
            </div>
            {can?.update && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:trash-bin-trash-broken"
                title="Delete Item"
                onClick={() => onDeleteItem(it)}
              />
            )}
          </div>
        ))}
      </div>
    )}
  </AppModal>
);

export default TemplateItemManagementModal;
