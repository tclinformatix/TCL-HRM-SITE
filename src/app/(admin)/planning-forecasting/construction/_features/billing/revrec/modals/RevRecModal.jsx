'use client';

import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Col, Form, Row } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  GLPreviewPanel,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { revenueRecognitionApi } from '../../../../utils/constructionApi';
import { buildRevRecGlLines } from '../../../../_shared/constructionGl';
import { revRecCreateSchema } from '../../../../revrec/[id]/config/form.config';
import { Amount } from '../../ipc/IpcTab';

const RevRecModal = ({
  show = false,
  onHide = () => {},
  company = '',
  companyId = '',
  onSaved,
}) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const resolvedCompany = company || companyId || scopeCompanyId || '';
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  const form = useForm({
    resolver: zodResolver(revRecCreateSchema),
    defaultValues: {
      contract: '',
      method: 'cost_to_cost',
      as_of_date: todayDhaka(),
      percent_complete: '',
      estimated_cost: '',
      period_label: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = form;

  const contractVal = useWatch({ control, name: 'contract' }) || '';
  const methodVal = useWatch({ control, name: 'method' }) || 'cost_to_cost';

  const { options, fetchers } = useDependencyDropdowns(
    revenueRecognitionApi.getUtils,
    {
      company: {
        value: show ? resolvedCompany : '',
        queryParamKey: 'company_id',
      },
      contract: {
        dependsOn: 'company',
        apiKey: 'contract',
        queryParamKey: 'contract_id',
        valueKey: 'id',
        labelKey: (c) => `${c.contract_no} — ${c.title}`,
      },
      method: {
        apiKey: 'static',
        responseKey: 'method_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
    },
    { syncUrl: false }
  );

  const initializedRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initializedRef.current = false;
      setPreview(null);
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    reset({
      contract: '',
      method: 'cost_to_cost',
      as_of_date: todayDhaka(),
      percent_complete: '',
      estimated_cost: '',
      period_label: '',
    });
    setPreview(null);
  }, [show, reset]);

  const runPreview = async () => {
    const vals = getValues();
    if (!vals.contract) {
      showToast('Select a contract.', 'warning');
      return;
    }
    if (
      ['measured', 'manual'].includes(vals.method) &&
      (vals.percent_complete === '' || vals.percent_complete == null)
    ) {
      showToast('Percent Complete is required for the selected method.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const d = await revenueRecognitionApi.preview({
        contract: vals.contract,
        method: vals.method,
        percent_complete: ['measured', 'manual'].includes(vals.method)
          ? Number(vals.percent_complete)
          : undefined,
        estimated_cost: vals.estimated_cost
          ? Number(vals.estimated_cost)
          : undefined,
      });
      setPreview(d?.data || d);
    } catch (err) {
      showToast(err?.message || 'Preview failed.', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const handleValidSubmit = async (vals) => {
    try {
      await revenueRecognitionApi.createRun({
        contract: vals.contract,
        method: vals.method,
        percent_complete: ['measured', 'manual'].includes(vals.method)
          ? Number(vals.percent_complete)
          : undefined,
        estimated_cost: vals.estimated_cost
          ? Number(vals.estimated_cost)
          : undefined,
        as_of_date: vals.as_of_date,
        period_label: vals.period_label || '',
      });
      showToast('Recognition run created (draft).', 'success');
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to create run.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="POC Revenue Recognition"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Create Run"
      submitting={isSubmitting}
      submitDisabled={!contractVal}
    >
      <Row className="g-3 mb-2">
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Contract <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="contract"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.contract || []}
                fetchOptions={fetchers.contract}
                value={field.value || ''}
                onChange={(e) => {
                  field.onChange(readEventValue(e));
                  setPreview(null);
                }}
                placeholder="Select contract"
                showIcon={false}
              />
            )}
          />
          {errors.contract?.message && (
            <div className="text-danger fs-11 mt-1">
              {errors.contract.message}
            </div>
          )}
        </Col>
        <Col md={3}>
          <Form.Label className="fs-12 fw-semibold mb-1">Method</Form.Label>
          <Controller
            control={control}
            name="method"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.method || []}
                value={field.value || ''}
                onChange={(e) => {
                  field.onChange(readEventValue(e));
                  setPreview(null);
                }}
                showIcon={false}
                isClearable={false}
              />
            )}
          />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="as_of_date" label="As Of" required />
        </Col>

        {['measured', 'manual'].includes(methodVal) && (
          <Col md={4}>
            <RHFNumberInput
              name="percent_complete"
              label="Percent Complete (%)"
              required
              step="0.001"
              min={0}
              max={100}
            />
          </Col>
        )}

        <Col md={4}>
          <RHFNumberInput
            name="estimated_cost"
            label="Estimated Cost Override"
            step="0.001"
          />
        </Col>

        <Col md={4}>
          <RHFTextInput
            name="period_label"
            label="Period Label"
            placeholder="e.g. Jul-2026"
          />
        </Col>
      </Row>

      <div className="mt-3 mb-2">
        <AppButton
          variant="soft-primary"
          size="sm"
          icon="solar:calculator-broken"
          loading={busy}
          onClick={runPreview}
        >
          Preview Run
        </AppButton>
      </div>

      {preview && (
        <div className="mt-3 border p-3 rounded bg-body-tertiary">
          <Row className="g-2 mb-3">
            <Col md={4} xs={6}>
              <div className="text-muted text-uppercase fw-semibold fs-11">
                % Complete
              </div>
              <div className="fw-bold font-monospace fs-14">
                {preview.percent_complete != null
                  ? `${Number(preview.percent_complete).toFixed(3)}%`
                  : '—'}
              </div>
            </Col>
            <Col md={4} xs={6}>
              <Amount
                label="Earned (Rev to date)"
                value={preview.recognised_revenue_to_date}
              />
            </Col>
            <Col md={4} xs={6}>
              <Amount label="Billed to date" value={preview.billed_to_date} />
            </Col>
            <Col md={4} xs={6}>
              <Amount label="Period Cost" value={preview.period_cost} />
            </Col>
            <Col md={4} xs={6}>
              <Amount label="Unbilled" value={preview.unbilled_amount} />
            </Col>
            <Col md={4} xs={6}>
              <Amount label="Deferred" value={preview.deferred_amount} />
            </Col>
          </Row>
          <GLPreviewPanel
            lines={buildRevRecGlLines(preview)}
            title="GL Preview — on post"
            note="Relieves cost to COGS and books the earned−billed difference."
          />
        </div>
      )}
    </CrudModal>
  );
};

export default RevRecModal;
