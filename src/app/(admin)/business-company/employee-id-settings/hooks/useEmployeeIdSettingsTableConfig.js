import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyButton from '@/components/ui/CopyButton';
import formatDateText from '@/utils/formatDateText';

export const useEmployeeIdSettingsTableConfig = ({
    can = {},
    onView,
    onPreview,
    onGenerate,
    onAnalyze,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'company',
                label: 'Company',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const companyName = row?.company_name || '—';
                    const prefix = row?.company_prefix;
                    return (
                        <div className="d-flex align-items-center gap-2" style={{ minWidth: '200px', maxWidth: '280px' }}>
                            <span className="fw-semibold text-body fs-13 text-primary-hover text-wrap" style={{ wordBreak: 'break-word', lineHeight: '1.35' }}>
                                {companyName}
                            </span>
                            {prefix && (
                                <Badge
                                    bg="primary-subtle"
                                    className="text-primary border border-primary-subtle font-monospace fs-11 px-2 py-0.5"
                                    title="Company Prefix"
                                >
                                    {prefix}
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'id_format',
                label: 'ID Format Template',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const format = value || row?.id_format;
                    const formatDisplay = row?.id_format_display;
                    return (
                        <div className="d-flex flex-column" style={{ minWidth: '220px', maxWidth: '320px' }}>
                            <span
                                className="badge bg-secondary-subtle text-secondary border border-secondary-subtle font-monospace fs-11 px-2.5 py-1 text-wrap text-start mb-1"
                                style={{ wordBreak: 'break-all', display: 'inline-block', lineHeight: '1.35' }}
                            >
                                {format || '—'}
                            </span>
                            {formatDisplay && (
                                <span className="text-muted fs-11 text-truncate" title={formatDisplay}>
                                    {formatDisplay}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'prefixes',
                label: 'Prefixes Enabled',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    return (
                        <div className="d-flex flex-wrap gap-1 align-items-center" style={{ minWidth: '170px' }}>
                            <Badge
                                bg={row?.use_company_prefix ? 'success-subtle' : 'light'}
                                className={`fs-11 px-1.5 py-0.5 border ${row?.use_company_prefix
                                    ? 'text-success border-success-subtle'
                                    : 'text-muted border-secondary-subtle'
                                    }`}
                            >
                                Company
                            </Badge>
                            <Badge
                                bg={row?.use_location_prefix ? 'success-subtle' : 'light'}
                                className={`fs-11 px-1.5 py-0.5 border ${row?.use_location_prefix
                                    ? 'text-success border-success-subtle'
                                    : 'text-muted border-secondary-subtle'
                                    }`}
                            >
                                Location
                            </Badge>
                            <Badge
                                bg={row?.use_department_prefix ? 'success-subtle' : 'light'}
                                className={`fs-11 px-1.5 py-0.5 border ${row?.use_department_prefix
                                    ? 'text-success border-success-subtle'
                                    : 'text-muted border-secondary-subtle'
                                    }`}
                            >
                                Dept
                            </Badge>
                        </div>
                    );
                },
            },
            {
                key: 'id_length',
                label: 'Length & Padding',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const length = row?.id_length ?? 4;
                    const paddingDisplay = row?.padding_type_display || (row?.padding_type === '0' ? 'Zero Padding' : 'No Padding');
                    return (
                        <div className="d-flex flex-column" style={{ minWidth: '150px' }}>
                            <span className="fs-12 fw-medium text-body-emphasis">
                                {length} digits
                            </span>
                            <span className="text-muted fs-11">
                                {paddingDisplay}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'starting_number',
                label: 'Start #',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const startNum = value ?? row?.starting_number ?? 1;
                    return (
                        <Badge bg="secondary-subtle" className="text-body border font-monospace fs-11 px-2 py-0.5">
                            #{startNum}
                        </Badge>
                    );
                },
            },
            {
                key: 'case_format',
                label: 'Case Style',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const caseLabel = row?.case_format_display || value || row?.case_format || 'UPPER';
                    return (
                        <Badge bg="info-subtle" className="text-info border border-info-subtle fs-11 px-2 py-0.5">
                            {caseLabel}
                        </Badge>
                    );
                },
            },
            {
                key: 'sample_preview',
                label: 'Sample Preview',
                headerClassName: 'text-start',
                copyable: true,
                render: (value, row) => {
                    const sample = value || row?.sample_preview;
                    if (!sample) return <span className="text-muted fs-12 font-monospace">—</span>;
                    return (
                        <div className="">
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace fs-12 px-2 py-1">
                                {sample}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const active = value !== undefined ? Boolean(value) : Boolean(row?.is_active);
                    return (
                        <StatusBadge value={active ? 'Active' : 'Inactive'} />
                    );
                },
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: can.view !== false,
                onClick: (row) => onView?.(row),
            },
            {
                key: 'analyze',
                label: 'Analyze Sequence',
                icon: 'solar:chart-square-broken',
                variant: 'soft-warning',
                visible: can.analysis !== false || can.view !== false,
                onClick: (row) => onAnalyze?.(row),
            },
            {
                key: 'preview',
                label: 'Test Preview',
                icon: 'solar:eye-scan-broken',
                variant: 'soft-primary',
                visible: can.preview !== false || can.view !== false,
                onClick: (row) => onPreview?.(row),
            },
            {
                key: 'generate',
                label: 'Generate Employee ID',
                icon: 'solar:magic-stick-3-broken',
                variant: 'soft-success',
                visible: can.generate !== false,
                onClick: (row) => onGenerate?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onPreview, onGenerate, onAnalyze, onHistory]
    );

    return { columns, actions };
};

export default useEmployeeIdSettingsTableConfig;
