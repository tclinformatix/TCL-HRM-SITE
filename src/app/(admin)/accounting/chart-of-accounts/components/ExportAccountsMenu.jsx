import { useState } from 'react';
import RichActionDropdown from '@/components/ui/RichActionDropdown';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { showToast } from '@/utils/toast';
import { accountApi, COA_PDF_PATH } from '../utils/accountApi';

/**
 * Exports the chart of accounts for the page's current filters. The server applies
 * every filter together and always returns the full tree, whatever is expanded.
 * JSON needs `export-json` on top of `export`; the ERP enforces both.
 */
const ExportAccountsMenu = ({
    companyId, accountType, showInactive, search, canExport, canExportJson,
}) => {
    const [busy, setBusy] = useState(false);

    if (!canExport) return null;

    const buildQuery = () => {
        const params = new URLSearchParams({ company_id: companyId });
        if (accountType) params.set('account_type', accountType);
        if (showInactive) params.set('show_inactive', 'true');
        if (search?.trim()) params.set('search', search.trim());
        return params.toString();
    };

    const handlePdf = () => {
        try {
            openPdfPreview({ path: COA_PDF_PATH, query: buildQuery() });
        } catch (error) {
            showToast(error.message || 'Failed to open the PDF.', 'danger');
        }
    };

    const handleDownload = async (format) => {
        setBusy(true);
        try {
            await accountApi.downloadExport(format, buildQuery());
        } catch (error) {
            showToast(error.message || 'Failed to export the chart of accounts.', 'danger');
        } finally {
            setBusy(false);
        }
    };

    return (
        <RichActionDropdown
            id="export-accounts-dropdown"
            label="Export"
            icon="solar:download-minimalistic-broken"
            pill
            loading={busy}
            disabled={!companyId}
            items={[
                {
                    label: 'Export PDF',
                    subtitle: 'Landscape tree, opens in a new tab',
                    icon: 'solar:file-text-broken',
                    iconVariant: 'danger',
                    onClick: handlePdf,
                },
                {
                    label: 'Export Excel',
                    subtitle: 'Workbook with grouped rows',
                    icon: 'solar:download-minimalistic-broken',
                    iconVariant: 'success',
                    onClick: () => handleDownload('excel'),
                },
                {
                    label: 'Export JSON',
                    subtitle: 'Nested account data',
                    icon: 'solar:code-file-broken',
                    iconVariant: 'info',
                    visible: Boolean(canExportJson),
                    onClick: () => handleDownload('json'),
                },
            ]}
        />
    );
};

export default ExportAccountsMenu;
