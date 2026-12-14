'use client';

import React, { useEffect, useMemo } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Alert, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  showToast,
  zodResolver,
} from '@/core';
import { ADDRESS_TYPES, CUSTOMER_TYPES } from '../utils/helper';
import { customersCrudApi } from '../utils/customerApi';
import {
  CUSTOMER_SCHEMA,
  EMPTY_CUSTOMER_ADDRESS,
  EMPTY_CUSTOMER_CONTACT,
  getCustomerDefaults,
  toCustomerPayload,
} from '../config/form.config';

const SectionHeading = ({ title, icon }) => (
  <Col xs={12}>
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 mt-2">
      <IconifyIcon icon={icon} className="text-primary fs-18" />
      <h6 className="text-primary mb-0 fw-bold">{title}</h6>
    </div>
  </Col>
);

const FieldCol = ({ label, required, md = 4, error, children }) => (
  <Col md={md}>
    <Form.Group>
      <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
        {label} {required && <span className="text-danger">*</span>}
      </Form.Label>
      {children}
      {error && <div className="text-danger fs-12 mt-1">{error}</div>}
    </Form.Group>
  </Col>
);

const mapOpts = (rows, valueKey, labelKey) =>
  (rows || []).map((r) => ({
    value: String(r[valueKey]),
    label: typeof labelKey === 'function' ? labelKey(r) : r[labelKey],
  }));

