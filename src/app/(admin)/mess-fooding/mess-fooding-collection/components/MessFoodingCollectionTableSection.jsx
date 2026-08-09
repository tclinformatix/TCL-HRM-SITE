'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Card, CardBody, CardHeader, InputGroup, Form, Badge, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const TableStyles = () => (
  <style jsx global>{`
    .text-underline-hover:hover {
      text-decoration: underline !important;
      text-underline-offset: 4px;
    }
    .quick-add-row {
      background-color: #fcfcfc;
      border-bottom: 1px solid #eee;
    }
  `}</style>
)

function MessFoodingCollectionTableSection({
  data,
  columns,
  actions,
  loading,
  pagination,
  onPageChange,
  pageSize,
  onPageSizeChange,
  searchText = '',
  onSearchChange = () => {},
  onClearSearch = () => {},
  onRowClick,
  rowClassName,
  company,
  payPeriod,
  header,
  selectedPeriodDetails,
  searchDisabled = false,
  hideSearch = false,
  emptyAction = null,
  grandTotalCollection = 0,
  employeeOptions = [],
  onSaveQuickAdd,
  submittingQuickAdd = false,
  isLocked = false,
  canCreate = false,
}) {
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [quickAddData, setQuickAddData] = useState({
    employee: '',
    date: '',
    amount: '',
  })

  useEffect(() => {
    if (showQuickAdd && !quickAddData.date && selectedPeriodDetails?.start_date) {
      setQuickAddData(prev => ({ ...prev, date: selectedPeriodDetails.start_date }))
    }
  }, [showQuickAdd, selectedPeriodDetails, quickAddData.date])

  const handleQuickAddChange = (field, value) => {
    setQuickAddData(prev => ({ ...prev, [field]: value }))
  }

  const handleSave = async (e) => {
    if (e) e.preventDefault()
    if (!quickAddData.employee || !quickAddData.date || !quickAddData.amount) return
    const success = await onSaveQuickAdd(quickAddData)
    if (success) {
      setQuickAddData({ employee: '', date: selectedPeriodDetails?.start_date || '', amount: '' })
    }
  }

  return (
    <Card className="border-0 shadow-sm">
      <TableStyles />
      <CardHeader className="py-2 border-bottom bg-light bg-opacity-50">
        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            {company && payPeriod && header && canCreate && (
              <AppButton 
                variant={showQuickAdd ? "soft-danger" : "soft-primary"} 
                size="sm" 
                className="rounded-pill px-3 py-1 fw-bold border" 
                onClick={() => setShowQuickAdd(!showQuickAdd)}
                disabled={loading}
              >
                <IconifyIcon icon={showQuickAdd ? "solar:close-circle-broken" : "solar:add-circle-bold"} className="me-1" />
                {showQuickAdd ? "Close" : "Quick Add"}
              </AppButton>
            )}
            <small className="text-muted ms-2">
              {company && payPeriod && header && !loading && (
                <>
                  <span className="fw-semibold text-dark">{pagination.totalRecords}</span> records
                </>
              )}
            </small>
          </div>

          <div className="d-flex align-items-center gap-3">
            {company && payPeriod && header && !loading && (
              <Badge bg="warning" className="bg-opacity-10 text-warning fs-13 py-1 px-2 border border-warning border-opacity-10">
                Total: {Number(grandTotalCollection).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </Badge>
            )}

            {!hideSearch && (
              <div style={{ width: 320 }}>
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-light border-end-0">
                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                  </InputGroup.Text>
                  <Form.Control
                    className="border-start-0 bg-light"
                    type="text"
                    placeholder="Search by Employee..."
                    value={searchText}
                    onChange={(e) => onSearchChange(e.target.value)}
                    disabled={!company || searchDisabled}
                    autoComplete="off"
                  />
                  {searchText && (
                    <AppButton variant="outline-secondary" onClick={onClearSearch}>
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </AppButton>
                  )}
                </InputGroup>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardBody className="p-0">
          {showQuickAdd && canCreate && (
            <div className="quick-add-row px-3 py-2 border-bottom">
              <Form onSubmit={handleSave}>
                <Row className="g-2 align-items-center">
                  <Col md={5}>
                    <UniversalSearchableDropdown
                      options={employeeOptions}
                      value={quickAddData.employee}
                      onChange={(e) => handleQuickAddChange('employee', e.target.value)}
                      placeholder="Select Employee"
                      showIcon={false}
                      size="sm"
                      hideLabel
                    />
                  </Col>
                  <Col md={3}>
                    <UniversalDatePicker
                      type="date"
                      size="sm"
                      value={quickAddData.date}
                      onChange={(e) => handleQuickAddChange('date', e.target.value)}
                      min={selectedPeriodDetails?.start_date}
                      max={selectedPeriodDetails?.end_date}
                      required
                    />
                  </Col>
                  <Col md={2}>
                    <Form.Control
                      type="number"
                      size="sm"
                      placeholder="Amount"
                      value={quickAddData.amount}
                      onChange={(e) => handleQuickAddChange('amount', e.target.value)}
                      required
                      min="0"
                    />
                  </Col>
                  <Col md={2}>
                    <AppButton 
                      type="submit"
                      variant="success" 
                      size="sm" 
                      className="w-100 fw-bold py-1" 
                      disabled={submittingQuickAdd || !quickAddData.employee || !quickAddData.date || !quickAddData.amount}
                    >
                      {submittingQuickAdd ? (
                        <span className="spinner-border spinner-border-sm" />
                      ) : (
                        "Save"
                      )}
                    </AppButton>
                  </Col>
                </Row>
              </Form>
            </div>
          )}

          <TableView
            data={data}
            columns={columns}
            actions={actions}
            loading={loading}
            onRowClick={onRowClick}
            rowClassName={rowClassName}
            emptyText={
              !company 
                ? 'Select a company to load records.' 
                : !payPeriod 
                  ? 'Please select a Pay Period.' 
                  : !header
                    ? 'Please select a Mess Fooding Header.'
                    : 'No records found.'
            }
            emptyAction={company && payPeriod && header && !loading ? emptyAction : null}
          />

          {company && payPeriod && header && !loading && data.length > 0 && (
            <div className="p-3 border-top">
              <PaginationBar info={pagination} onPageChange={onPageChange} pageSize={pageSize} onPageSizeChange={onPageSizeChange} />
            </div>
          )}
        </CardBody>
      </Card>
  )
}

export default MessFoodingCollectionTableSection
