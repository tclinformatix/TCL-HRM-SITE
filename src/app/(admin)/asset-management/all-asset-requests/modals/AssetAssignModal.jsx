'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'

const AssetAssignModal = ({
  show,
  onHide,
  onAssign,
  company,
  assetOptions = [],
  assetDropdown = {},
  locationOptions = [],
  locationDropdown = {},
  submitting = false,
  error = '',
  requiredDate,
}) => {
  const [formData, setFormData] = useState({
    asset: '',
    location: '',
    assignment_date: '',
    remarks: '',
  })

  useEffect(() => {
    if (show) {
      const defaultDate = requiredDate
        ? String(requiredDate).split('T')[0]
        : new Date().toISOString().split('T')[0]
      setFormData({
        asset: '',
        location: '',
        assignment_date: defaultDate,
        remarks: '',
      })
    }
  }, [show, requiredDate])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onAssign({
      asset: Number(formData.asset),
      location: Number(formData.location),
      assignment_date: formData.assignment_date,
      remarks: formData.remarks.trim(),
    })
  }

  const formattedAssetOptions = useOpt(assetOptions, 'asset_pk', (item) => `${item.asset_name} (${item.asset_code || 'N/A'})`)
  const formattedLocationOptions = useOpt(locationOptions, 'id', 'location_name')

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title>Assign Asset</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          
          <Row className="g-3">
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Select Asset"
                required
                {...assetDropdown}
                options={formattedAssetOptions}
                value={formData.asset}
                onChange={(e) => handleChange('asset', e.target.value)}
                placeholder="Select an available asset..."
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Location"
                required
                {...locationDropdown}
                options={formattedLocationOptions}
                value={formData.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="Select assignment location..."
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Assignment Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={formData.assignment_date}
                  onChange={(e) => handleChange('assignment_date', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formData.remarks}
                  onChange={(e) => handleChange('remarks', e.target.value)}
                  placeholder="Any additional notes..."
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting || !formData.asset || !formData.location}>
            {submitting ? <Spinner animation="border" size="sm" className="" /> : null}
            Process Assignment
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetAssignModal
