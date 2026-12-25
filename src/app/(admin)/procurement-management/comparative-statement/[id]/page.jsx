'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  AppModal,
  CrudDetailsPage,
  CrudModal,
  DocumentTotalsCard,
  IconifyIcon,
  RHFDropdown,
  RHFTextarea,
  formatAmount,
  guideAnchor,
  handleFormError,
  openPdfPreview,
  showToast,
  sumMoney,
  useModal,
  zodResolver,
} from '@/core';
import { COMPARATIVE_STATEMENT_CONFIG } from '../config/module.config';
import {
  COMPARATIVE_STATEMENT_DETAIL_CONFIG,
  buildCsSections,
  getCsPoList,
} from '../config/detail.config';
import {
  AWARD_ALL_DEFAULTS,
  AWARD_ALL_SCHEMA,
  AWARD_LINE_DEFAULTS,
  AWARD_LINE_SCHEMA,
  toAwardAllPayload,
} from '../config/form.config';
import {
  COMPARATIVE_STATEMENT_EXPORT_PATH,
  comparativeStatementApi,
} from '../utils/comparativeStatementApi';
import ComparisonGridTable from '../components/ComparisonGridTable';

const CodeLink = ({ href, children, title }) => {
  if (!href) {
    return (
      <span className="font-monospace text-dark fw-semibold">
        {children || '—'}
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
      title={title}
    >
      {children || '—'}
    </a>
  );
};

export default function ComparativeStatementDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const [showSummary, setShowSummary] = useState(false);
  const [showPoModal, setShowPoModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeAwardLine, setActiveAwardLine] = useState(null);

  const awardAllModal = useModal();
  const awardLineModal = useModal();

  const awardAllForm = useForm({
    resolver: zodResolver(AWARD_ALL_SCHEMA),
    defaultValues: AWARD_ALL_DEFAULTS,
  });

  const awardLineForm = useForm({
    resolver: zodResolver(AWARD_LINE_SCHEMA),
    defaultValues: AWARD_LINE_DEFAULTS,
  });

  const setAwardLineNotes = useCallback(
    (notes = '') => {
      awardLineForm.setValue('award_notes', notes || '');
    },
    [awardLineForm]
  );

  useEffect(() => {
    if (awardAllModal.open) {
      awardAllForm.reset({ ...AWARD_ALL_DEFAULTS });
    }
  }, [awardAllModal.open, awardAllForm]);

  const detailConfig = useMemo(
    () => ({
      ...COMPARATIVE_STATEMENT_DETAIL_CONFIG,
      sections: buildCsSections({ onOpenPoModal: () => setShowPoModal(true) }),
    }),
    []
  );

  const invalidateList = useCallback(() => {
    if (COMPARATIVE_STATEMENT_CONFIG.queryKey) {
      queryClient.invalidateQueries({
        queryKey: [COMPARATIVE_STATEMENT_CONFIG.queryKey],
      });
    }
  }, [queryClient]);

  const handleExportPdf = useCallback(() => {
    try {
      openPdfPreview({
        path: COMPARATIVE_STATEMENT_EXPORT_PATH,
        query: `comparison_id=${id}`,
      });
    } catch (err) {
      showToast(err?.message || 'Failed to export Comparative Statement PDF.', 'danger');
    }
  }, [id]);

  return (
    <CrudDetailsPage
      config={COMPARATIVE_STATEMENT_CONFIG}
      detailsConfig={detailConfig}
      api={comparativeStatementApi}
      title={(rec) => rec?.comparison_no || 'Comparative Statement'}
      subtitle="Procurement Management"
      onSignatorySuccess={invalidateList}
      customHandlers={{
        export: handleExportPdf,
        re_draft: async () => {
          try {
            const res = await comparativeStatementApi.reDraft(id);
            showToast(
              res?.message || 'Comparative Statement returned to DRAFT.',
              'success'
            );
            invalidateList();
            return res;
          } catch (err) {
            handleFormError(err, null, 'Failed to re-draft Comparative Statement.');
            throw err;
          }
        },
      }}
      afterSections={({ record, can }) => {
        if (!record) return null;
        return (
          <>
            <Row className="g-3 mb-3">
              <Col xs={12}>
                <Card className="border shadow-none">
                  <CardBody className="p-3">
                    <div className="d-flex flex-wrap gap-4 align-items-center fs-13">
                      <div>
                        <span className="text-muted me-2">
                          Compared Quotations:
                        </span>
                        <Badge
                          bg="light"
                          text="dark"
                          className="border px-2.5 py-1.5 fw-semibold fs-12"
                        >
                          {record.compared_quotations_count ?? 0}
                        </Badge>
                      </div>
                      <div>
                        <span className="text-muted me-2">Awards:</span>
                        <Badge
                          bg="success-subtle"
                          className="text-success border border-success-subtle px-2.5 py-1.5 fw-semibold fs-12"
                        >
                          {record.awards_count ?? 0}
                        </Badge>
                      </div>
                      <div>
                        <span className="text-muted me-2">Unawarded:</span>
                        <Badge
                          bg="warning-subtle"
                          className="text-warning border border-warning-subtle px-2.5 py-1.5 fw-semibold fs-12"
                        >
                          {record.unawarded_count ?? 0}
                        </Badge>
                      </div>
                    </div>

                    {record.supplier_summary &&
                      record.supplier_summary.length > 0 && (
                        <div className="mt-3 pt-3 border-top">
                          <small
                            className="d-block text-muted mb-2 text-uppercase fw-bold"
                            style={{
                              fontSize: '0.7rem',
                              letterSpacing: '0.06em',
                            }}
                          >
                            {`Awarded ${
                              record.supplier_summary.length === 1
                                ? 'Supplier'
                                : 'Suppliers'
                            } Summary`}
                          </small>
                          <div className="d-flex flex-wrap gap-2">
                            {record.supplier_summary.map((summary) => (
                              <div
                                key={summary.supplier_id}
                                className="d-flex align-items-center bg-white border border-light-subtle rounded-pill p-1 ps-2 pe-1 shadow-sm gap-2"
                              >
                                <span
                                  className="d-flex align-items-center justify-content-center bg-success-subtle text-success rounded-circle"
                                  style={{
                                    width: '24px',
                                    height: '24px',
                                    minWidth: '24px',
                                  }}
                                >
                                  <IconifyIcon
                                    icon="solar:cup-first-bold-duotone"
                                    className="fs-14"
                                  />
                                </span>
                                <span
                                  className="fw-semibold text-dark fs-13 text-truncate"
                                  style={{ maxWidth: '180px' }}
                                  title={summary.supplier_name}
                                >
                                  {summary.supplier_name}
                                </span>
                                <Badge
                                  bg="light"
                                  text="dark"
                                  className="border font-monospace fs-10 px-2 py-1 rounded-pill"
                                >
                                  {summary.total_awarded_lines}{' '}
                                  {summary.total_awarded_lines === 1
                                    ? 'item'
                                    : 'items'}
                                </Badge>
                                {(summary.purchase_order_no ||
                                  summary.po_no ||
                                  summary.purchase_order) && (
                                  <Badge
                                    bg="info-subtle"
                                    className="text-info border border-info-subtle font-monospace fs-10 px-2 py-1 rounded-pill"
                                  >
                                    PO:{' '}
                                    {summary.purchase_order_no ||
                                      summary.po_no ||
                                      summary.purchase_order}
                                  </Badge>
                                )}
                                <Badge
                                  bg="success-subtle"
                                  className="text-success font-monospace fs-12 px-3 py-1.5 border border-success-subtle rounded-pill fw-bold"
                                >
                                  {formatAmount(summary.awarded_grand_total)}
                                </Badge>
                              </div>
                            ))}
                          </div>
                          <div className="mt-3">
                            <DocumentTotalsCard
                              compact
                              decimals={2}
                              subtotalLabel="Awarded Suppliers Total"
                              totalLabel="Total Awarded Value"
                              totals={{
                                subtotal: sumMoney(
                                  record.supplier_summary,
                                  2,
                                  (s) => s?.awarded_grand_total ?? 0
                                ),
                                grandTotal: sumMoney(
                                  record.supplier_summary,
                                  2,
                                  (s) => s?.awarded_grand_total ?? 0
                                ),
                              }}
                            />
                          </div>
                        </div>
                      )}
                  </CardBody>
                </Card>
              </Col>

              {record.compared_quotations_info?.length > 0 && (
                <Col xs={12}>
                  <div
                    className={`d-flex justify-content-between align-items-center ${
                      showSummary ? 'mb-3' : 'mb-2'
                    }`}
                  >
                    {showSummary ? (
                      <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon
                          icon="solar:users-group-two-rounded-broken"
                          className="text-primary fs-20"
                        />
                        Compared Quotations Summary
                      </h5>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => setShowSummary((prev) => !prev)}
                      className="btn btn-link text-decoration-none text-muted p-0 d-flex align-items-center gap-1 hover-primary transition-all fs-13 shadow-none border-0"
                      aria-expanded={showSummary}
                    >
                      <IconifyIcon
                        icon={
                          showSummary
                            ? 'solar:eye-closed-broken'
                            : 'solar:eye-broken'
                        }
                        className="fs-16"
                      />
                      {showSummary ? 'Hide Summary' : 'Show Summary'}
                    </button>
                  </div>
                  {showSummary && (
                    <Row className="g-3">
                      {record.compared_quotations_info.map((q, idx) => {
                        const colSize =
                          record.compared_quotations_info.length === 1
                            ? 12
                            : record.compared_quotations_info.length === 2
                            ? 6
                            : 4;
                        const colors = ['primary', 'success', 'info', 'purple'];
                        const variant = colors[idx % colors.length];
                        return (
                          <Col key={q.id} xs={12} sm={6} lg={colSize}>
                            <Card
                              className="shadow-sm h-100 bg-white rounded-3"
                              style={{
                                border: '1px solid var(--bs-border-color)',
                                borderLeft: `4px solid var(--bs-${variant})`,
                              }}
                            >
                              <CardBody className="p-3 d-flex justify-content-between align-items-center">
                                <div className="flex-grow-1 min-w-0 me-2">
                                  <span
                                    className="text-muted fs-11 text-uppercase fw-semibold d-block text-truncate mb-1"
                                    title={q.supplier_name}
                                  >
                                    {q.supplier_name}
                                  </span>
                                  <h3 className="fw-bold text-dark mb-1 fs-22 font-monospace">
                                    {formatAmount(q.grand_total)}
                                  </h3>
                                </div>
                                <div
                                  className={`avatar-md bg-${variant}-subtle text-${variant} rounded-3 d-flex align-items-center justify-content-center`}
                                  style={{
                                    width: '42px',
                                    height: '42px',
                                    minWidth: '42px',
                                  }}
                                >
                                  <IconifyIcon
                                    icon="solar:bill-list-bold-duotone"
                                    className="fs-22"
                                  />
                                </div>
                              </CardBody>
                            </Card>
                          </Col>
                        );
                      })}
                    </Row>
                  )}
                </Col>
              )}

              <Col xs={12} {...guideAnchor('comparative-statement/detail.grid')}>
                <Card className="border shadow-none">
                  <CardBody className="p-3">
                    <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                      <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon
                          icon="solar:list-arrow-down-broken"
                          className="text-primary fs-20"
                        />
                        Comparison Grid
                      </h5>
                      <div className="d-flex align-items-center gap-3 flex-wrap">
                        {record?.comparison_status === 'DRAFT' &&
                          can?.update && (
                            <AppButton
                              variant="primary"
                              size="sm"
                              icon="solar:cup-first-broken"
                              onClick={awardAllModal.show}
                              disabled={!record.compared_quotations_info?.length}
                            >
                              Award All Items
                            </AppButton>
                          )}
                      </div>
                    </div>

                    <ComparisonGridTable
                      record={record}
                      can={can}
                      setActiveAwardLine={setActiveAwardLine}
                      setAwardLineNotes={setAwardLineNotes}
                      awardLineModal={awardLineModal}
                    />
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </>
        );
      }}
      extraModals={({ record, reload }) => {
        const awardAllOptions = (record?.compared_quotations_info || []).map(
          (q) => ({
            value: String(q.id),
            label: `${q.supplier_name} (${q.quotation_no})`,
          })
        );
        const poList = getCsPoList(record);

        return (
          <>
            <CrudModal
              show={awardAllModal.open}
              onHide={awardAllModal.hide}
              title={
                <span className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:cup-first-broken" />
                  Award All Items to Supplier
                </span>
              }
              size="md"
              form={awardAllForm}
              submitting={submitting}
              submitLabel="Award All Items"
              onSubmit={async (values) => {
                setSubmitting(true);
                try {
                  const res = await comparativeStatementApi.awardAllToSupplier(
                    id,
                    toAwardAllPayload(values)
                  );
                  showToast(
                    res?.message || 'All lines awarded successfully.',
                    'success'
                  );
                  awardAllModal.hide();
                  invalidateList();
                  await reload();
                } catch (err) {
                  handleFormError(err, awardAllForm, 'Failed to award all lines.');
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              <Row className="g-3">
                <Col md={12}>
                  <RHFDropdown
                    name="supplier_quotation_id"
                    options={awardAllOptions}
                    label="Select Supplier Quotation"
                    placeholder="Select Supplier Quotation..."
                    required
                    disabled={submitting}
                  />
                </Col>
                <Col md={12}>
                  <RHFTextarea
                    name="award_notes"
                    label="Award Notes"
                    rows={3}
                    placeholder="Enter award reasons/notes..."
                    disabled={submitting}
                  />
                </Col>
              </Row>
            </CrudModal>

            <CrudModal
              show={awardLineModal.open}
              onHide={awardLineModal.hide}
              title={
                <span className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:cup-first-broken" />
                  Award Line Item
                </span>
              }
              size="md"
              form={awardLineForm}
              submitting={submitting}
              submitLabel="Award Line"
              onSubmit={async (values) => {
                if (!activeAwardLine) return;
                setSubmitting(true);
                try {
                  const res = await comparativeStatementApi.awardLine(id, {
                    rfq_line_item_id: activeAwardLine.rfq_line_item_id,
                    supplier_quotation_line_id:
                      activeAwardLine.supplier_quotation_line_id,
                    award_notes: values.award_notes || '',
                  });
                  showToast(
                    res?.message || 'Line item awarded successfully.',
                    'success'
                  );
                  awardLineModal.hide();
                  setActiveAwardLine(null);
                  awardLineForm.reset({ ...AWARD_LINE_DEFAULTS });
                  invalidateList();
                  await reload();
                } catch (err) {
                  handleFormError(err, awardLineForm, 'Failed to award line item.');
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {activeAwardLine && (
                <Row className="g-3">
                  <Col md={12}>
                    <span className="text-muted d-block small">
                      Line Item Name
                    </span>
                    <span className="text-dark fw-semibold fs-14">
                      {activeAwardLine.item_name}
                    </span>
                  </Col>
                  <Col md={12}>
                    <span className="text-muted d-block small">
                      Award To Supplier
                    </span>
                    <span className="text-dark fw-semibold fs-14">
                      {activeAwardLine.supplier_name}
                    </span>
                    {activeAwardLine.quotation_no && (
                      <small className="text-muted d-block font-monospace fs-11 mt-0.5">
                        Quote: {activeAwardLine.quotation_no}
                      </small>
                    )}
                  </Col>
                  <Col md={12}>
                    <RHFTextarea
                      name="award_notes"
                      label="Award Notes"
                      rows={3}
                      placeholder="Enter award notes..."
                      disabled={submitting}
                    />
                  </Col>
                </Row>
              )}
            </CrudModal>

            <AppModal
              show={showPoModal}
              onHide={() => setShowPoModal(false)}
              title={
                <span className="d-flex align-items-center gap-2">
                  <IconifyIcon
                    icon="solar:bill-list-broken"
                    className="fs-18"
                  />
                  Purchase Orders
                </span>
              }
              showFooter={false}
              size="md"
            >
              {poList.length > 0 ? (
                <ol className="mb-0 ps-3">
                  {poList.map((item, index) => {
                    const itemPoId = item?.po || item?.id || item?.value;
                    const itemPoNo =
                      item?.po_no ||
                      item?.purchase_order_no ||
                      item?.label ||
                      `PO ${index + 1}`;
                    return (
                      <li key={itemPoId || itemPoNo || index} className="mb-2 ps-1">
                        <CodeLink
                          href={
                            itemPoId
                              ? `/procurement-management/purchase-order/${itemPoId}`
                              : ''
                          }
                          title="Click to view Purchase Order Details"
                        >
                          {itemPoNo}
                        </CodeLink>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <span className="text-muted">No purchase orders found.</span>
              )}
            </AppModal>
          </>
        );
      }}
    />
  );
}