const CustomerModal = ({
  show = false,
  onHide = () => {},
  company = '',
  companyId = '',
  customer = null,
  record = null,
  recordId = null,
  onSaved = null,
  onSubmit = null,
  onSuccess = null,
  submitting = false,
  guideId,
}) => {
  const activeCustomer = customer || record || null;
  const resolvedId = activeCustomer?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const propCompanyId = companyId || company || activeCustomer?.company || '';

  const form = useForm({
    resolver: zodResolver(CUSTOMER_SCHEMA),
    defaultValues: { ...getCustomerDefaults(null), _company: String(propCompanyId || '') },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const watchedCompany = useWatch({ control, name: '_company' }) || '';
  const resolvedCompanyId = propCompanyId || watchedCompany || '';
  const customerType = useWatch({ control, name: 'customer_type' }) || 'COMPANY';
  const vdsApplicable = Boolean(useWatch({ control, name: 'vds_applicable' }));
  const aitApplicable = Boolean(useWatch({ control, name: 'ait_applicable' }));

  const contactsArray = useFieldArray({ control, name: 'contacts' });
  const addressesArray = useFieldArray({ control, name: 'addresses' });
  const watchedContacts = useWatch({ control, name: 'contacts' }) || [];
  const watchedAddresses = useWatch({ control, name: 'addresses' }) || [];

  const { data: lookupRes, isFetching: loadingLookups } = useQuery({
    queryKey: ['customer-modal-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => customersCrudApi.getLookups(resolvedCompanyId),
  });

  const needsDetailFetch = Boolean(
    isEdit &&
      (!Array.isArray(activeCustomer?.contacts) ||
        !Array.isArray(activeCustomer?.addresses))
  );

  const { data: fetchedDetail, isFetching: loadingDetail } = useQuery({
    queryKey: ['customer-modal-detail', resolvedId],
    enabled: Boolean(show && needsDetailFetch),
    staleTime: 0,
    queryFn: () => customersCrudApi.getById(resolvedId),
  });

  const resolvedDetail = needsDetailFetch
    ? fetchedDetail
    : activeCustomer;

  useEffect(() => {
    if (!show) return;
    if (isEdit) {
      if (resolvedDetail && Array.isArray(resolvedDetail.contacts)) {
        reset({
          ...getCustomerDefaults(resolvedDetail),
          _company: String(resolvedDetail.company || propCompanyId || ''),
        });
      }
    } else {
      reset({ ...getCustomerDefaults(null), _company: String(propCompanyId || '') });
    }
  }, [show, isEdit, resolvedDetail, propCompanyId, reset]);

  const lookups = useMemo(() => lookupRes?.data || {}, [lookupRes]);

  const options = useMemo(
    () => ({
      groups: mapOpts(
        lookups.customer_groups,
        'id',
        (g) => `${g.name} (${g.code})`
      ),
      terms: mapOpts(
        lookups.payment_terms,
        'id',
        (t) => `${t.name} — ${t.due_days} days`
      ),
      taxes: mapOpts(
        lookups.tax_codes,
        'id',
        (t) => `${t.code} (${Number(t.rate)}%)`
      ),
      currencies: mapOpts(lookups.currencies, 'id', 'code'),
      accounts: mapOpts(
        lookups.accounts,
        'id',
        (a) => `${a.code} - ${a.name}`
      ),
      projects: mapOpts(
        lookups.projects,
        'project_code',
        (p) => `${p.project_code} — ${p.project_name}`
      ),
      salespeople: mapOpts(
        lookups.salespeople,
        'employee_id',
        'employee_full_name'
      ),
      sisters: mapOpts(lookups.sister_companies, 'id', 'company_name'),
    }),
    [lookups]
  );

  const handleValidSubmit = async (values) => {
    if (!resolvedCompanyId) {
      showToast('Select a company first.', 'warning');
      return;
    }
    const payload = toCustomerPayload(values, resolvedCompanyId);
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }
    if (isEdit) {
      await customersCrudApi.update(resolvedId, payload);
      showToast('Customer updated.', 'success');
    } else {
      await customersCrudApi.create(payload);
      showToast('Customer created.', 'success');
    }
    onSaved?.();
    onSuccess?.();
    onHide?.();
  };

  const busy = Boolean(submitting || isSubmitting);
  const loading = Boolean(loadingLookups || loadingDetail);

  const renderDropdown = (name, list, placeholder, extraOnChange) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={list}
          value={field.value ? String(field.value) : ''}
          onChange={(val) => {
            const next = val ? String(val) : '';
            field.onChange(next);
            extraOnChange?.(next);
          }}
          placeholder={placeholder}
          showIcon={false}
          isInvalid={Boolean(errors?.[name])}
        />
      )}
    />
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        isEdit
          ? `Edit Customer — ${activeCustomer?.customer_name || ''}`
          : 'Add Customer'
      }
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      submitDisabled={loading}
      submitLabel={isEdit ? 'Save Changes' : 'Create Customer'}
      guideId={
        guideId || (isEdit ? 'customers/detail.edit' : 'customers.create')
      }
    >
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading customer…
        </div>
      ) : (
        <Row className="g-3">
          {!isEdit && !propCompanyId && (
            <RHFCompanyField
              name="_company"
              col={12}
              utilsApi={customersCrudApi.getUtils}
              resetFieldsOnChange={[
                'customer_group',
                'payment_term',
                'currency',
                'salesperson',
                'ar_account',
                'default_tax_code',
                'intercompany_company',
              ]}
              required
              disabled={busy}
            />
          )}
          <SectionHeading title="Profile" icon="solar:user-id-broken" />
          <Col md={6}>
            <RHFTextInput
              name="customer_name"
              label="Customer Name"
              required
            />
          </Col>
          <Col md={6}>
            <RHFTextInput name="trade_name" label="Trade Name" />
          </Col>

          <FieldCol label="Type" required error={errors.customer_type?.message}>
            {renderDropdown('customer_type', CUSTOMER_TYPES, 'Select type')}
          </FieldCol>

          {customerType === 'INTERCOMPANY' && (
            <FieldCol
              label="Sister Company"
              required
              error={errors.intercompany_company?.message}
            >
              {renderDropdown(
                'intercompany_company',
                options.sisters,
                'Select sister company'
              )}
            </FieldCol>
          )}

          <FieldCol label="Customer Group">
            {renderDropdown('customer_group', options.groups, 'No group')}
          </FieldCol>

          <Col md={4}>
            <RHFTextInput name="contact_no" label="Phone" />
          </Col>
          <Col md={4}>
            <RHFTextInput name="email" label="Email" type="email" />
          </Col>
          <Col md={4}>
            <RHFTextInput name="website" label="Website" />
          </Col>

          <SectionHeading
            title="Commercial & Credit"
            icon="solar:card-2-broken"
          />
          <FieldCol label="Payment Term">
            {renderDropdown(
              'payment_term',
              options.terms,
              'From group / due on invoice'
            )}
          </FieldCol>
          <FieldCol label="Billing Currency">
            {renderDropdown(
              'currency',
              options.currencies,
              'Company base currency'
            )}
          </FieldCol>
          <FieldCol label="Salesperson">
            {renderDropdown('salesperson', options.salespeople, 'Unassigned')}
          </FieldCol>

          <Col md={4}>
            <RHFNumberInput
              name="credit_limit"
              label="Credit Limit"
              min="0"
              step="0.01"
              helperText="0 means cash / advance only."
            />
          </Col>

          <FieldCol label="Receivable Account Override">
            {renderDropdown(
              'ar_account',
              options.accounts,
              'Group / configured AR'
            )}
          </FieldCol>

          <Col md={4} className="d-flex align-items-center pt-3">
            <RHFSwitch name="is_active" label="Active" />
          </Col>

          <SectionHeading title="Tax" icon="solar:bill-check-broken" />
          <Col md={4}>
            <RHFTextInput name="bin_no" label="BIN (VAT Reg.)" />
          </Col>
          <Col md={4}>
            <RHFTextInput name="tin_no" label="TIN" />
          </Col>
          <Col md={4}>
            <RHFTextInput name="trade_license_no" label="Trade License" />
          </Col>
          <FieldCol label="Default Output VAT">
            {renderDropdown(
              'default_tax_code',
              options.taxes,
              'No default'
            )}
          </FieldCol>
          <FieldCol label="Withholding by Customer" md={8}>
            <div className="d-flex gap-4 pt-1">
              <Form.Check
                type="checkbox"
                id="customer-vds"
                label="Deducts VAT at source (VDS)"
                checked={vdsApplicable}
                onChange={(e) =>
                  setValue('vds_applicable', e.target.checked, {
                    shouldDirty: true,
                  })
                }
              />
              <Form.Check
                type="checkbox"
                id="customer-ait"
                label="Deducts AIT"
                checked={aitApplicable}
                onChange={(e) =>
                  setValue('ait_applicable', e.target.checked, {
                    shouldDirty: true,
                  })
                }
              />
            </div>
          </FieldCol>

          <SectionHeading title="Contacts" icon="solar:phone-calling-broken" />
          <Col xs={12}>
            {errors.contacts?.message && (
              <Alert variant="danger" className="py-1 px-2 fs-12">
                {errors.contacts.message}
              </Alert>
            )}
            <ChildArrayTable
              rows={contactsArray.fields}
              emptyText="No contacts yet"
              addLabel="Add Contact"
              onAdd={() =>
                contactsArray.append({
                  ...EMPTY_CUSTOMER_CONTACT,
                  is_primary: contactsArray.fields.length === 0,
                })
              }
              onRemove={(i) => contactsArray.remove(i)}
              headers={['Name *', 'Designation', 'Phone', 'Email', 'Primary']}
              renderRow={(_row, i) => (
                <>
                  <td>
                    <Controller
                      control={control}
                      name={`contacts.${i}.name`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value)}
                          isInvalid={Boolean(errors?.contacts?.[i]?.name)}
                        />
                      )}
                    />
                  </td>
                  <td>
                    <Controller
                      control={control}
                      name={`contacts.${i}.designation`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                      )}
                    />
                  </td>
                  <td>
                    <Controller
                      control={control}
                      name={`contacts.${i}.phone`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                      )}
                    />
                  </td>
                  <td>
                    <Controller
                      control={control}
                      name={`contacts.${i}.email`}
                      render={({ field }) => (
                        <Form.Control
                          size="sm"
                          value={field.value ?? ''}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                      )}
                    />
                  </td>
                  <td className="text-center">
                    <Form.Check
                      type="radio"
                      name="primary-contact"
                      checked={Boolean(watchedContacts[i]?.is_primary)}
                      onChange={() => {
                        watchedContacts.forEach((_, idx) => {
                          setValue(`contacts.${idx}.is_primary`, idx === i, {
                            shouldDirty: true,
                          });
                        });
                      }}
                    />
                  </td>
                </>
              )}
            />
          </Col>

          <SectionHeading
            title="Addresses & Delivery Sites"
            icon="solar:map-point-broken"
          />
          <Col xs={12}>
            <ChildArrayTable
              rows={addressesArray.fields}
              emptyText="No addresses yet"
              addLabel="Add Address"
              onAdd={() => addressesArray.append({ ...EMPTY_CUSTOMER_ADDRESS })}
              onRemove={(i) => addressesArray.remove(i)}
              headers={[
                'Type',
                'Label',
                'Address *',
                'City',
                'Project (site)',
                'Contact',
                'Default',
              ]}
              renderRow={(_row, i) => {
                const currentAddr = watchedAddresses[i] || {};
                return (
                  <>
                    <td style={{ minWidth: 130 }}>
                      <Controller
                        control={control}
                        name={`addresses.${i}.address_type`}
                        render={({ field }) => (
                          <UniversalSearchableDropdown
                            options={ADDRESS_TYPES}
                            value={field.value || 'BILLING'}
                            onChange={(val) => field.onChange(val || 'BILLING')}
                            showIcon={false}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`addresses.${i}.label`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        )}
                      />
                    </td>
                    <td style={{ minWidth: 200 }}>
                      <Controller
                        control={control}
                        name={`addresses.${i}.address_line`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                            isInvalid={Boolean(
                              errors?.addresses?.[i]?.address_line
                            )}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`addresses.${i}.city`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        )}
                      />
                    </td>
                    <td style={{ minWidth: 180 }}>
                      <Controller
                        control={control}
                        name={`addresses.${i}.project`}
                        render={({ field }) => (
                          <UniversalSearchableDropdown
                            options={options.projects}
                            value={field.value ? String(field.value) : ''}
                            onChange={(val) =>
                              field.onChange(val ? String(val) : '')
                            }
                            placeholder="—"
                            showIcon={false}
                            disabled={currentAddr.address_type !== 'SITE'}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`addresses.${i}.contact_person`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            placeholder="Name / phone"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        )}
                      />
                    </td>
                    <td className="text-center">
                      <Form.Check
                        type="checkbox"
                        checked={Boolean(currentAddr.is_default)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          watchedAddresses.forEach((addr, idx) => {
                            if (idx === i) {
                              setValue(`addresses.${idx}.is_default`, checked);
                            } else if (
                              checked &&
                              addr?.address_type === currentAddr.address_type
                            ) {
                              setValue(`addresses.${idx}.is_default`, false);
                            }
                          });
                        }}
                      />
                    </td>
                  </>
                );
              }}
            />
          </Col>

          <Col md={12}>
            <RHFTextarea name="notes" label="Notes" rows={2} />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
};

