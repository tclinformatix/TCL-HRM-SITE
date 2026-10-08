'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import { useModal } from '@/hooks/useModalView';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
import ConfigForm from '@/app/(admin)/procurement-management/procurement-accounting-config/components/ConfigForm';
import { procurementAccountingConfigApi } from '@/app/(admin)/procurement-management/procurement-accounting-config/utils/procurementAccountingConfigApi';
import { Spinner } from 'react-bootstrap';

const EMPTY_FORM = {
    default_ap_account: '',
    purchase_returns_account: '',
    rejected_goods_loss_account: '',
    grni_ap_account: '',
    input_vat_account: '',
    ait_payable_account: '',
    purchase_price_variance_account: '',
    other_po_charges_account: '',
    employee_purchase_account: '',
    landed_cost_clearing_account: '',
    default_grn_journal: '',
    debit_note_journal: '',
    vendor_bill_journal: '',
    price_tolerance_percentage: '0.000',
};

const toForm = (data) => ({
    default_ap_account: data.default_ap_account || '',
    purchase_returns_account: data.purchase_returns_account || '',
    rejected_goods_loss_account: data.rejected_goods_loss_account || '',
    grni_ap_account: data.grni_ap_account || '',
    input_vat_account: data.input_vat_account || '',
    ait_payable_account: data.ait_payable_account || '',
    purchase_price_variance_account: data.purchase_price_variance_account || '',
    other_po_charges_account: data.other_po_charges_account || '',
    employee_purchase_account: data.employee_purchase_account || '',
    landed_cost_clearing_account: data.landed_cost_clearing_account || '',
    default_grn_journal: data.default_grn_journal || '',
    debit_note_journal: data.debit_note_journal || '',
    vendor_bill_journal: data.vendor_bill_journal || '',
    price_tolerance_percentage: data.price_tolerance_percentage != null
        ? Number(data.price_tolerance_percentage).toFixed(3)
        : '0.000',
});

/**
 * Company-scoped Procurement Accounting Config, embedded in the Module-GL step.
 * Reuses the standalone `procurement-accounting-config` ConfigForm + API, but the
 * company is driven by the hub's selected company (no in-panel company selector).
 */
const ProcurementConfigPanel = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [utilsLoading, setUtilsLoading] = useState(true);
    const [configLoading, setConfigLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [utilsData, setUtilsData] = useState({ accounts: [], journal: [] });
    const [config, setConfig] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);

    const modelHistoryModal = useModal();

    const accountOptions = useMemo(
        () => (utilsData?.accounts || []).map((a) => ({ value: String(a.id), label: `${a.code} - ${a.name}` })),
        [utilsData],
    );
    const journalOptions = useMemo(
        () => (utilsData?.journal || []).map((j) => ({ value: String(j.id), label: `${j.code} - ${j.name}` })),
        [utilsData],
    );

    const loadUtils = useCallback(async (cid) => {
        setUtilsLoading(true);
        try {
            const data = await procurementAccountingConfigApi.getCompanyUtils(cid);
            setUtilsData({ accounts: data.accounts || [], journal: data.journal || [] });
        } catch (e) {
            showAlert?.(e.message || 'Failed to load procurement dropdown values.', 'danger');
            setUtilsData({ accounts: [], journal: [] });
        } finally {
            setUtilsLoading(false);
        }
    }, [showAlert]);

    const loadConfig = useCallback(async (cid) => {
        setConfigLoading(true);
        try {
            const data = await procurementAccountingConfigApi.getConfig(cid);
            if (data && data.id) {
                setConfig(data);
                setFormData(toForm(data));
                setIsEditing(false);
            } else {
                throw new Error('No configuration details returned');
            }
        } catch {
            setConfig(null);
            setFormData(EMPTY_FORM);
            setIsEditing(!!uiPermissions.canUpdate || !!uiPermissions.canCreate);
        } finally {
            setConfigLoading(false);
        }
    }, [uiPermissions.canUpdate, uiPermissions.canCreate]);

    useEffect(() => {
        if (!companyId) return;
        loadUtils(companyId);
        loadConfig(companyId);
    }, [companyId, loadUtils, loadConfig]);

    const handleFormChange = (key, value) => setFormData((p) => ({ ...p, [key]: value }));

    const handleCancelEdit = () => {
        if (config) {
            setFormData(toForm(config));
            setIsEditing(false);
        } else {
            showAlert?.('No saved configuration is available to restore.', 'warning');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const requiredFields = [
            'default_ap_account', 'rejected_goods_loss_account',
            'grni_ap_account', 'input_vat_account', 'ait_payable_account',
            'purchase_price_variance_account', 'landed_cost_clearing_account',
            'default_grn_journal', 'debit_note_journal', 'vendor_bill_journal',
        ];
        for (const field of requiredFields) {
            if (!formData[field]) {
                const fieldName = field.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
                showAlert?.(`${fieldName} is required.`, 'warning');
                return;
            }
        }
        const toleranceValue = Number(formData.price_tolerance_percentage);
        if (formData.price_tolerance_percentage === '' || isNaN(toleranceValue) || toleranceValue < 0 || toleranceValue > 100) {
            showAlert?.('Price Tolerance Percentage must be between 0 and 100.', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                company: companyId,
                default_ap_account: formData.default_ap_account,
                purchase_returns_account: formData.purchase_returns_account || null,
                rejected_goods_loss_account: formData.rejected_goods_loss_account,
                grni_ap_account: formData.grni_ap_account,
                input_vat_account: formData.input_vat_account,
                ait_payable_account: formData.ait_payable_account,
                purchase_price_variance_account: formData.purchase_price_variance_account,
                other_po_charges_account: formData.other_po_charges_account || null,
                employee_purchase_account: formData.employee_purchase_account || null,
                landed_cost_clearing_account: formData.landed_cost_clearing_account,
                default_grn_journal: formData.default_grn_journal,
                debit_note_journal: formData.debit_note_journal,
                vendor_bill_journal: formData.vendor_bill_journal,
                price_tolerance_percentage: ceilTo3Decimals(toleranceValue).toFixed(3),
            };
            await procurementAccountingConfigApi.setConfig(payload);
            showAlert?.('Procurement accounting configuration saved successfully.', 'success');
            await loadConfig(companyId);
            setIsEditing(false);
            onChanged?.();
        } catch (e) {
            showAlert?.(e.message || 'Failed to save configuration.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (utilsLoading || configLoading) {
        return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;
    }

    return (
        <div className="p-3">
            <ConfigForm
                formData={formData}
                config={config}
                isEditing={isEditing}
                submitting={submitting}
                canUpdate={uiPermissions.canUpdate || uiPermissions.canCreate}
                canAudit={uiPermissions.canAuditViewModel}
                accountOptions={accountOptions}
                journalOptions={journalOptions}
                onCancel={handleCancelEdit}
                onEdit={() => setIsEditing(true)}
                onSubmit={handleSubmit}
                onFormChange={handleFormChange}
                onShowHistory={modelHistoryModal.show}
            />
            <HistoryViewModal
                show={modelHistoryModal.open}
                onHide={modelHistoryModal.hide}
                fetchData={procurementAccountingConfigApi.getModelHistory}
            />
        </div>
    );
};

export default ProcurementConfigPanel;
