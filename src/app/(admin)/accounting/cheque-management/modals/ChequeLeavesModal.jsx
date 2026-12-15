'use client';

import React, { useEffect, useRef } from 'react';
import { Badge, Table } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppModal, showToast } from '@/core';
import { chequeApi } from '../utils/chequeApi';
import { toArray } from '../utils/helper';

const LEAF_COLORS = { AVAILABLE: 'success', USED: 'secondary', VOID: 'danger' };

/** Read-only list of a cheque book's leaves and their status. */
const ChequeLeavesModal = ({ book, onHide }) => {
  const lastErrorAtRef = useRef(0);

  const {
    data: leaves = [],
    isLoading: loading,
    error,
    errorUpdatedAt,
  } = useQuery({
    queryKey: ['cheque-book-leaves', book?.id],
    queryFn: async () => {
      const res = await chequeApi.books.leaves(book.id);
      return toArray(res?.results ?? res?.data ?? res);
    },
    enabled: Boolean(book?.id),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!error || !errorUpdatedAt || lastErrorAtRef.current === errorUpdatedAt) return;
    lastErrorAtRef.current = errorUpdatedAt;
    showToast(error.message || 'Failed to load leaves', 'danger');
  }, [error, errorUpdatedAt]);

  return (
    <AppModal
      show={Boolean(book)}
      onHide={onHide}
      size="md"
      scrollable
      showSubmit={false}
      cancelLabel="Close"
      loading={loading}
      loadingMessage="Loading leaves..."
      title={`Leaves · ${book?.cheque_book_no || ''}`}
    >
      {leaves.length === 0 ? (
        <p className="text-muted text-center mb-0">No leaves.</p>
      ) : (
        <Table size="sm" className="align-middle mb-0">
          <thead>
            <tr>
              <th>Page</th>
              <th>No.</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {leaves.map((l) => (
              <tr key={l.id}>
                <td>{l.cheque_page_number}</td>
                <td>{l.numeric_number}</td>
                <td>
                  <Badge bg={LEAF_COLORS[l.status] || 'secondary'}>{l.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </AppModal>
  );
};

export default ChequeLeavesModal;
