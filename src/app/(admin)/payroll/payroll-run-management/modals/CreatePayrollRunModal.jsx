'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Col, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  AppModal,
  CrudModal,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import useOpt from '@/hooks/useOpt';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { payrollRunApi } from '../utils/payrollRunApi';
import { createPayrollRunSchema } from '../schemas/payrollRunSchema';
import useRunEmployeeSelection from '../hooks/useRunEmployeeSelection';
import {
  RunEmployeeSelectionSummary,
  RunEmployeeSelectionTables,
} from '../components/RunEmployeeSelection';

const EMPTY_ARRAY = [];

const CreatePayrollRunModal = ({
  show,
  onHide,
  onSubmit,
  companies = EMPTY_ARRAY,
  preselectedCompany = '',
  submitting = false,
}) => {
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);

  const form = useForm({
    resolver: zodResolver(createPayrollRunSchema),
    mode: 'onChange',
    defaultValues: {
      company: String(preselectedCompany || ''),
      location: [],
      pay_period: '',
      run_name: '',
      notes: '',
    },
  });

  const {
    control,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { isValid },
  } = form;

  const selectedLocations = watch('location') || EMPTY_ARRAY;
  const selectedPayPeriod = watch('pay_period') || '';

  const { fields, handleFilterChange, handleClearFilters } = useDependencyDropdowns(
    payrollRunApi.getUtils,
    {
      company: { value: preselectedCompany, queryParamKey: 'company_id' },
      location: {
        dependsOn: 'company',
        apiKey: 'location',
        queryParamKey: 'location_id',
        responseKey: 'locations',
        pageParam: 'locations_page',
        searchParam: 'location_search',
        label: 'Location',
        valueKey: 'id',
        labelKey: 'name',
      },
      pay_period: {
        dependsOn: 'company',
        value: selectedPayPeriod,
        apiKey: 'pay_period',
        queryParamKey: 'pay_period_id',
        responseKey: 'payperiods',
        pageParam: 'payperiods_page',
        searchParam: 'pay_period_search',
        label: 'Pay Period',
        valueKey: 'id',
        labelKey: 'period_name',
      },
    },
    { syncUrl: false }
  );

  const locationField = fields.find((f) => f.queryParamKey === 'location_id');
  const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

  const checkboxItems = useMemo(() => {
    const rawLocations = locationField?.options || [];
    return rawLocations.map((loc) => ({
      id: String(loc.value),
      name: loc.label || '',
      subtitle: '',
    }));
  }, [locationField?.options]);

  const companyOptions = useOpt(companies, 'id', 'name');

  const sel = useRunEmployeeSelection({
    companyId: preselectedCompany,
    payPeriodId: selectedPayPeriod || payPeriodField?.value,
    selectedLocations,
    locationItems: checkboxItems,
  });

  useEffect(() => {
    if (show) {
      setIsEmployeeModalOpen(false);
      handleClearFilters();
      reset({
        company: String(preselectedCompany || ''),
        location: [],
        pay_period: '',
        run_name: '',
        notes: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, preselectedCompany, reset]);

  const handleToggleLocation = (id) => {
    const idStr = String(id);
    const current = selectedLocations.map(String);
    const next = current.includes(idStr)
      ? current.filter((val) => val !== idStr)
      : [...current, idStr];
    setValue('location', next, { shouldValidate: true, shouldDirty: true });
  };

  const handleSelectAllLocations = (ids, select) => {
    const idStrings = ids.map(String);
    const current = selectedLocations.map(String);
    const next = select
      ? Array.from(new Set([...current, ...idStrings]))
      : current.filter((val) => !idStrings.includes(val));
    setValue('location', next, { shouldValidate: true, shouldDirty: true });
  };

  const handleFormSubmit = handleSubmit((values) => {
    const employeeIds = sel.allIncludedEmployees.map((emp) => emp.employee_id);
    onSubmit({
      company: values.company,
      location: values.location,
      pay_period: values.pay_period,
      run_name: values.run_name,
      notes: values.notes,
      employees: employeeIds,
    });
  });

  const isSubmitDisabled = !isValid || sel.verifyLoading || submitting;

  return (
    <>
      <CrudModal
        show={show && !isEmployeeModalOpen}
        onHide={onHide}
        title="Create Payroll Run"
        size="lg"
        onSubmit={handleFormSubmit}
        submitLabel="Create Run"
        submitting={submitting}
        submitDisabled={isSubmitDisabled}
      >
        <Row className="g-3">
          <Col md={6}>
            <RHFSearchableDropdown
              control={control}
              name="company"
              label="Company"
              options={companyOptions}
              disabled
              placeholder="Select Company"
              valueKey="value"
              labelKey="label"
              showIcon={false}
              required
            />
          </Col>

          <Col md={6}>
            {locationField?.loading ? (
              <div className="d-flex align-items-center gap-2 py-3 border rounded bg-body-tertiary px-3">
                <Spinner animation="border" size="sm" variant="primary" />
                <small className="text-muted">Loading locations...</small>
              </div>
            ) : (
              <SearchableCheckboxList
                label="Locations"
                items={checkboxItems}
                selectedIds={selectedLocations.map(String)}
                onToggle={handleToggleLocation}
                onSelectAll={handleSelectAllLocations}
                placeholder="Search locations..."
                maxHeight="240px"
                required
                disabled={!preselectedCompany}
                showIdBadge={false}
                emptyText="No locations available"
              />
            )}
          </Col>

          <Col md={6}>
            {payPeriodField?.loading ? (
              <div className="d-flex align-items-center gap-2 py-3 border rounded bg-body-tertiary px-3">
                <Spinner animation="border" size="sm" variant="primary" />
                <small className="text-muted">Loading pay periods...</small>
              </div>
            ) : (
              <RHFSearchableDropdown
                control={control}
                name="pay_period"
                label="Pay Period"
                options={payPeriodField?.options || EMPTY_ARRAY}
                disabled={!preselectedCompany || payPeriodField?.disabled}
                placeholder="Select Pay Period"
                valueKey="value"
                labelKey="label"
                showIcon={false}
                required
                onChange={(val) => {
                  handleFilterChange(payPeriodField?.queryParamKey, val);
                }}
              />
            )}
          </Col>

          <Col md={6}>
            <RHFTextInput
              control={control}
              name="run_name"
              label="Run Name"
              placeholder="e.g. Regular Payroll - July 2026"
              required
            />
          </Col>

          <Col md={12}>
            <RHFTextarea
              control={control}
              name="notes"
              label="Notes"
              rows={2}
              placeholder="Monthly payroll."
            />
          </Col>

          <Col md={12}>
            <RunEmployeeSelectionSummary sel={sel} onOpen={() => setIsEmployeeModalOpen(true)} />
          </Col>
        </Row>
      </CrudModal>

      <AppModal
        show={show && isEmployeeModalOpen}
        onHide={() => setIsEmployeeModalOpen(false)}
        title="Include / Exclude Employees"
        size="xl"
        dialogClassName="modal-full-width"
        bodyClassName="create-run-modal-body"
        onSubmit={(e) => {
          if (e?.preventDefault) e.preventDefault();
          setIsEmployeeModalOpen(false);
        }}
        submitLabel="Done"
        cancelLabel="Back to Run Details"
      >
        <RunEmployeeSelectionTables sel={sel} />
      </AppModal>
    </>
  );
};

export default CreatePayrollRunModal;
