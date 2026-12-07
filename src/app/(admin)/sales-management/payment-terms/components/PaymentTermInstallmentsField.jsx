'use client';

import React, { useMemo } from 'react';
import { Controller, useFieldArray, useWatch } from 'react-hook-form';
import { Alert, Form, Table } from 'react-bootstrap';
import { AppButton } from '@/core';

/**
 * Installment schedule rows (`percent` / `due_days`) rendered inside CrudFormModal via `afterFields`.
 */
export default function PaymentTermInstallmentsField({ form }) {
  const {
    control,
    formState: { errors },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'installments',
  });

  const watchedInstallments = useWatch({ control, name: 'installments' }) || [];

  const installmentTotal = useMemo(
    () => watchedInstallments.reduce((sum, row) => sum + Number(row?.percent || 0), 0),
    [watchedInstallments]
  );

  return (
    <div className="mt-3">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="fs-12 fw-semibold">
          Instalments{' '}
          <span className="text-muted fw-normal">
            (optional — split the invoice into parts)
          </span>
        </span>
        {fields.length > 0 && (
          <span
            className={`fs-12 font-monospace ${
              Math.abs(installmentTotal - 100) > 0.0005 ? 'text-danger' : 'text-success'
            }`}
          >
            Total {installmentTotal}%
          </span>
        )}
      </div>

      {errors.installments?.message && (
        <Alert variant="danger" className="py-1 px-2 fs-12 mb-2">
          {errors.installments.message}
        </Alert>
      )}

      {fields.length > 0 && (
        <Table bordered size="sm" className="align-middle fs-13 mb-2">
          <thead className="table-light">
            <tr>
              <th>#</th>
              <th>Percent</th>
              <th>Due after (days)</th>
              <th style={{ width: 50 }} />
            </tr>
          </thead>
          <tbody>
            {fields.map((row, i) => (
              <tr key={row.id}>
                <td>{i + 1}</td>
                <td>
                  <Controller
                    control={control}
                    name={`installments.${i}.percent`}
                    render={({ field }) => (
                      <Form.Control
                        size="sm"
                        type="number"
                        min="0"
                        max="100"
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value)}
                      />
                    )}
                  />
                </td>
                <td>
                  <Controller
                    control={control}
                    name={`installments.${i}.due_days`}
                    render={({ field }) => (
                      <Form.Control
                        size="sm"
                        type="number"
                        min="0"
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value)}
                      />
                    )}
                  />
                </td>
                <td className="text-center">
                  <AppButton
                    size="sm"
                    variant="soft-danger"
                    icon="solar:trash-bin-trash-broken"
                    onClick={() => remove(i)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <AppButton
        size="sm"
        variant="soft-primary"
        icon="solar:add-circle-broken"
        onClick={() => append({ percent: '', due_days: '0' })}
      >
        Add Instalment
      </AppButton>
    </div>
  );
}
