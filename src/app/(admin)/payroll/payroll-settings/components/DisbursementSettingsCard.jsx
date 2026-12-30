'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AppButton,
  IconifyIcon,
  UniversalSearchableDropdown,
  showToast,
} from '@/core'
import { payrollPaymentSources, PAYMENT_METHODS } from '@/utils/paymentSourceApi'
import payrollDisbursementSettingsApi from '@/utils/payrollDisbursementSettingsApi'
import { bankAdviceTemplateApi } from '@/utils/bankAdviceApi'

/**
 * DisbursementSettingsCard — what the disbursement modal opens on.
 *
 * These are defaults, not rules. Every field is changeable when a batch is
 * actually paid, with the single exception of "allow overrides", which is the
 * company saying whether the override is offered at all.
 *
 * `PER_EMPLOYEE` is the shipped default and is not a payment method — it is the
 * absence of a batch-wide one, meaning each employee is paid by whatever their
 * own payment method records. That is what payroll did before this page existed,
 * so a company that never opens it keeps paying people exactly as it does today.
 */

const METHOD_OPTIONS = [
  { value: 'PER_EMPLOYEE', label: "Each employee's recorded method" },
  ...PAYMENT_METHODS,
]

const REF_PLACEHOLDERS = ['company_short', 'bank_short', 'fiscal_year', 'year', 'month', 'serial']

const FIELDS = [
  'default_payment_method', 'default_erp_bank_account_id', 'default_cash_account_id',
  'allow_method_override', 'bank_advice_ref_pattern', 'default_advice_template',
  'bank_advice_follows_approval',
]

