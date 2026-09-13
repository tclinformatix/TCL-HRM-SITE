'use client';

import React from 'react';
import { Badge, Table } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';

/**
 * SignatoryListModal
 * Displays the full list of assigned signatories for a specific layer.
 */
const SignatoryListModal = ({
    show = false,
    onHide,
    layerData = null,
}) => {
    if (!layerData) return null;

    const signatories = layerData.signatories || [];
    const policyName =
        layerData.company_leave_policy?.leave_type ||
        layerData.company_leave_policy?.name ||
        'Leave Policy';
    const layerNum = layerData.signatory_layer || layerData.layer || 1;
    const locationName = layerData.signatory_location?.name || 'Location';
    const deptName = layerData.signatory_department?.name || 'All Departments';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Signatories — Layer ${layerNum} (${policyName})`}
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
        >
            <div className="mb-3 p-3 rounded-2 bg-light border">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="d-flex flex-wrap align-items-center gap-2 fs-12 text-muted">
                        <span>
                            <strong className="text-dark">Location:</strong> {locationName}
                        </span>
                        <span>•</span>
                        <span>
                            <strong className="text-dark">Department:</strong> {deptName}
                        </span>
                    </div>

                    <Badge bg="primary" className="bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1.5 fw-semibold fs-12">
                        {signatories.length} {signatories.length === 1 ? 'Signatory' : 'Signatories'} Assigned
                    </Badge>
                </div>
            </div>

            {signatories.length === 0 ? (
                <div className="text-center py-4 text-muted fs-13">
                    No signatories configured for this layer.
                </div>
            ) : (
                <div className="table-responsive border rounded-2">
                    <Table hover className="align-middle mb-0 fs-13">
                        <thead className="table-light text-muted fw-semibold">
                            <tr>
                                <th style={{ width: '50px' }} className="text-center">#</th>
                                <th>Employee Details</th>
                                <th>Designation</th>
                                <th>Department</th>
                                <th>Working Location</th>
                            </tr>
                        </thead>
                        <tbody>
                            {signatories.map((emp, idx) => (
                                <tr key={emp.employee_id || idx}>
                                    <td className="text-center text-muted fw-medium font-monospace fs-12">
                                        {idx + 1}
                                    </td>
                                    <td>
                                        <div className="fw-semibold text-dark">
                                            {emp.name || 'Unnamed Employee'}
                                        </div>
                                        <div className="text-muted fs-11 font-monospace">
                                            ID: {emp.employee_id || '—'}
                                        </div>
                                    </td>
                                    <td>
                                        <span className="text-secondary">{emp.designation || '—'}</span>
                                    </td>
                                    <td>
                                        <span className="text-secondary">{emp.department || '—'}</span>
                                    </td>
                                    <td>
                                        <span className="text-secondary">
                                            {emp.working_location || '—'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </div>
            )}
        </AppModal>
    );
};

export default SignatoryListModal;