const ChildArrayTable = ({
  rows,
  headers,
  renderRow,
  onAdd,
  onRemove,
  addLabel,
  emptyText,
}) => (
  <>
    {rows.length === 0 ? (
      <div className="border border-dashed rounded p-3 text-center text-muted fs-13">
        {emptyText}
        <div className="mt-2">
          <AppButton
            size="sm"
            variant="soft-primary"
            icon="solar:add-circle-broken"
            onClick={onAdd}
          >
            {addLabel}
          </AppButton>
        </div>
      </div>
    ) : (
      <>
        <div className="table-responsive">
          <Table bordered hover className="align-middle fs-13 mb-2">
            <thead className="table-light">
              <tr>
                {headers.map((h) => (
                  <th key={h} className="fs-12">
                    {h}
                  </th>
                ))}
                <th style={{ width: 50 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id || i}>
                  {renderRow(row, i)}
                  <td className="text-center">
                    <AppButton
                      size="sm"
                      variant="soft-danger"
                      icon="solar:trash-bin-trash-broken"
                      title="Remove"
                      onClick={() => onRemove(i)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <AppButton
          size="sm"
          variant="soft-primary"
          icon="solar:add-circle-broken"
          onClick={onAdd}
        >
          {addLabel}
        </AppButton>
      </>
    )}
  </>
);

export default CustomerModal;
