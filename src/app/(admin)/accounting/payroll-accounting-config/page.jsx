'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import CompanyFilter from '@/components/ui/CompanyFilter';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';

import PayrollConfigForm from './components/PayrollConfigForm';
import { payrollAccountingConfigApi } from './utils/payrollAccountingConfigApi';

const FIELDS = [
    'payroll_journal', 'disbursement_journal',
    'basic_salary_expense', 'allowance_expense_default', 'overtime_expense', 'bonus_expense',
    'salary_payable', 'tax_payable', 'other_deductions_payable_default',
    'employee_loan_receivable', 'employee_advance', 'loan_interest_income',
    'default_payroll_bank_account', 'default_cash_account',
];

const EMPTY_FORM = FIELDS.reduce((acc, key) => ({ ...acc, [key]: '' }), {});

const toForm = (data) => FIELDS.reduce(
    (acc, key) => ({ ...acc, [key]: data?.[key] || '' }), {},
);

const PayrollAccountingConfigPage = () => {
    const FEATURE_NAME = 'payroll-accounting';

    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'audit-view', 'audit-view-model',
    ]);

    const {
        companies, companyId: company, loading: initLoading, handleCompanyChange,
    } = useCompanyFilter(
        () => payrollAccountingConfigApi.getUtils({ static: 'true' }).then((r) => r.companies || []),
    );

    const [utilsData, setUtilsData] = useState({});
    const [config, setConfig] = useState(null);
    const [statusInfo, setStatusInfo] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [apiError, setApiError] = useState(null);

    const historyModal = useModal();

    const optionSets = useMemo(() => ({
        accounts: (utilsData.accounts || []).map((a) => ({
            value: String(a.id), label: `${a.code} - ${a.name}`,
        })),
        // `journal`, singular — that is the key the utils endpoint returns.
        journals: (utilsData.journal || []).map((j) => ({
            value: String(j.id), label: `${j.code} - ${j.name}${j.category ? ` (${j.category})` : ''}`,
        })),
        bank_accounts: (utilsData.bank_accounts || []).map((b) => ({
            value: String(b.id),
            label: [b['bank__name'], b.account_number, b.account_name]
                .filter(Boolean).join(' · '),
        })),
    }), [utilsData]);

    const load = useCallback(async () => {
        if (!company) return;
        setLoading(true);
        try {
            const [utils, status] = await Promise.all([
                // company_id is the only parameter that matters — the endpoint returns every
                // dropdown set once it is scoped to a company.
                payrollAccountingConfigApi.getUtils({ company_id: company }),
                // Never fails the page: a company with no config yet is the normal reason
                // someone opened this screen.
                payrollAccountingConfigApi.getConfigStatus(company).catch(() => null),
            ]);
            setUtilsData(utils || {});
            setStatusInfo(status);

            try {
                const data = await payrollAccountingConfigApi.getConfig(company);
                setConfig(data);
                setFormData(toForm(data));
                setIsEditing(false);
            } catch {
                // No config for this company yet — open straight into edit mode so the
                // screen is useful on first visit rather than showing an empty read-only form.
                setConfig(null);
                setFormData(EMPTY_FORM);
                setIsEditing(can.create || can.update);
            }
        } catch (err) {
            setApiError(err.message || 'Failed to load payroll accounting configuration.');
        } finally {
            setLoading(false);
        }
    }, [company, can.create, can.update]);

    useEffect(() => { load(); }, [load]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const payload = { company, ...formData };
            // Send unset optional fields as null rather than '' — the serializer takes a
            // null FK, and '' would be read as an invalid primary key.
            FIELDS.forEach((key) => { if (!payload[key]) payload[key] = null; });
            await payrollAccountingConfigApi.setConfig(payload);
            showToast('Payroll accounting configuration saved.', 'success');
            await load();
        } catch (err) {
            showToast(err.message || 'Failed to save the configuration.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const missing = statusInfo?.missing || [];
    const unassigned = statusInfo?.unassigned_employee_count || 0;

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Accounting"
                title="Payroll Accounting Configuration">
                <PageTitle title="Payroll Accounting Configuration" />

                <Row className="mb-3">
                    <Col xs={12} md={4} lg={3}>
                        <CompanyFilter
                            options={companies}
                            value={company}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                </Row>

                {/* Readiness first. This is the question the screen exists to answer, and it
                    is the same answer HRM's preflight gets — so the two cannot disagree
                    about whether payroll can reach the ledger. */}
                {statusInfo && (
                    <Alert
                        variant={statusInfo.configured ? 'success' : 'warning'}
                        className="d-flex align-items-start gap-2 fs-13">
                        <IconifyIcon
                            icon={statusInfo.configured ? 'bx:check-circle' : 'bx:error-circle'}
                            className="fs-4 flex-shrink-0 mt-1"
                        />
                        <div>
                            <div className="fw-semibold mb-1">
                                {statusInfo.configured
                                    ? 'This company can post payroll to the ledger.'
                                    : 'Payroll cannot be posted to the ledger yet.'}
                            </div>
                            <div>{statusInfo.detail}</div>
                            {missing.length > 0 && (
                                <div className="mt-1">
                                    Missing:{' '}
                                    <span className="font-monospace">{missing.join(', ')}</span>
                                </div>
                            )}
                            {unassigned > 0 && (
                                <div className="mt-1">
                                    {unassigned} employee{unassigned === 1 ? '' : 's'} still
                                    need a cost centre — assign them from the payroll run screen.
                                </div>
                            )}
                        </div>
                    </Alert>
                )}

                {!company ? (
                    <Alert variant="light" className="fs-13">
                        Pick a company to view or set its payroll accounting configuration.
                    </Alert>
                ) : loading ? (
                    <div className="text-center py-5 text-muted">
                        <span className="spinner-border spinner-border-sm me-2" />
                        Loading configuration…
                    </div>
                ) : (
                    <PayrollConfigForm
                        formData={formData}
                        config={config}
                        isEditing={isEditing}
                        submitting={submitting}
                        canUpdate={can.update || can.create}
                        canAudit={can.auditViewModel}
                        optionSets={optionSets}
                        missing={missing}
                        onFormChange={(key, value) =>
                            setFormData((prev) => ({ ...prev, [key]: value }))}
                        onEdit={() => setIsEditing(true)}
                        onCancel={() => {
                            setFormData(config ? toForm(config) : EMPTY_FORM);
                            setIsEditing(false);
                        }}
                        onSubmit={handleSubmit}
                        onShowHistory={historyModal.show}
                    />
                )}

                <HistoryViewModal
                    show={historyModal.open}
                    onHide={historyModal.hide}
                    fetchData={payrollAccountingConfigApi.getModelHistory}
                />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default PayrollAccountingConfigPage;