const DisbursementSettingsCard = ({ companyId, canUpdate }) => {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const lastHydratedCompanyRef = useRef(null)

  const queryKey = ['payroll-disbursement-settings', companyId]

  const {
    data: loadedData,
    isLoading: loading,
    error: loadError,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const [data, templateList] = await Promise.all([
        payrollDisbursementSettingsApi.get(companyId),
        // A missing layout list is not a reason to block the rest of the form.
        bankAdviceTemplateApi.list(companyId).catch(() => []),
      ])
      return {
        settings: data,
        templates: Array.isArray(templateList) ? templateList : [],
      }
    },
    enabled: Boolean(companyId),
    refetchOnWindowFocus: false,
    retry: false,
  })

  const settings = loadedData?.settings ?? null
  const templates = loadedData?.templates ?? []

  useEffect(() => {
    if (loadError) {
      showToast(loadError.message || 'Failed to load the disbursement defaults.', 'danger')
    }
  }, [loadError])

  useEffect(() => {
    if (!loadedData?.settings) return
    const companyChanged = lastHydratedCompanyRef.current !== companyId
    if (!companyChanged && isDirty) return
    lastHydratedCompanyRef.current = companyId
    setForm(
      FIELDS.reduce(
        (accumulator, key) => ({
          ...accumulator,
          [key]: loadedData.settings?.[key] ?? '',
        }),
        {}
      )
    )
    setIsDirty(false)
  }, [loadedData?.settings, companyId, isDirty])

  const set = (patch) => {
    setIsDirty(true)
    setForm((current) => ({ ...current, ...patch }))
  }

  const dirty = settings && FIELDS.some(
    (key) => String(settings[key] ?? '') !== String(form[key] ?? ''))

  const { data: bankAccountsData, isLoading: bankAccountsLoading } = useQuery({
    queryKey: ['payroll-bank-accounts', companyId],
    queryFn: () => payrollPaymentSources.bankAccounts(companyId),
    enabled: Boolean(companyId),
    staleTime: 5 * 60 * 1000,
  })
  const bankAccountOptions = useMemo(() => bankAccountsData?.results || [], [bankAccountsData])

  const { data: cashAccountsData, isLoading: cashAccountsLoading } = useQuery({
    queryKey: ['payroll-cash-accounts', companyId],
    queryFn: () => payrollPaymentSources.cashAccounts(companyId),
    enabled: Boolean(companyId),
    staleTime: 5 * 60 * 1000,
  })
  const cashAccountOptions = useMemo(() => cashAccountsData?.results || [], [cashAccountsData])

  const fetchBankAccounts = useCallback(
    (search) => payrollPaymentSources.bankAccounts(companyId, search), [companyId])
  const fetchCashAccounts = useCallback(
    (search) => payrollPaymentSources.cashAccounts(companyId, search), [companyId])

  const save = async () => {
    setSaving(true)
    try {
      const saved = await payrollDisbursementSettingsApi.save(settings, {
        company: companyId,
        ...form,
        // A blank select posts '' where the FK wants null.
        default_advice_template: form.default_advice_template || null,
      })
      queryClient.setQueryData(queryKey, (prev) => ({
        ...(prev || {}),
        settings: saved,
      }))
      // Who an advice may cover depends on these settings.
      queryClient.invalidateQueries({ queryKey: ['bank-advice-eligible'] })
      setIsDirty(false)
      showToast('Disbursement defaults saved.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to save the defaults.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  if (!companyId) return null

  const method = form.default_payment_method || 'PER_EMPLOYEE'

  return (
    <Card className="mt-3">
      <CardBody className="p-3">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
          <div>
            <h6 className="fw-bold mb-0">Disbursement Defaults</h6>
            <span className="text-muted fs-12">
              What the disburse modal opens on. Everything here is changeable when a
              batch is actually paid.
            </span>
          </div>
          {canUpdate && (
            <AppButton
              variant="primary"
              icon="solar:diskette-broken"
              loading={saving}
              disabled={!dirty || loading}
              onClick={save}>
              Save Changes
            </AppButton>
          )}
        </div>

        {settings && !settings.configured && (
          <div className="alert alert-light border py-2 px-3 fs-12 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
            This company has never been configured — the values below are the defaults
            already in effect. Saving records them explicitly.
          </div>
        )}

        <Row className="g-3">
          <Col md={6} xl={4}>
            <UniversalSearchableDropdown
              label="Default Payment Method" name="default_payment_method"
              value={method} options={METHOD_OPTIONS}
              onChange={(event) => set({ default_payment_method: event.target.value })}
              isClearable={false} showIcon={false} disabled={!canUpdate}
            />
            <Form.Text muted>
              {method === 'PER_EMPLOYEE'
                ? 'Each person is paid the way their own payment method says — what payroll does today.'
                : 'Every employee in a batch is paid this way unless overridden.'}
            </Form.Text>
          </Col>

          <Col md={6} xl={4}>
            <UniversalSearchableDropdown
              label="Default Bank Account" name="default_erp_bank_account_id"
              value={form.default_erp_bank_account_id || ''}
              valueKey="id" labelKey="label"
              options={bankAccountOptions}
              loading={bankAccountsLoading}
              fetchOptions={fetchBankAccounts}
              onChange={(event) => set({ default_erp_bank_account_id: event.target.value })}
              disabled={!canUpdate}
              placeholder="Whatever ERP accounting already says"
              emptyPlaceholder="No bank account is tagged to a ledger account"
              showIcon={false}
            />
            <Form.Text muted>
              Blank is not &ldquo;unset&rdquo; — it uses the account on the ERP payroll
              accounting config, which is where it was configured before this page existed.
            </Form.Text>
          </Col>

          <Col md={6} xl={4}>
            <UniversalSearchableDropdown
              label="Default Cash Account" name="default_cash_account_id"
              value={form.default_cash_account_id || ''}
              valueKey="id" labelKey="label"
              options={cashAccountOptions}
              loading={cashAccountsLoading}
              fetchOptions={fetchCashAccounts}
              onChange={(event) => set({ default_cash_account_id: event.target.value })}
              disabled={!canUpdate}
              placeholder="Whatever ERP accounting already says"
              emptyPlaceholder="No cash-on-hand account is set up"
              showIcon={false}
            />
          </Col>

          <Col md={6} xl={4}>
            <UniversalSearchableDropdown
              label="Default Bank Advice Layout" name="default_advice_template"
              value={form.default_advice_template || ''}
              options={templates.map((entry) => ({
                value: String(entry.id),
                label: entry.is_default ? `${entry.name} (default)` : entry.name,
              }))}
              onChange={(event) => set({ default_advice_template: event.target.value })}
              disabled={!canUpdate}
              placeholder="The company default layout"
              emptyPlaceholder="No bank advice templates yet"
              showIcon={false}
            />
          </Col>

          <Col md={6} xl={8}>
            <Form.Label className="fs-13 fw-semibold">Bank Advice Reference Pattern</Form.Label>
            <Form.Control
              style={{ height: 42 }}
              className="font-monospace"
              value={form.bank_advice_ref_pattern || ''}
              disabled={!canUpdate}
              placeholder="{company_short}/{bank_short}/SALARY/{fiscal_year}/{serial:04d}"
              onChange={(event) => set({ bank_advice_ref_pattern: event.target.value })}
            />
            <Form.Text muted>
              Available: {REF_PLACEHOLDERS.map((key) => `{${key}}`).join(' ')}. The number is
              what the bank quotes back, so it is worth matching the format they already
              receive. Last issued: {settings?.bank_advice_serial ?? 0}.
            </Form.Text>
          </Col>

          <Col xs={12}>
            <div className="border rounded p-3">
              <Form.Check
                type="switch"
                id="allow_method_override"
                className="fs-13"
                label="Let a disburser override the method and account"
                checked={Boolean(form.allow_method_override)}
                disabled={!canUpdate}
                onChange={(event) => set({ allow_method_override: event.target.checked })}
              />
              <Form.Text muted>
                Off forces every payment through the defaults above, for the batch and for
                individual employees within it. A batch that tries to override is refused
                rather than quietly corrected — silently paying from a different account
                than the one somebody chose is worse than an error.
              </Form.Text>
            </div>
          </Col>

          <Col xs={12}>
            <div className="border rounded p-3">
              <Form.Check
                type="switch"
                id="bank_advice_follows_approval"
                className="fs-13"
                label="Bank advice covers only employees approved as bank"
                checked={Boolean(form.bank_advice_follows_approval)}
                disabled={!canUpdate}
                onChange={(event) => set({ bank_advice_follows_approval: event.target.checked })}
              />
              <Form.Text muted>
                On keeps a bank advice to the bank and cash split fixed when the payroll run
                was approved: someone approved as cash stays off it, even if their bank
                details are added later. Off allows anyone who has a bank account when the
                advice is generated.
              </Form.Text>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default DisbursementSettingsCard
