'use client';

import React, { useEffect, useState } from 'react';
import { Badge, Table } from 'react-bootstrap';
import { AppModal, showToast } from '@/core';
import { chequeApi } from '../utils/chequeApi';
import { toArray } from '../utils/helper';

const LEAF_COLORS = { AVAILABLE: 'success', USED: 'secondary', VOID: 'danger' };

/** Read-only list of a cheque book's leaves and their status. */
const ChequeLeavesModal = ({ book, onHide }) => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!book) {
      setLeaves([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await chequeApi.books.leaves(book.id);
        if (active) setLeaves(toArray(res?.results ?? res?.data ?? res));
      } catch (e) {
        if (active) showToast(e.message || 'Failed to load leaves', 'danger');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [book]);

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
