'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Spinner, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { showToast } from '@/utils/toast';
import { salaryStructureApi } from '../utils/salaryStructureApi';

/**
 * Modal to separately manage either Allowances or Deductions for a salary structure.
 * Calls salaryStructureApi.update with the updated component IDs array.
 *
 * @param {boolean} show - Modal visibility.
 * @param {Function} onHide - Close callback.
 * @param {string} type - 'allowances' | 'deductions'.
 * @param {Object} structure - Current structure record object.
 * @param {Array} availableOptions - Available allowance or deduction types for the company.
 * @param {boolean} optionsLoading - Whether options are still loading.
 * @param {Function} onSuccess - Callback when update completes successfully.
 */
const ManageStructureComponentsModal = ({
    show,
    onHide,
    type = 'allowances',
    structure,
    availableOptions = [],
    optionsLoading = false,
    onSuccess,
}) => {
    const isAllowance = type === 'allowances';
    const title = isAllowance ? 'Add Configured Allowances' : 'Add Configured Deductions';
    const itemName = isAllowance ? 'Allowance' : 'Deduction';
    const itemIcon = isAllowance ? 'solar:add-circle-broken' : 'solar:add-circle-broken';
    const itemColor = isAllowance ? 'text-success' : 'text-warning';

    const [selectedIds, setSelectedIds] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    // Current assigned IDs for this structure
    const assignedIds = useMemo(() => {
        if (!structure) return [];
        const currentList = isAllowance ? structure.allowances : structure.deductions;
        return Array.isArray(currentList)
            ? currentList.map((item) => (typeof item === 'object' ? Number(item.id) : Number(item)))
            : [];
    }, [structure, isAllowance]);

    // Reset selected items whenever modal opens
    useEffect(() => {
        if (show) {
            setSelectedIds([]);
        }
    }, [show]);

    // Only present items that are NOT already configured on the structure
    const unassignedOptions = useMemo(() => {
        return (availableOptions || []).filter((opt) => !assignedIds.includes(Number(opt.id)));
    }, [availableOptions, assignedIds]);

    // Format options for SearchableCheckboxList
    const checkboxItems = useMemo(() => {
        return unassignedOptions.map((opt) => {
            const id = Number(opt.id);
            const name = isAllowance
                ? opt.allowance_name || opt.name || `Allowance #${id}`
                : opt.deduction_name || opt.allowance_name || opt.name || `Deduction #${id}`;
            const code = opt.allowance_code || opt.deduction_code || opt.code || '';
            const desc = opt.description || '';

            return {
                id,
                name,
                label: name,
                subtitle: [code ? `Code: ${code}` : '', desc].filter(Boolean).join(' • '),
                badge: code || null,
            };
        });
    }, [unassignedOptions, isAllowance]);

    const handleToggle = useCallback((id) => {
        const idNum = Number(id);
        setSelectedIds((prev) =>
            prev.includes(idNum) ? prev.filter((item) => item !== idNum) : [...prev, idNum]
        );
    }, []);

    const handleSelectAll = useCallback(() => {
        if (selectedIds.length === checkboxItems.length && checkboxItems.length > 0) {
            setSelectedIds([]);
        } else {
            setSelectedIds(checkboxItems.map((item) => item.id));
        }
    }, [selectedIds, checkboxItems]);

    const handleSave = async () => {
        if (!structure?.id) return;
        if (selectedIds.length === 0) {
            showToast(`Please select at least one ${itemName.toLowerCase()} to add.`, 'warning');
            return;
        }
        setSubmitting(true);
        try {
            // Append newly selected IDs to existing ones without duplicates
            const combinedAllowances = isAllowance
                ? Array.from(new Set([...assignedIds, ...selectedIds]))
                : (structure.allowances || []).map((a) => (typeof a === 'object' ? Number(a.id) : Number(a)));

            const combinedDeductions = !isAllowance
                ? Array.from(new Set([...assignedIds, ...selectedIds]))
                : (structure.deductions || []).map((d) => (typeof d === 'object' ? Number(d.id) : Number(d)));

            const payload = {
                structure_name: structure.structure_name || '',
                salary_grade: structure.salary_grade_details?.id || structure.salary_grade,
                base_salary: structure.base_salary ? String(structure.base_salary) : null,
                hourly_rate: structure.hourly_rate ? String(structure.hourly_rate) : null,
                allowances: combinedAllowances,
                deductions: combinedDeductions,
                is_active: structure.is_active !== undefined ? Boolean(structure.is_active) : true,
                description: structure.description || '',
            };

            await salaryStructureApi.update(structure.id, payload);
            showToast(`${isAllowance ? 'Allowances' : 'Deductions'} added successfully.`, 'success');
            onHide();
            if (onSuccess) await onSuccess();
        } catch (err) {
            console.error(`Failed to add ${type}:`, err);
            showToast(err.message || `Failed to add ${type}.`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={title}
            size="md"
            submitLabel={`Add Selected (${selectedIds.length})`}
            onSubmit={handleSave}
            submitting={submitting}
            submitButtonProps={{
                variant: isAllowance ? 'success' : 'warning',
                disabled: selectedIds.length === 0,
            }}
        >
            <div className="mb-3 text-center">
                <div
                    className={`d-inline-flex align-items-center justify-content-center p-3 rounded-circle mb-2 ${
                        isAllowance ? 'bg-success-subtle' : 'bg-warning-subtle'
                    }`}
                >
                    <IconifyIcon icon={itemIcon} className={`fs-32 ${itemColor}`} />
                </div>
                <h5 className="fs-15 mb-1">{title}</h5>
                <p className="text-muted fs-12 mb-0">
                    Structure: <strong>{structure?.structure_name || '—'}</strong>
                    <span className="ms-2 badge bg-light text-dark border font-monospace">
                        Selected: {selectedIds.length} of {checkboxItems.length} available
                    </span>
                </p>
            </div>

            <Row className="g-3">
                <Col md={12}>
                    <SearchableCheckboxList
                        label={`Select ${itemName}s to Add`}
                        items={checkboxItems}
                        selectedIds={selectedIds}
                        onToggle={handleToggle}
                        onSelectAll={handleSelectAll}
                        loading={optionsLoading}
                        placeholder={`Search ${itemName.toLowerCase()} by name or code...`}
                        emptyText={
                            (availableOptions || []).length > 0 && unassignedOptions.length === 0
                                ? `All available ${itemName.toLowerCase()} types are already added to this structure.`
                                : `No ${itemName.toLowerCase()} types available for this company.`
                        }
                        maxHeight="320px"
                    />
                </Col>
            </Row>
        </AppModal>
    );
};

export default React.memo(ManageStructureComponentsModal);
