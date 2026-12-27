import React from 'react';
import { Spinner } from 'react-bootstrap';
import EmptySubject from './EmptySubject';

/** In place of the records until there is a pay period to show. */
export default function NoPayPeriod({ loading, error }) {
  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" role="status" aria-label="Loading" />
      </div>
    );
  }
  return (
    <EmptySubject
      icon="solar:calendar-mark-broken"
      title={error ? 'Pay periods could not be loaded' : 'No payroll records yet'}
      message={
        error?.message ||
        'Records appear here once payroll is calculated for a location you can see.'
      }
    />
  );
}
