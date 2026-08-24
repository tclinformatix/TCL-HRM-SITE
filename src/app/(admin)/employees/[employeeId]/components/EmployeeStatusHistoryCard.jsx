'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Table, Spinner, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import AppButton from '@/components/ui/AppButton';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { useLayoutContext } from '@/context/useLayoutContext';

const EmployeeStatusHistoryCard = ({ employeeId }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const [historyList, setHistoryList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchHistory = useCallback(async () => {
        if (!employeeId) return;
        try {
            setLoading(true);
            setError(null);
            const response = await employeeDetailAPI.getStatusChangeHistory(employeeId);

            // Handle both { results: [...] } and flat array responses
            if (response && Array.isArray(response.results)) {
                setHistoryList(response.results);
            } else if (Array.isArray(response)) {
                setHistoryList(response);
            } else if (response && Array.isArray(response.data)) {
                setHistoryList(response.data);
            } else {
                setHistoryList([]);
            }
        } catch (err) {
            console.error('[EmployeeStatusHistoryCard] Failed to fetch status history:', err);
            setError(err.message || 'Failed to load status change history');
        } finally {
            setLoading(false);
        }
    }, [employeeId]);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    const formatDate = (dateString) => {
        if (!dateString) return '—';
        const d = new Date(dateString);
        if (isNaN(d.getTime())) return dateString;
        return d.toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatDateTime = (dateString) => {
        if (!dateString) return '—';
        const d = new Date(dateString);
        if (isNaN(d.getTime())) return dateString;
        return d.toLocaleString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    return (
        <div
            className="mb-4"
            style={{
                borderRadius: '8px',
                border: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                background: isDark ? '#1e293b' : '#ffffff',
                overflow: 'hidden',
            }}
        >
            {/* Header */}
            <div
                className="d-flex align-items-center justify-content-between px-4 py-1"
                style={{
                    background: isDark ? '#1e293b' : '#fafafa',
                    borderBottom: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                }}
            >
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:history-broken" className="fs-18 text-primary" />
                    <span className="fw-bold text-dark fs-14">
                        Status Change History
                    </span>
                    {!loading && historyList.length > 0 && (
                        <span className="badge bg-light text-secondary border font-monospace fs-11 ms-1 px-2 py-1">
                            {historyList.length} {historyList.length === 1 ? 'record' : 'records'}
                        </span>
                    )}
                </div>

                <div>
                    <AppButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={fetchHistory}
                        disabled={loading}
                        icon="solar:refresh-broken"
                    >
                        Refresh
                    </AppButton>
                </div>
            </div>

            {/* Body */}
            <div className="p-0">
                {loading ? (
                    <div className="text-center py-4">
                        <Spinner animation="border" size="sm" variant="primary" />
                        <span className="ms-2 text-muted fs-13">Loading status change history...</span>
                    </div>
                ) : error ? (
                    <div className="p-3">
                        <Alert variant="danger" className="mb-0 fs-13 py-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            {error}
                        </Alert>
                    </div>
                ) : historyList.length === 0 ? (
                    <div className="text-center py-4 text-muted fs-13">
                        <IconifyIcon icon="solar:info-circle-broken" className="fs-24 text-secondary mb-1 d-block mx-auto" />
                        No status change records found for this employee.
                    </div>
                ) : (
                    <div className="table-responsive">
                        <Table hover className="table-nowrap mb-0 align-middle">
                            <thead
                                style={{
                                    background: isDark ? '#0f172a' : '#f8fafc',
                                    borderBottom: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                                }}
                            >
                                <tr>
                                    <th className="fs-12 text-muted fw-semibold ps-4 py-3" style={{ width: '40px' }}>#</th>
                                    <th className="fs-12 text-muted fw-semibold py-3 px-3">Old Status</th>
                                    <th className="fs-12 text-muted fw-semibold py-3" style={{ width: '30px' }}></th>
                                    <th className="fs-12 text-muted fw-semibold py-3 px-3">New Status</th>
                                    <th className="fs-12 text-muted fw-semibold py-3 px-3">Effective Date</th>
                                    <th className="fs-12 text-muted fw-semibold py-3 px-3">Changed By</th>
                                    <th className="fs-12 text-muted fw-semibold py-3 px-3">Changed At</th>
                                    <th className="fs-12 text-muted fw-semibold pe-4 py-3">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                {historyList.map((item, index) => (
                                    <tr
                                        key={item.id || index}
                                        style={{
                                            borderBottom: isDark ? '1px solid #334155' : '1px solid #f1f5f9',
                                        }}
                                    >
                                        <td className="ps-4 py-3 text-muted fs-12 font-monospace">
                                            {index + 1}
                                        </td>
                                        <td className="py-3 px-3">
                                            {item.old_status ? (
                                                <StatusBadge value={item.old_status} />
                                            ) : (
                                                <span className="text-muted fs-12">—</span>
                                            )}
                                        </td>
                                        <td className="text-center px-1 py-3">
                                            <IconifyIcon icon="solar:arrow-right-linear" className="text-muted fs-14" />
                                        </td>
                                        <td className="py-3 px-3">
                                            <StatusBadge value={item.new_status} />
                                        </td>
                                        <td className="fs-12 fw-medium text-dark py-3 px-3">
                                            {formatDate(item.new_status_date)}
                                        </td>
                                        <td className="fs-12 py-3 px-3">
                                            <span className="fw-medium text-dark">
                                                {item.changed_by_display || item.changed_by_name || 'System'}
                                            </span>
                                            {item.changed_by_employee_id && (
                                                <span className="badge bg-light text-secondary border font-monospace fs-10 ms-1.5">
                                                    #{item.changed_by_employee_id}
                                                </span>
                                            )}
                                        </td>
                                        <td className="fs-12 text-muted py-3 px-3">
                                            {formatDateTime(item.changed_at)}
                                        </td>
                                        <td className="pe-4 py-3 fs-12 text-muted text-truncate" style={{ maxWidth: '280px' }} title={item.description}>
                                            {item.description || '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EmployeeStatusHistoryCard;
