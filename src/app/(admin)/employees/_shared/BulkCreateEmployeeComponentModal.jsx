'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Table, Card, Badge, Nav } from 'react-bootstrap';
import {
  AppModal,
  AppButton,
  UniversalSearchableDropdown,
  IconifyIcon,
  formatCurrency,
  todayDhaka,
  useDropdownSource,
  parseDropdownOptions,
  getDropdownConfig,
} from '@/core';
import CompanyFilter from '@/components/ui/CompanyFilter';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';

/**
 * Shared Bulk Assign Modal (Batch multi-employee + Custom line-items modes)
 * used by Employee Benefits and Employee Deductions.
 */
export default function BulkCreateEmployeeComponentModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
  guideId,
  utilsApi,
  title,
  payloadKey,
  itemNoun,
  typeField,
  dropdownType,
  typeLabel,
  typePlaceholder,
  tabsGuideProps = {},
  typeGuideProps = {},
  effectiveFromGuideProps = {},
  amountGuideProps = {},
  employeesGuideProps = {},
}) {
  const [activeTab, setActiveTab] = useState('batch');
  const [batchForm, setBatchForm] = useState({
    [typeField]: '',
    effective_from: todayDhaka(),
    amount: '',
  });
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [customRows, setCustomRows] = useState([
    {
      id: 'row-1',
      employee: '',
      employeeLabel: '',
      [typeField]: '',
      effective_from: todayDhaka(),
      amount: '',
    },
  ]);
  const [validated, setValidated] = useState(false);

  const {
    options: employeeOptions,
    hasMore: hasMoreEmployees,
    nextUrl: nextEmployeeUrl,
    fetchOptions: fetchEmployeeOptions,
  } = useDropdownSource('employee', {
    utilsApi,
    companyId: preselectedCompany,
    enabled: Boolean(show && preselectedCompany),
  });

  const { options: typeOptions } = useDropdownSource(dropdownType, {
    utilsApi,
    companyId: preselectedCompany,
    enabled: Boolean(show && preselectedCompany),
  });

  // Checkbox list pagination & server search
  const [checkboxSearchResults, setCheckboxSearchResults] = useState(null);
  const [extraEmployees, setExtraEmployees] = useState([]);
  const [checkboxPage, setCheckboxPage] = useState(1);
  const [checkboxLoadingMore, setCheckboxLoadingMore] = useState(false);
  const [checkboxHasMore, setCheckboxHasMore] = useState(false);

  useEffect(() => {
    setCheckboxHasMore(Boolean(hasMoreEmployees));
  }, [hasMoreEmployees]);

  const toCheckboxItem = useCallback((emp) => {
    const raw = emp?.raw || emp;
    const idVal = String(raw?.employee_id || emp?.value || raw?.id || '');
    const name =
      [raw?.employee_first_name, raw?.employee_middle_name, raw?.employee_last_name]
        .filter(Boolean)
        .join(' ') ||
      raw?.employee_full_name ||
      emp?.label ||
      idVal;
    const meta = [raw?.employee_designation__title, raw?.employee_department__name]
      .filter(Boolean)
      .join(' • ');
    return {
      id: idVal,
      name: name.includes(`(${idVal})`) ? name : `${name} (${idVal})`,
      subtitle: meta,
      badgeText: idVal,
      raw,
    };
  }, []);

  const allLoadedEmployees = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const item of [...(employeeOptions || []), ...extraEmployees]) {
      const id = String(item?.value || item?.raw?.employee_id || '');
      if (id && !seen.has(id)) {
        seen.add(id);
        list.push(item);
      }
    }
    return list;
  }, [employeeOptions, extraEmployees]);

  const checkboxItems = useMemo(() => {
    let source = checkboxSearchResults || allLoadedEmployees;
    if (checkboxSearchResults && selectedEmployeeIds.length > 0) {
      const searchIds = new Set(source.map((e) => String(e?.value || e?.raw?.employee_id || e?.employee_id || e?.id)));
      const missingSelected = allLoadedEmployees.filter((e) => {
        const id = String(e?.value || e?.raw?.employee_id || '');
        return selectedEmployeeIds.includes(id) && !searchIds.has(id);
      });
      source = [...missingSelected, ...source];
    }
    return source.map(toCheckboxItem);
  }, [checkboxSearchResults, allLoadedEmployees, selectedEmployeeIds, toCheckboxItem]);

  const handleCheckboxLoadMore = async () => {
    if (checkboxLoadingMore || !checkboxHasMore || !preselectedCompany) return;
    setCheckboxLoadingMore(true);
    try {
      const nextPage = checkboxPage + 1;
      const empCfg = getDropdownConfig('employee') || {};
      const res = await utilsApi({
        employee: 'true',
        company_id: preselectedCompany,
        [empCfg.pageParam || 'employees_page']: nextPage,
      });
      const parsed = parseDropdownOptions(res, empCfg);
      setExtraEmployees((prev) => [...prev, ...parsed]);
      setCheckboxHasMore(Boolean(res?.employees?.next));
      setCheckboxPage(nextPage);
    } catch (err) {
      console.error('[BulkCreateEmployeeComponentModal] Failed to load more employees:', err);
    } finally {
      setCheckboxLoadingMore(false);
    }
  };

  const handleCheckboxSearch = async (searchTerm) => {
    const trimmed = searchTerm?.trim();
    if (!trimmed) {
      setCheckboxSearchResults(null);
      return;
    }
    if (!preselectedCompany) return;
    try {
      const empCfg = getDropdownConfig('employee') || {};
      const res = await utilsApi({
        employee: 'true',
        company_id: preselectedCompany,
        [empCfg.searchParam || 'employee_search']: trimmed,
        [empCfg.pageParam || 'employees_page']: 1,
      });
      setCheckboxSearchResults(parseDropdownOptions(res, empCfg));
    } catch (err) {
      console.error('[BulkCreateEmployeeComponentModal] Checkbox search error:', err);
    }
  };

  useEffect(() => {
    if (show) {
      const today = todayDhaka();
      setValidated(false);
      setBatchForm({
        [typeField]: '',
        effective_from: today,
        amount: '',
      });
      setSelectedEmployeeIds([]);
      setCheckboxSearchResults(null);
      setExtraEmployees([]);
      setCheckboxPage(1);
      setCustomRows([
        {
          id: 'row-1',
          employee: '',
          employeeLabel: '',
          [typeField]: '',
          effective_from: today,
          amount: '',
        },
      ]);
    }
  }, [show, typeField]);

  const handleAddRow = () => {
    setCustomRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        employee: '',
        employeeLabel: '',
        [typeField]: batchForm[typeField] || prev[prev.length - 1]?.[typeField] || '',
        effective_from: batchForm.effective_from || prev[prev.length - 1]?.effective_from || todayDhaka(),
        amount: batchForm.amount || '',
      },
    ]);
  };

  const handleRemoveRow = (id) => {
    setCustomRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.id !== id)));
  };

  const handleRowChange = (id, field, value, payload) => {
    setCustomRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, [field]: value };
        if (field === 'employee' && payload) {
          updated.employeeLabel = payload.label || payload.name || '';
        }
        return updated;
      })
    );
  };

  const payloadItems = useMemo(() => {
    if (activeTab === 'batch') {
      if (!batchForm[typeField] || !batchForm.effective_from || !(Number(batchForm.amount) > 0)) {
        return [];
      }
      return selectedEmployeeIds.map((empId) => ({
        employee: empId,
        [typeField]: Number(batchForm[typeField]),
        effective_from: batchForm.effective_from,
        amount: Number(batchForm.amount),
      }));
    }

    return customRows
      .filter((r) => r.employee && r[typeField] && r.effective_from && Number(r.amount) > 0)
      .map((r) => ({
        employee: r.employee,
        [typeField]: Number(r[typeField]),
        effective_from: r.effective_from,
        amount: Number(r.amount),
      }));
  }, [activeTab, batchForm, selectedEmployeeIds, customRows, typeField]);

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault();
    setValidated(true);
    if (payloadItems.length === 0) return;
    onSubmit({ [payloadKey]: payloadItems });
  };

  const totalValue = payloadItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  return (
    <AppModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title={title}
      size="xl"
      onSubmit={handleSubmit}
      submitLabel={`Bulk Create (${payloadItems.length})`}
      submitting={submitting}
      submitDisabled={payloadItems.length === 0 || submitting}
    >
      <div className="d-flex flex-column gap-3">
        {companies.length > 0 && (
          <CompanyFilter
            options={companies}
            value={preselectedCompany}
            onChange={() => {}}
            disabled
            placeholder="Selected Company"
          />
        )}

        <Nav {...tabsGuideProps} variant="pills" className="bg-body-tertiary p-1 rounded-3 nav-justified border">
          <Nav.Item>
            <Nav.Link
              active={activeTab === 'batch'}
              onClick={() => setActiveTab('batch')}
              className="py-2 cursor-pointer fw-semibold fs-13 d-flex align-items-center justify-content-center gap-2"
            >
              <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16" />
              Multi-Employee Batch Assign
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link
              active={activeTab === 'custom'}
              onClick={() => setActiveTab('custom')}
              className="py-2 cursor-pointer fw-semibold fs-13 d-flex align-items-center justify-content-center gap-2"
            >
              <IconifyIcon icon="solar:list-check-broken" className="fs-16" />
              Custom Line Items Table
            </Nav.Link>
          </Nav.Item>
        </Nav>

        {activeTab === 'batch' && (
          <Card className="border shadow-none mb-0">
            <Card.Body className="p-3">
              <Row className="g-3 mb-3">
                <Col md={4} {...typeGuideProps}>
                  <UniversalSearchableDropdown
                    label={typeLabel}
                    required
                    placeholder={typePlaceholder}
                    options={typeOptions}
                    value={batchForm[typeField]}
                    onChange={(e) =>
                      setBatchForm((prev) => ({ ...prev, [typeField]: e.target.value }))
                    }
                    showIcon={false}
                    disabled={submitting || !preselectedCompany}
                    isInvalid={validated && !batchForm[typeField]}
                  />
                  {validated && !batchForm[typeField] && (
                    <div className="text-danger fs-12 mt-1">{typeLabel} is required.</div>
                  )}
                </Col>

                <Col md={4} {...effectiveFromGuideProps}>
                  <Form.Group>
                    <Form.Label className="fw-medium">
                      Effective From <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="date"
                      value={batchForm.effective_from}
                      onChange={(e) =>
                        setBatchForm((prev) => ({ ...prev, effective_from: e.target.value }))
                      }
                      required
                      isInvalid={validated && !batchForm.effective_from}
                    />
                  </Form.Group>
                </Col>

                <Col md={4} {...amountGuideProps}>
                  <Form.Group>
                    <Form.Label className="fw-medium">
                      Amount (BDT) <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={batchForm.amount}
                      onChange={(e) =>
                        setBatchForm((prev) => ({ ...prev, amount: e.target.value }))
                      }
                      required
                      isInvalid={validated && (!batchForm.amount || Number(batchForm.amount) <= 0)}
                    />
                  </Form.Group>
                </Col>
              </Row>

              <Form.Label className="fw-semibold text-body-emphasis fs-13 mb-1">
                Select Target Employees <span className="text-danger">*</span>
                {selectedEmployeeIds.length > 0 && (
                  <Badge bg="primary" className="ms-2">
                    {selectedEmployeeIds.length} Selected
                  </Badge>
                )}
              </Form.Label>

              <div {...employeesGuideProps}>
                <SearchableCheckboxList
                  items={checkboxItems}
                  selectedIds={selectedEmployeeIds}
                  onToggle={(id) => {
                    const idStr = String(id);
                    setSelectedEmployeeIds((prev) =>
                      prev.some((x) => String(x) === idStr)
                        ? prev.filter((x) => String(x) !== idStr)
                        : [...prev, idStr]
                    );
                  }}
                  onSelectAll={(ids, selectAll) => {
                    if (selectAll) {
                      setSelectedEmployeeIds((prev) => {
                        const existing = new Set(prev.map(String));
                        return [...prev, ...ids.map(String).filter((id) => !existing.has(id))];
                      });
                    } else {
                      const removeSet = new Set(ids.map(String));
                      setSelectedEmployeeIds((prev) => prev.filter((x) => !removeSet.has(String(x))));
                    }
                  }}
                  onSearchChange={handleCheckboxSearch}
                  hasMore={checkboxHasMore}
                  onLoadMore={handleCheckboxLoadMore}
                  loadMoreLoading={checkboxLoadingMore}
                  placeholder="Search active employees by name, ID, or designation..."
                  searchPlaceholder="Search active employees by name, ID, or designation..."
                  maxHeight="320px"
                  dropdown={false}
                  showIdBadge={true}
                  disabled={submitting || !preselectedCompany}
                  emptyText={
                    !preselectedCompany
                      ? 'Select a company first to load active employees.'
                      : 'No active employees found.'
                  }
                />
              </div>

              {validated && selectedEmployeeIds.length === 0 && (
                <div className="text-danger fs-12 mt-1">Please select at least one employee.</div>
              )}
            </Card.Body>
          </Card>
        )}

        {activeTab === 'custom' && (
          <Card className="border shadow-none mb-0">
            <Card.Body className="p-2 p-sm-3">
              <div className="table-responsive" style={{ maxHeight: '360px' }}>
                <Table hover size="sm" className="align-middle mb-2">
                  <thead className="table-light">
                    <tr>
                      <th style={{ minWidth: '220px' }}>Employee *</th>
                      <th style={{ minWidth: '180px' }}>{typeLabel} *</th>
                      <th style={{ width: '150px' }}>Effective From *</th>
                      <th style={{ width: '130px' }}>Amount *</th>
                      <th style={{ width: '40px' }} className="text-center"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {customRows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <UniversalSearchableDropdown
                            placeholder="Select employee..."
                            options={employeeOptions}
                            fetchOptions={fetchEmployeeOptions}
                            value={row.employee}
                            initialLabel={row.employeeLabel}
                            onChange={(e, payload) => handleRowChange(row.id, 'employee', e.target.value, payload)}
                            showIcon={false}
                            size="sm"
                            isInvalid={validated && !row.employee}
                            hasMore={hasMoreEmployees}
                            nextUrl={nextEmployeeUrl}
                            disabled={!preselectedCompany}
                          />
                        </td>
                        <td>
                          <UniversalSearchableDropdown
                            placeholder={typePlaceholder}
                            options={typeOptions}
                            value={row[typeField]}
                            onChange={(e) => handleRowChange(row.id, typeField, e.target.value)}
                            showIcon={false}
                            size="sm"
                            isInvalid={validated && !row[typeField]}
                            disabled={!preselectedCompany}
                          />
                        </td>
                        <td>
                          <Form.Control
                            type="date"
                            size="sm"
                            value={row.effective_from}
                            onChange={(e) => handleRowChange(row.id, 'effective_from', e.target.value)}
                            isInvalid={validated && !row.effective_from}
                          />
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            size="sm"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={row.amount}
                            onChange={(e) => handleRowChange(row.id, 'amount', e.target.value)}
                            isInvalid={validated && (!row.amount || Number(row.amount) <= 0)}
                          />
                        </td>
                        <td className="text-center">
                          <AppButton
                            variant="ghost-danger"
                            size="sm"
                            className="p-1"
                            onClick={() => handleRemoveRow(row.id)}
                            disabled={customRows.length <= 1}
                          >
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                          </AppButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>

              <div className="d-flex justify-content-between align-items-center mt-2">
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  onClick={handleAddRow}
                  icon="solar:add-circle-broken"
                >
                  Add Another Row
                </AppButton>
                <span className="text-muted fs-12 font-monospace">
                  Total Valid Entries: <strong>{payloadItems.length}</strong>
                </span>
              </div>
            </Card.Body>
          </Card>
        )}

        {payloadItems.length > 0 && (
          <div className="alert alert-info py-2 px-3 fs-13 mb-0 d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:info-circle-broken" className="fs-18 text-info" />
              <span>
                Ready to assign <strong>{payloadItems.length}</strong> {itemNoun}
                {payloadItems.length === 1 ? '' : 's'}.
              </span>
            </div>
            <span className="fw-semibold font-monospace">Total: {formatCurrency(totalValue)}</span>
          </div>
        )}
      </div>
    </AppModal>
  );
}
