import React from 'react'
import { Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { savedLabel } from '../utils/savedLabel'

const JournalsConfigSection = ({
  isEditing,
  formData,
  config,
  journalOptions,
  journalDropdown = {},
  onFormChange,
}) => {
  return (
    <>
      <Col md={12} className="mt-4">
        <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-3">
          <IconifyIcon icon="solar:notebook-broken" className="text-primary fs-20" />
          <h6 className="text-primary mb-0 fw-bold">Journals Configuration</h6>
        </div>
      </Col>

      <Col md={4}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Default GRN Journal <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...journalDropdown}
              options={journalOptions}
              value={formData.default_grn_journal}
              initialLabel={savedLabel(config, formData, 'default_grn_journal')}
              onChange={(e) => onFormChange('default_grn_journal', e.target.value)}
              placeholder="Select GRN Journal"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.default_grn_journal_name
                ? `${config.default_grn_journal_name} ${config.default_grn_journal_category ? `(${config.default_grn_journal_category})` : ''}`
                : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={4}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Debit Note Journal <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...journalDropdown}
              options={journalOptions}
              value={formData.debit_note_journal}
              initialLabel={savedLabel(config, formData, 'debit_note_journal')}
              onChange={(e) => onFormChange('debit_note_journal', e.target.value)}
              placeholder="Select Debit Note Journal"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.debit_note_journal_name
                ? `${config.debit_note_journal_name} ${config.debit_note_journal_category ? `(${config.debit_note_journal_category})` : ''}`
                : '—'}
            </div>
          )}
        </Form.Group>
      </Col>

      <Col md={4}>
        <Form.Group>
          <Form.Label className="text-muted fs-12 mb-1">
            Vendor Bill Journal <span className="text-danger">*</span>
          </Form.Label>
          {isEditing ? (
            <UniversalSearchableDropdown
              {...journalDropdown}
              options={journalOptions}
              value={formData.vendor_bill_journal}
              initialLabel={savedLabel(config, formData, 'vendor_bill_journal')}
              onChange={(e) => onFormChange('vendor_bill_journal', e.target.value)}
              placeholder="Select Vendor Bill Journal"
              showIcon={false}
              required
            />
          ) : (
            <div className="fw-semibold text-dark fs-13 py-1">
              {config?.vendor_bill_journal_name
                ? `${config.vendor_bill_journal_name} ${config.vendor_bill_journal_category ? `(${config.vendor_bill_journal_category})` : ''}`
                : '—'}
            </div>
          )}
        </Form.Group>
      </Col>
    </>
  )
}

export default JournalsConfigSection
