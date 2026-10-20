'use client'

import { Form, Spinner } from 'react-bootstrap'

/** Read-only exchange rate from Accounting → FX Rates, with its date or the lookup error. */
const TransportRateField = ({ rate, asOf, error, loading }) => (
  <Form.Group>
    <Form.Label className="fs-12 text-muted mb-1">Exchange Rate</Form.Label>
    <div className="position-relative">
      <Form.Control
        type="text"
        value={rate != null ? Number(rate).toFixed(3) : ''}
        placeholder={loading ? 'Looking up…' : '—'}
        readOnly
        disabled
        isInvalid={!!error}
      />
      {loading && <Spinner size="sm" className="position-absolute top-50 end-0 translate-middle-y me-2" />}
      <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>
    </div>
    {!error && (
      <Form.Text className="text-muted fs-11">
        Set automatically from Accounting → FX Rates{asOf ? ` (as of ${asOf})` : ''}. Converts transport and
        handling costs to the base currency.
      </Form.Text>
    )}
  </Form.Group>
)

export default TransportRateField
