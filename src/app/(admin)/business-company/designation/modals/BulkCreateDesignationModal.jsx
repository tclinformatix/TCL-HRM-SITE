'use client';

import React, { useEffect } from 'react';
import { Row, Col, Table } from 'react-bootstrap';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
    AppButton,
    CrudModal,
    IconifyIcon,
    RHFDropdown,
    RHFNumberInput,
    RHFSwitch,
    RHFTextInput,
    subAnchor,
    zodResolver,
} from '@/core';

const createDefaultRow = () => ({
    title: '',
    designation_weight: 0,
    is_management: false,
    is_executive: false,
    description: '',
});

const bulkDesignationRowSchema = z.object({
    title: z.string().trim().min(1, 'Title is required'),
    designation_weight: z.coerce
        .number({ invalid_type_error: 'Must be >= 0' })
        .min(0, 'Must be >= 0'),
    is_management: z.boolean().default(false),
    is_executive: z.boolean().default(false),
    description: z.string().optional().default(''),
});

const bulkCreateDesignationSchema = z.object({
    company: z.string().min(1, 'Company is required.'),
    rows: z.array(bulkDesignationRowSchema).min(1),
});

const BulkCreateDesignationModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    guideId,
}) => {
    const form = useForm({
        resolver: zodResolver(bulkCreateDesignationSchema),
        defaultValues: {
            company: '',
            rows: [createDefaultRow(), createDefaultRow()],
        },
    });

    const { reset, control } = form;
    const { fields, append, remove } = useFieldArray({
        control,
        name: 'rows',
    });

    const selectedCompany = useWatch({ control, name: 'company' });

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
        const designations = values.rows.map((r) => ({
            company: Number(values.company),
            title: r.title.trim(),
            designation_weight: Number(r.designation_weight) || 0,
            is_management: Boolean(r.is_management),
            is_executive: Boolean(r.is_executive),
            description: r.description?.trim() || '',
        }));

        onSubmit({ designations });
    };

    return (
        <CrudModal
            guideId={guideId}
            show={show}
            onHide={onHide}
            size="xl"
            centered
            title="Bulk Create Designations (Manual Batch)"
            form={form}
            onSubmit={handleFormSubmit}
            submitLabel={
                submitting
                    ? 'Creating Designations...'
                    : `Create ${fields.length} Designation${fields.length === 1 ? '' : 's'}`
            }
            submitting={submitting}
            submitDisabled={submitting || !selectedCompany}
        >
            <Row className="g-3 mb-3 align-items-center">
                <Col xs={12} md={6} {...subAnchor(guideId, 'field.company')}>
                    <RHFDropdown
                        name="company"
                        type="company"
                        options={companies}
                        label="Company"
                        placeholder="Select Company"
                        required
                        isClearable={false}
                        disabled={submitting}
                    />
                </Col>
                <Col xs={12} md={6} className="text-md-end">
                    <AppButton
                        variant="outline-primary"
                        size="sm"
                        onClick={() => append(createDefaultRow())}
                        disabled={submitting}
                        icon="solar:add-circle-broken"
                    >
                        Add Designation Row
                    </AppButton>
                </Col>
            </Row>

            <div className="table-responsive border rounded-3 mb-3" style={{ maxHeight: 380, overflowY: 'auto' }}>
                <Table size="sm" bordered hover className="mb-0 fs-12 align-middle">
                    <thead className="bg-body-tertiary sticky-top">
                        <tr>
                            <th style={{ width: 40 }} className="text-center">#</th>
                            <th style={{ minWidth: 200 }}>Designation Title *</th>
                            <th style={{ width: 110 }}>Weight</th>
                            <th style={{ width: 110 }} className="text-center">Management</th>
                            <th style={{ width: 110 }} className="text-center">Executive</th>
                            <th style={{ minWidth: 220 }}>Description</th>
                            <th style={{ width: 50 }} className="text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {fields.map((field, idx) => (
                            <tr key={field.id}>
                                <td className="text-center fw-semibold text-muted">
                                    {idx + 1}
                                </td>
                                <td>
                                    <RHFTextInput
                                        name={`rows.${idx}.title`}
                                        size="sm"
                                        placeholder="e.g. Lead Software Engineer"
                                        disabled={submitting}
                                    />
                                </td>
                                <td>
                                    <RHFNumberInput
                                        name={`rows.${idx}.designation_weight`}
                                        size="sm"
                                        min={0}
                                        disabled={submitting}
                                    />
                                </td>
                                <td className="text-center">
                                    <RHFSwitch
                                        name={`rows.${idx}.is_management`}
                                        id={`mgmt-switch-${field.id}`}
                                        className="mb-0 d-inline-block"
                                        disabled={submitting}
                                    />
                                </td>
                                <td className="text-center">
                                    <RHFSwitch
                                        name={`rows.${idx}.is_executive`}
                                        id={`exec-switch-${field.id}`}
                                        className="mb-0 d-inline-block"
                                        disabled={submitting}
                                    />
                                </td>
                                <td>
                                    <RHFTextInput
                                        name={`rows.${idx}.description`}
                                        size="sm"
                                        placeholder="Role summary / responsibilities"
                                        disabled={submitting}
                                    />
                                </td>
                                <td className="text-center">
                                    <AppButton
                                        variant="link"
                                        size="sm"
                                        className="text-danger p-0"
                                        onClick={() => fields.length > 1 && remove(idx)}
                                        disabled={fields.length <= 1 || submitting}
                                        title="Remove Row"
                                    >
                                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-18" />
                                    </AppButton>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </div>
        </CrudModal>
    );
};

export default BulkCreateDesignationModal;
