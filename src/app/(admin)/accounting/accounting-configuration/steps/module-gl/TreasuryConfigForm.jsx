'use client';

import { useCallback, useMemo } from 'react';
import { Alert, Form } from 'react-bootstrap';
import { z } from 'zod';
import { CrudConfigPage, IconifyIcon, UniversalSearchableDropdown, zOptionalId } from '@/core';
import { treasuryConfigApi, TREASURY_FIELD_GROUPS } from '../../utils/moduleGLApi';
import { mapGlAccountPage, toArray } from '../../shared/normalize';

const ALL_TREASURY_FIELDS = TREASURY_FIELD_GROUPS.flatMap((g) => g.fields.map(([k]) => k));

const TREASURY_SCHEMA = z.object(
  Object.fromEntries(ALL_TREASURY_FIELDS.map((key) => [key, zOptionalId()]))
);

const TREASURY_MODULE_CONFIG = {
  featureName: 'accounting-configuration',
  queryKey: 'treasury-gl-config',
  title: 'Treasury GL Configuration',
  modelName: 'Treasury GL Configuration',
  companyParamKey: 'company',
};

const SECTION_ICONS = {
  journal: 'solar:notebook-broken',
  account: 'solar:wallet-money-broken',
  cost_center: 'solar:pie-chart-2-broken',
};

const formatPickerReadLabel = (rec, key) => {
  const lbl = rec?.field_labels?.[key];
  if (lbl) {
    return [lbl.code, lbl.name].filter(Boolean).join(' - ') || '—';
  }
  return rec?.[key] ? String(rec[key]) : '—';
};

export default function TreasuryConfigForm({
  uiPermissions = {},
  companyId,
  journals = [],
  onChanged,
}) {
  const can = useMemo(
    () => ({
      view: uiPermissions.canView !== false,
      create: Boolean(uiPermissions.canCreate),
      update: Boolean(uiPermissions.canUpdate),
      auditView: Boolean(uiPermissions.canAuditView),
      auditViewModel: Boolean(uiPermissions.canAuditViewModel),
    }),
    [uiPermissions]
  );

  const journalOptions = useMemo(
    () =>
      journals.map((j) => ({
        value: String(j.id),
        label: `${j.name}${j.category ? ` (${j.category})` : ''}`,
      })),
    [journals]
  );

  const fetchGlAccounts = useCallback(
    async (search, page = 1) => {
      if (!companyId) return { results: [], next: null, count: 0 };
      const res = await treasuryConfigApi.getGlAccounts(companyId, (search || '').trim(), page);
      return mapGlAccountPage(res?.gl_accounts);
    },
    [companyId]
  );

  const fetchCostCenters = useCallback(
    async (search, page = 1) => {
      if (!companyId) return { results: [], next: null, count: 0 };
      const res = await treasuryConfigApi.getCostCenters(companyId, (search || '').trim(), page);
      const payload = res?.cost_centers;
      const list = toArray(payload?.results ?? payload);
      return {
        results: list.map((cc) => ({
          value: String(cc.id),
          label: [cc.cost_center_name, cc.short_name ? `(${cc.short_name})` : '']
            .filter(Boolean)
            .join(' '),
        })),
        next: payload?.next ?? null,
        count: typeof payload?.count === 'number' ? payload.count : undefined,
      };
    },
    [companyId]
  );

  const formConfig = useMemo(
    () => ({
      modelName: 'Treasury GL Configuration',
      schema: TREASURY_SCHEMA,
      defaultValues: Object.fromEntries(ALL_TREASURY_FIELDS.map((k) => [k, ''])),
      initialValues: (rec) =>
        Object.fromEntries(
          ALL_TREASURY_FIELDS.map((k) => [k, rec?.[k] != null ? String(rec[k]) : ''])
        ),
      transformSubmit: (values) => {
        const payload = {};
        ALL_TREASURY_FIELDS.forEach((k) => {
          payload[k] = values[k] || null;
        });
        return payload;
      },
      sections: TREASURY_FIELD_GROUPS.map((group) => ({
        key: group.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        title: group.title,
        icon: SECTION_ICONS[group.type] || 'solar:settings-broken',
        fields: group.fields.map(([key, label]) => {
          if (group.type === 'journal') {
            return {
              name: key,
              label,
              type: 'dropdown',
              options: journalOptions,
              placeholder: '— none —',
              col: 4,
            };
          }
          if (group.type === 'cost_center') {
            return {
              name: key,
              label,
              col: 4,
              readRender: (rec) => formatPickerReadLabel(rec, key),
              render: ({ form, watchedValues, record, isDisabled }) => (
                <Form.Group className="mb-1">
                  <Form.Label className="fs-13 fw-semibold">{label}</Form.Label>
                  <UniversalSearchableDropdown
                    name={key}
                    value={watchedValues[key] || ''}
                    onChange={(e) => form.setValue(key, e?.target?.value || '', { shouldDirty: true })}
                    fetchOptions={fetchCostCenters}
                    initialOption={
                      watchedValues[key] && record?.field_labels?.[key]?.name
                        ? { value: String(watchedValues[key]), label: record.field_labels[key].name }
                        : null
                    }
                    placeholder="— none —"
                    emptyPlaceholder="No active cost centers found."
                    disabled={isDisabled || !companyId}
                    showIcon={false}
                    serverSearch
                  />
                </Form.Group>
              ),
            };
          }
          return {
            name: key,
            label,
            col: 4,
            readRender: (rec) => formatPickerReadLabel(rec, key),
            render: ({ form, watchedValues, record, isDisabled }) => (
              <Form.Group className="mb-1">
                <Form.Label className="fs-13 fw-semibold">{label}</Form.Label>
                <UniversalSearchableDropdown
                  name={key}
                  value={watchedValues[key] || ''}
                  onChange={(e) => form.setValue(key, e?.target?.value || '', { shouldDirty: true })}
                  fetchOptions={fetchGlAccounts}
                  initialOption={
                    watchedValues[key] && (record?.field_labels?.[key]?.code || record?.field_labels?.[key]?.name)
                      ? {
                          value: String(watchedValues[key]),
                          label: `${record?.field_labels?.[key]?.code ? `${record.field_labels[key].code} — ` : ''}${
                            record?.field_labels?.[key]?.name || ''
                          }`.trim(),
                        }
                      : null
                  }
                  placeholder="— none —"
                  emptyPlaceholder="No posting accounts found."
                  disabled={isDisabled || !companyId}
                  showIcon={false}
                  serverSearch
                />
              </Form.Group>
            ),
          };
        }),
      })),
    }),
    [companyId, journalOptions, fetchGlAccounts, fetchCostCenters]
  );

  return (
    <div className="p-3">
      <CrudConfigPage
        embedded={true}
        companyId={companyId}
        can={can}
        config={TREASURY_MODULE_CONFIG}
        api={treasuryConfigApi}
        formConfig={formConfig}
        fetchLookups={false}
        setupTitle="Treasury GL Configuration"
        saveSuccessMessage="Treasury GL config saved."
        beforeFields={
          <Alert variant="info" className="d-flex align-items-start gap-2 mb-3">
            <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
            <div>
              Default accounts &amp; journals for bank/treasury auto-postings. All fields are
              optional fallbacks.
            </div>
          </Alert>
        }
        onSaveSuccess={onChanged}
      />
    </div>
  );
}
