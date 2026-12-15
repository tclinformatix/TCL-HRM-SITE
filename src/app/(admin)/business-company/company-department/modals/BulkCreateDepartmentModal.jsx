'use client';

import React, { useEffect } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import {
    AppButton,
    CrudModal,
    RHFDropdown,
    RHFMultiSelectDropdown,
    RHFSearchableDropdown,
    RHFTextInput,
    subAnchor,
    zodResolver,
} from '@/core';
import { companyDepartmentApi } from '../utils/companyDepartmentApi';

const createDefaultRow = () => ({
    name: '',
    department_id_prefix: '0',
    location: '',
    parent_department: '',
    department_type: [],
    description: '',
});

const bulkDepartmentRowSchema = z.object({
    name: z.string().trim().min(1, 'Department name is required.'),
    department_id_prefix: z
        .string()
        .trim()
        .min(1, 'Prefix is required.')
        .regex(/^\d+$/, 'Prefix must be a non-negative integer.'),
    location: z.string().optional().default(''),
    parent_department: z.string().optional().default(''),
    department_type: z
        .array(z.union([z.string(), z.number()]))
        .min(1, 'At least one Department Type is required.'),
    description: z.string().optional().default(''),
});

const bulkCreateDepartmentSchema = z.object({
    company: z.string().min(1, 'Company is required.'),
    rows: z.array(bulkDepartmentRowSchema).min(1),
});

const BulkCreateDepartmentModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    guideId,
}) => {
    const form = useForm({
        resolver: zodResolver(bulkCreateDepartmentSchema),
        defaultValues: {
            company: '',
            rows: [createDefaultRow(), createDefaultRow()],
        },
    });

    const { reset, setValue, control } = form;
    const { fields, append, remove } = useFieldArray({
        control,
        name: 'rows',
    });

    const selectedCompany = useWatch({ control, name: 'company' });
    const watchedRows = useWatch({ control, name: 'rows' }) || [];

    const {
        data: lookups = { locations: [], parentDepartments: [], departmentTypes: [] },
        isLoading: lookupLoading,
    } = useQuery({
        queryKey: ['bulk-department-lookups', selectedCompany],
        queryFn: async () => {
            const res = await companyDepartmentApi.getUtils({
                company_id: selectedCompany,
                location: 'true',
                department: 'true',
                department_type: 'true',
            });

            const locations = (res?.locations?.results || res?.locations || []).map((l) => ({
                value: String(l.id),
                label: l.location_code ? `${l.name} (${l.location_code})` : l.name,
            }));

            const parentDepartments = (res?.parent_departments?.results || res?.parent_departments || []).map((d) => ({
                value: String(d.id),
                label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
            }));

            const departmentTypes = (res?.department_types?.results || res?.department_types || []).map((t) => ({
                id: t.id,
                name: t.department_type || t.name,
                description: t.description || '',
            }));

            return { locations, parentDepartments, departmentTypes };
        },
        enabled: Boolean(show && selectedCompany),
    });

    useEffect(() => {
        if (show) {
            const initialCompany =
                preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            reset({
                company: initialCompany,
                rows: [createDefaultRow(), createDefaultRow()],
            });
        }
    }, [show, preselectedCompany, companies, reset]);

    const handleFormSubmit = (values) => {
        const departments = values.rows.map((r) => ({
            company: Number(values.company),
            name: r.name.trim(),
            department_id_prefix: String(r.department_id_prefix).trim(),
            location: r.location ? Number(r.location) : null,
            parent_department: r.parent_department ? Number(r.parent_department) : null,
            department_type: Array.isArray(r.department_type)
                ? r.department_type.map(Number).filter((n) => !Number.isNaN(n))
                : [],
            description: r.description?.trim() || '',
        }));

        onSubmit({ departments });
    };

    const hasAnyInvalidRow = watchedRows.some((r) => !r.name?.trim() || !r.department_type?.length);

    return (
        <CrudModal
            guideId={guideId}
            show={show}
            onHide={onHide}
            title="Bulk Create Departments"
            size="xl"
            form={form}
            onSubmit={handleFormSubmit}
            submitLabel={`Create ${fields.length} Department${fields.length > 1 ? 's' : ''}`}
            submitting={submitting || lookupLoading}
            submitDisabled={hasAnyInvalidRow || !selectedCompany}
        >
            <div className="d-flex flex-column gap-3">
                {/* Header Controls */}
                <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 bg-body-tertiary p-2 rounded border">
                    <div className="flex-grow-1" style={{ minWidth: '240px', maxWidth: '420px' }} {...subAnchor(guideId, 'field.company')}>
                        <RHFDropdown
                            name="company"
                            type="company"
                            options={companies}
                            label="Target Company"
                            placeholder="Select Company"
                            required
                            isClearable={false}
                            disabled={submitting}
                        />
                    </div>
                    <div className="d-flex align-items-center justify-content-end gap-2 ms-auto">
                        <AppButton
                            variant="outline-primary"
                            size="sm"
                            icon="solar:add-circle-broken"
                            onClick={() => append(createDefaultRow())}
                            disabled={submitting || lookupLoading}
                        >
                            Add Another Row
                        </AppButton>
                        <AppButton
                            variant="outline-secondary"
                            size="sm"
                            icon="solar:restart-broken"
                            onClick={() => setValue('rows', [createDefaultRow(), createDefaultRow()])}
                            disabled={submitting || lookupLoading}
                        >
                            Reset Rows
                        </AppButton>
                    </div>
                </div>

                {/* Rows Form List */}
                <div className="d-flex flex-column gap-3" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                    {fields.map((field, index) => {
                        const rowName = watchedRows[index]?.name;
                        return (
                            <Card key={field.id} className="border shadow-none mb-0">
                                <Card.Header className="bg-body-tertiary py-2 px-3 d-flex justify-content-between align-items-center">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge bg-primary fs-11">#{index + 1}</span>
                                        <span className="fw-semibold fs-13 text-body-emphasis">
                                            {rowName || 'New Department'}
                                        </span>
                                    </div>
                                    {fields.length > 1 && (
                                        <AppButton
                                            variant="soft-danger"
                                            size="sm"
                                            icon="solar:trash-bin-minimalistic-broken"
                                            onClick={() => remove(index)}
                                            disabled={submitting}
                                            className="p-1 line-height-1"
                                            style={{ height: 'auto' }}
                                            title="Remove Row"
                                        />
                                    )}
                                </Card.Header>
                                <Card.Body className="p-3">
                                    <Row className="g-3 align-items-start">
                                        {/* Name */}
                                        <Col md={4}>
                                            <RHFTextInput
                                                name={`rows.${index}.name`}
                                                label="Department Name"
                                                placeholder="e.g. Frontend Engineering"
                                                required
                                                disabled={submitting}
                                            />
                                        </Col>

                                        {/* Prefix */}
                                        <Col md={2}>
                                            <RHFTextInput
                                                name={`rows.${index}.department_id_prefix`}
                                                label="ID Prefix"
                                                placeholder="e.g. 101"
                                                required
                                                disabled={submitting}
                                            />
                                        </Col>

                                        {/* Location */}
                                        <Col md={3}>
                                            <RHFSearchableDropdown
                                                name={`rows.${index}.location`}
                                                label="Location"
                                                options={lookups.locations}
                                                placeholder="Select Location (Optional)"
                                                showIcon={false}
                                                disabled={submitting || lookupLoading}
                                            />
                                        </Col>

                                        {/* Parent Department */}
                                        <Col md={3}>
                                            <RHFSearchableDropdown
                                                name={`rows.${index}.parent_department`}
                                                label="Parent Department"
                                                options={lookups.parentDepartments}
                                                placeholder="Select Parent (Optional)"
                                                showIcon={false}
                                                disabled={submitting || lookupLoading}
                                            />
                                        </Col>

                                        {/* Department Types */}
                                        <Col md={6}>
                                            <RHFMultiSelectDropdown
                                                name={`rows.${index}.department_type`}
                                                label="Department Types"
                                                required
                                                items={lookups.departmentTypes}
                                                placeholder="Select department types..."
                                                searchPlaceholder="Search types..."
                                                emptyText="No types available."
                                                loading={lookupLoading}
                                                disabled={submitting || lookupLoading}
                                            />
                                        </Col>

                                        {/* Description */}
                                        <Col md={6}>
                                            <RHFTextInput
                                                name={`rows.${index}.description`}
                                                label="Description / Notes"
                                                placeholder="Brief purpose notes..."
                                                disabled={submitting}
                                            />
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        );
                    })}
                </div>
            </div>
        </CrudModal>
    );
};

export default BulkCreateDepartmentModal;
