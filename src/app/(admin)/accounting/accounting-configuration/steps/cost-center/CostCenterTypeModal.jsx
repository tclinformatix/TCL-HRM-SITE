'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Badge, Form, InputGroup, Spinner, Table } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  AppModal,
  IconifyIcon,
  handleFormError,
  zodResolver,
} from '@/core';
import { costCenterApi } from '../../utils/costCenterApi';
import { toArray } from '../../shared/normalize';

export const costCenterTypeSchema = z.object({
  type_name: z
    .string()
    .trim()
    .min(1, 'Type name is required')
    .max(100, 'Type name must be at most 100 characters'),
});

/**
 * Inline manager for Cost Center / Project types. Kept inside the cost-center
 * step so a user can add a type without leaving the screen, then pick it in the
 * cost-center form.
 */
const CostCenterTypeModal = ({ show, companyId, canEdit, onHide, onChanged, showAlert }) => {
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const form = useForm({
    resolver: zodResolver(costCenterTypeSchema),
    defaultValues: { type_name: '' },
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const watchedName = watch('type_name') || '';

  const {
    data: types = [],
    isFetching: loading,
    error: queryError,
    refetch: load,
  } = useQuery({
    queryKey: ['cost-center-types', companyId],
    queryFn: async () => {
      const res = await costCenterApi.types.getAll(companyId);
      return toArray(res?.data ?? res?.results ?? res);
    },
    enabled: Boolean(show && companyId),
    retry: false,
  });

  useEffect(() => {
    if (queryError) {
      setError(queryError?.message || 'Failed to load cost center types');
    }
  }, [queryError]);

  useEffect(() => {
    if (!show) return;
    reset({ type_name: '' });
    setEditing(null);
    setError('');
    setSearchQuery('');
  }, [show, reset]);

  const filteredTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return types;
    return types.filter((t) => t.type_name?.toLowerCase?.().includes(q));
  }, [types, searchQuery]);

  const onSaveType = async (values) => {
    try {
      setBusy(true);
      setError('');
      if (editing) {
        await costCenterApi.types.update(editing.id, { type_name: values.type_name }, companyId);
        showAlert?.('Type updated successfully', 'success');
      } else {
        await costCenterApi.types.create({ type_name: values.type_name }, companyId);
        showAlert?.('Type added successfully', 'success');
      }
      reset({ type_name: '' });
      setEditing(null);
      await load();
      onChanged?.();
    } catch (err) {
      const msg = handleFormError(err, form, {
        fallbackMessage: 'Failed to save cost center type',
        toast: false,
      });
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (t) => {
    try {
      setBusy(true);
      setError('');
      await costCenterApi.types.delete(t.id, companyId);
      await load();
      onChanged?.();
      showAlert?.('Type deleted', 'success');
    } catch (err) {
      setError(err?.message || 'Failed to delete cost center type');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="md"
      showSubmit={false}
      cancelLabel="Close"
      headerClassName="pb-2"
      footerClassName="py-2"
      bodyClassName="pt-3"
      extraFooterContent={
        <span className="text-muted fs-12 me-auto">
          Showing {filteredTypes.length} of {types.length}
        </span>
      }
      title={
        <span className="d-inline-flex align-items-center gap-2 fs-15">
          <IconifyIcon icon="solar:tag-broken" className="text-primary fs-18" />
          <span>Cost Center Types</span>
          <Badge
            bg="primary"
            className="badge-soft-primary border border-primary border-opacity-25 fs-11 fw-normal"
          >
            {types.length} {types.length === 1 ? 'type' : 'types'}
          </Badge>
        </span>
      }
    >
      {error && (
        <Alert variant="danger" className="mb-3 py-2 fs-13">
          {error}
        </Alert>
      )}

      {canEdit && (
        <div className="mb-3 p-2 bg-light-subtle border rounded">
          {editing && (
            <div className="d-flex align-items-center justify-content-between mb-2 px-1">
              <span className="fs-12 text-muted">
                Editing: <strong className="text-primary">{editing.type_name}</strong>
              </span>
              <AppButton
                variant="link"
                size="sm"
                className="p-0 text-muted fs-12 text-decoration-none"
                onClick={() => {
                  setEditing(null);
                  reset({ type_name: '' });
                }}
              >
                Cancel edit
              </AppButton>
            </div>
          )}
          <FormProvider {...form}>
            <Form onSubmit={handleSubmit(onSaveType)} noValidate>
              <InputGroup hasValidation>
                <InputGroup.Text className="bg-transparent border-end-0 text-muted">
                  <IconifyIcon icon={editing ? 'solar:pen-2-broken' : 'solar:tag-broken'} />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 ps-1"
                  placeholder="Type name (e.g., Department, Project)"
                  isInvalid={Boolean(errors.type_name)}
                  autoFocus={Boolean(editing)}
                  {...register('type_name')}
                />
                <AppButton type="submit" variant="primary" disabled={busy || !watchedName.trim()}>
                  {busy ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <>
                      <IconifyIcon
                        icon={editing ? 'solar:check-circle-broken' : 'solar:plus-broken'}
                        className="me-1"
                      />
                      {editing ? 'Update' : 'Add'}
                    </>
                  )}
                </AppButton>
                {errors.type_name && (
                  <Form.Control.Feedback type="invalid" className="d-block small">
                    {errors.type_name.message}
                  </Form.Control.Feedback>
                )}
              </InputGroup>
            </Form>
          </FormProvider>
        </div>
      )}

      {types.length > 5 && (
        <div className="mb-2">
          <InputGroup size="sm">
            <InputGroup.Text className="bg-transparent text-muted">
              <IconifyIcon icon="solar:magnifer-broken" />
            </InputGroup.Text>
            <Form.Control
              type="text"
              placeholder="Filter types…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <AppButton
                variant="link"
                size="sm"
                className="text-muted p-1 text-decoration-none"
                onClick={() => setSearchQuery('')}
              >
                <IconifyIcon icon="solar:close-circle-broken" />
              </AppButton>
            )}
          </InputGroup>
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" size="sm" />
          <p className="text-muted fs-13 mt-2 mb-0">Loading types…</p>
        </div>
      ) : filteredTypes.length === 0 ? (
        <div className="text-center py-4 border rounded bg-light-subtle">
          <IconifyIcon
            icon="solar:tag-broken"
            className="fs-32 text-muted mb-2 d-block mx-auto"
          />
          <p className="text-muted fs-13 mb-0">
            {searchQuery
              ? 'No matching types found.'
              : 'No types yet. Add your first cost center type above.'}
          </p>
        </div>
      ) : (
        <div
          className="table-responsive border rounded"
          style={{
            maxHeight: '360px',
            minHeight: '200px',
            overflowY: 'auto',
            scrollbarWidth: 'thin',
          }}
        >
          <Table className="align-middle mb-0 table-hover table-nowrap" size="sm">
            <thead className="table-light sticky-top" style={{ zIndex: 2 }}>
              <tr>
                <th style={{ width: 45 }} className="ps-3 text-muted fs-12">
                  #
                </th>
                <th className="fs-12 text-muted fw-semibold">Type Name</th>
                {canEdit && (
                  <th
                    className="text-end pe-3 fs-12 text-muted fw-semibold"
                    style={{ width: 90 }}
                  >
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredTypes.map((t, idx) => (
                <tr key={t.id}>
                  <td className="ps-3 text-muted font-monospace fs-12">{idx + 1}</td>
                  <td>
                    <span className="fw-medium text-dark fs-13">{t.type_name}</span>
                  </td>
                  {canEdit && (
                    <td className="text-end pe-3">
                      <div className="d-inline-flex gap-1">
                        <AppButton
                          variant="soft-primary"
                          size="sm"
                          className="btn-icon p-1"
                          title="Edit Type"
                          onClick={() => {
                            setEditing(t);
                            setValue('type_name', t.type_name || '', { shouldValidate: false });
                          }}
                        >
                          <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
                        </AppButton>
                        <AppButton
                          variant="soft-danger"
                          size="sm"
                          className="btn-icon p-1"
                          title="Delete Type"
                          disabled={busy}
                          onClick={() => remove(t)}
                        >
                          <IconifyIcon
                            icon="solar:trash-bin-minimalistic-broken"
                            className="fs-14"
                          />
                        </AppButton>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </AppModal>
  );
};

export default CostCenterTypeModal;
