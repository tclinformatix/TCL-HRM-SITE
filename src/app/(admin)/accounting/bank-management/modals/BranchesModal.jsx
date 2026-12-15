'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  AppModal,
  IconifyIcon,
  RHFTextInput,
  TableView,
  handleFormError,
  zodResolver,
} from '@/core';
import { bankApi } from '../utils/bankApi';
import { toArray } from '../utils/helper';
import { useBranchesTableConfig } from '../hooks/useBranchesTableConfig';

export const branchFormSchema = z.object({
  branch_code: z.string().max(50).optional().default(''),
  branch_name: z.string().trim().min(1, 'Branch name is required').max(150),
  bank_routing: z.string().max(30).optional().default(''),
  address: z.string().optional().default(''),
  contact_information: z.string().optional().default(''),
});

const EMPTY = {
  branch_code: '',
  branch_name: '',
  bank_routing: '',
  address: '',
  contact_information: '',
};

/**
 * Manage branches for a single bank — list + add (the backend exposes no
 * branch update/delete, so this is intentionally list + create only).
 */
const BranchesModal = ({ show, bank, onHide, showAlert, canCreate = true, onBranchAdded }) => {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const lastErrAtRef = useRef(0);

  const form = useForm({
    resolver: zodResolver(branchFormSchema),
    defaultValues: EMPTY,
  });

  const { reset, handleSubmit } = form;
  const { columns } = useBranchesTableConfig();

  const {
    data: branches = [],
    isFetching: loading,
    error: loadError,
    errorUpdatedAt: loadErrorAt,
    refetch: load,
  } = useQuery({
    queryKey: ['bank-branches', bank?.id],
    queryFn: async () => toArray(await bankApi.branches.listByBank(bank.id)),
    enabled: Boolean(show && bank?.id),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!loadError || !loadErrorAt || lastErrAtRef.current === loadErrorAt) return;
    lastErrAtRef.current = loadErrorAt;
    showAlert?.(loadError.message || 'Failed to load branches', 'danger');
  }, [loadError, loadErrorAt, showAlert]);

  useEffect(() => {
    if (show) {
      reset(EMPTY);
      setError('');
    }
  }, [show, reset]);

  const addBranch = async (values) => {
    if (!bank?.id) return;
    setAdding(true);
    setError('');
    try {
      await bankApi.branches.create({ ...values, bank: bank.id });
      showAlert?.('Branch added', 'success');
      reset(EMPTY);
      load();
      onBranchAdded?.();
    } catch (err) {
      const msg = handleFormError(err, form, {
        fallbackMessage: 'Failed to add branch',
        toast: false,
      });
      setError(msg);
    } finally {
      setAdding(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:map-point-broken" /> Branches — {bank?.name}
        </span>
      }
    >
      {!loading && !branches.length && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>
            This bank has no registered branches. They are optional — accounts can still be created
            with a typed-in branch name — but registering them once lets every account pick a branch
            with its routing number already attached.
          </span>
        </div>
      )}

      {canCreate && (
        <FormProvider {...form}>
          <Form
            onSubmit={handleSubmit(addBranch)}
            noValidate
            className="border rounded p-2 mb-3 bg-light-subtle"
          >
            {error && (
              <Alert variant="danger" className="py-2 mb-2">
                {error}
              </Alert>
            )}
            <Row className="g-2 align-items-end">
              <Col md={3}>
                <RHFTextInput name="branch_code" label="Branch Code" size="sm" />
              </Col>
              <Col md={3}>
                <RHFTextInput name="branch_name" label="Branch Name" size="sm" required />
              </Col>
              <Col md={3}>
                <RHFTextInput name="bank_routing" label="Routing Number" size="sm" maxLength={30} />
              </Col>
              <Col md={3}>
                <RHFTextInput name="contact_information" label="Contact" size="sm" />
              </Col>
              <Col md={10}>
                <RHFTextInput name="address" placeholder="Address (optional)" size="sm" />
              </Col>
              <Col md={2}>
                <AppButton
                  type="submit"
                  size="sm"
                  variant="primary"
                  className="w-100"
                  disabled={adding}
                >
                  <IconifyIcon icon="solar:add-circle-broken" /> {adding ? '…' : 'Add'}
                </AppButton>
              </Col>
            </Row>
          </Form>
        </FormProvider>
      )}

      <TableView
        data={branches}
        columns={columns}
        loading={loading}
        bordered
        showSerial
        emptyText="No branches yet for this bank."
      />
    </AppModal>
  );
};

export default BranchesModal;
