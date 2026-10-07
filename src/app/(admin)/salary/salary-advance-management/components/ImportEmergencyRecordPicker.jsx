'use client';

import React, { useEffect, useState } from 'react';
import { Form, Spinner, Table } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';

/**
 * Lists the company's Not Migrated emergency advances. Picking one fills the advance
 * form with its employee, amount and pay period; creating the advance marks it Migrated.
 */
const ImportEmergencyRecordPicker = ({ companyId, selectedId, onSelect }) => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');

    useEffect(() => {
        if (!companyId) return;
        let alive = true;
        const timer = setTimeout(() => {
            setLoading(true);
            setError('');
            salaryAdvanceApi
                .getImportableEmergencyRecords({ companyId, search: search.trim() })
                .then((res) => alive && setRecords(res?.results || []))
                .catch(() => alive && setError('Could not load emergency advance records.'))
                .finally(() => alive && setLoading(false));
        }, 250);
        return () => {
            alive = false;
            clearTimeout(timer);
        };
    }, [companyId, search]);

    return (
        <div className="border rounded-3 p-2">
            <Form.Control
                size="sm"
                placeholder="Search by employee name, ID or pay period"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="mb-2"
            />
            {loading ? (
                <div className="d-flex align-items-center gap-2 text-muted fs-13 p-2">
                    <Spinner size="sm" /> Loading records...
                </div>
            ) : error ? (
                <div className="text-danger fs-13 p-2">{error}</div>
            ) : records.length === 0 ? (
                <div className="text-muted fs-13 p-2 text-center">
                    No Not Migrated emergency advances to import.
                </div>
            ) : (
                <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                    <Table size="sm" hover className="mb-0 align-middle fs-13">
                        <thead className="table-light">
                            <tr>
                                <th style={{ width: 32 }} />
                                <th>Employee</th>
                                <th>Pay Period</th>
                                <th className="text-end">Amount</th>
                                <th>Created</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.map((row) => {
                                const active = String(row.id) === String(selectedId);
                                return (
                                    <tr
                                        key={row.id}
                                        onClick={() => onSelect(active ? null : row)}
                                        className={active ? 'table-primary' : ''}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <td>
                                            <IconifyIcon
                                                icon={active ? 'solar:check-circle-bold' : 'solar:record-broken'}
                                                className={active ? 'text-primary' : 'text-muted'}
                                            />
                                        </td>
                                        <td>
                                            <div className="fw-medium">{row.employee_name}</div>
                                            <small className="text-muted font-monospace">{row.employee_id}</small>
                                        </td>
                                        <td>
                                            {row.pay_period_name}
                                            {row.has_sync_issue && (
                                                <IconifyIcon
                                                    icon="solar:danger-triangle-bold"
                                                    className="text-warning ms-1"
                                                    title="Payroll for this period is already calculated"
                                                />
                                            )}
                                        </td>
                                        <td className="text-end font-monospace">{formatCurrency(row.amount)}</td>
                                        <td>{formatDate(row.created_at, '—')}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </Table>
                </div>
            )}
        </div>
    );
};

export default ImportEmergencyRecordPicker;
