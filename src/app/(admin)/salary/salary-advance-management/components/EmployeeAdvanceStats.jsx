import React, { useState } from 'react';
import { Row, Col, Card, CardHeader, CardBody, Collapse, Modal } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import TableView from '@/components/table/TableView';

const EmployeeAdvanceStats = ({ allStats, currentStats, loading }) => {
  const [openAll, setOpenAll] = useState(true);
  const [openCurrent, setOpenCurrent] = useState(true);

  // Modal state for viewing recoveries of past advances
  const [showRecoveriesModal, setShowRecoveriesModal] = useState(false);
  const [selectedAdvance, setSelectedAdvance] = useState(null);

  const handleOpenRecoveries = (adv) => {
    setSelectedAdvance(adv);
    setShowRecoveriesModal(true);
  };

  if (loading) {
    return (
      <Card className="border shadow-none mb-3">
        <CardBody className="d-flex justify-content-center align-items-center py-4">
          <div className="spinner-border text-primary spinner-border-sm" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <span className="ms-2 text-muted fw-medium fs-13">Loading employee statistics...</span>
        </CardBody>
      </Card>
    );
  }

  const allSummary = allStats?.summary || { total_taken: 0, total_recovered: 0, total_outstanding: 0 };
  const history = allStats?.history || [];
  const currentAdvance = currentStats?.current_advance;

  // Columns for Past Advances Table
  const pastAdvancesColumns = [
    {
      key: 'id',
      label: 'ID',
      render: (val) => <span className="fw-semibold text-primary">#{val}</span>
    },
    {
      key: 'advance_date',
      label: 'Advance Date',
      render: (val) => formatDate(val)
    },
    {
      key: 'advance_amount',
      label: 'Amount',
      align: 'end',
      render: (val) => <span className="fw-semibold">{formatCurrency(val)}</span>
    },
    {
      key: 'recovery_installments',
      label: 'Installments',
      align: 'end',
      render: (val, record) => `${val} Inst. (${formatCurrency(record.installment_amount)}/mo)`
    },
    {
      key: 'total_recovered',
      label: 'Recovered',
      align: 'end',
      render: (val) => <span className="text-success fw-medium">{formatCurrency(val)}</span>
    },
    {
      key: 'remaining_balance',
      label: 'Outstanding',
      align: 'end',
      render: (val) => <span className="text-danger fw-medium">{formatCurrency(val)}</span>
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center'
    },
    {
      key: 'recoveries_action',
      label: 'Recoveries Details',
      align: 'center',
      render: (_, record) => {
        if (!record.recoveries || record.recoveries.length === 0) {
          return <span className="text-muted fs-12">No Recoveries</span>;
        }
        return (
          <button
            type="button"
            className="btn btn-sm btn-soft-primary d-inline-flex align-items-center gap-1 py-1 px-2.5"
            onClick={() => handleOpenRecoveries(record)}
          >
            <IconifyIcon icon="solar:list-down-minimalistic-bold-duotone" className="fs-14" />
            <span>{record.recoveries.length} Rec.</span>
          </button>
        );
      }
    }
  ];

  // Columns for Recoveries (used in both Current section and Modal)
  const recoveriesColumns = [
    {
      key: 'recovery_date',
      label: 'Recovery Date',
      render: (val) => formatDate(val)
    },
    {
      key: 'pay_period_name',
      label: 'Pay Period',
      render: (val) => <span className="fw-medium text-dark">{val || '—'}</span>
    },
    {
      key: 'amount_recovered',
      label: 'Amount Recovered',
      align: 'end',
      render: (val) => <span className="fw-semibold text-success">{formatCurrency(val)}</span>
    },
    {
      key: 'remarks',
      label: 'Remarks',
      render: (val) => val || '—'
    }
  ];

  return (
    <div className="d-flex flex-column gap-3 mb-3">
      {/* 1. Past Salary Advances */}
      <Card className="border shadow-none mb-0">
        <CardHeader
          className="bg-light py-2.5 d-flex align-items-center justify-content-between cursor-pointer border-bottom-0"
          onClick={() => setOpenAll(!openAll)}
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          <div className="d-flex align-items-center gap-2">
            <div className="bg-primary bg-opacity-10 text-primary rounded-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
              <IconifyIcon icon="solar:graph-up-bold-duotone" className="fs-18 text-primary" />
            </div>
            <div>
              <h6 className="mb-0 fw-semibold text-dark fs-13">Employee Past Salary Advances</h6>
              <small className="text-muted fs-11">Historical stats and summary of past advances</small>
            </div>
          </div>
          <IconifyIcon
            icon={openAll ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"}
            className="fs-16 text-muted"
          />
        </CardHeader>
        <Collapse in={openAll}>
          <div>
            <CardBody className="p-3 pt-2">
              {/* Past KPI Cards */}
              <Row className="g-3 mb-3">
                <Col xl={4} md={4} sm={12}>
                  <Card className="card-animate border shadow-none h-100 mb-0 bg-light bg-opacity-40">
                    <CardBody className="p-3 d-flex align-items-center">
                      <div className="avatar-sm bg-primary bg-opacity-10 rounded-3 text-primary d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                        <IconifyIcon icon="solar:wallet-money-bold-duotone" className="fs-22" />
                      </div>
                      <div className="flex-grow-1">
                        <p className="text-muted mb-0 fs-12 fw-medium">Past Total Taken</p>
                        <h4 className="mb-0 text-primary fw-bold mt-1 fs-16">
                          {formatCurrency(allSummary.total_taken)}
                        </h4>
                      </div>
                    </CardBody>
                  </Card>
                </Col>

                <Col xl={4} md={4} sm={12}>
                  <Card className="card-animate border shadow-none h-100 mb-0 bg-light bg-opacity-40">
                    <CardBody className="p-3 d-flex align-items-center">
                      <div className="avatar-sm bg-success bg-opacity-10 rounded-3 text-success d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                        <IconifyIcon icon="solar:restart-circle-bold-duotone" className="fs-22" />
                      </div>
                      <div className="flex-grow-1">
                        <p className="text-muted mb-0 fs-12 fw-medium">Past Total Recovered</p>
                        <h4 className="mb-0 text-success fw-bold mt-1 fs-16">
                          {formatCurrency(allSummary.total_recovered)}
                        </h4>
                      </div>
                    </CardBody>
                  </Card>
                </Col>

                <Col xl={4} md={4} sm={12}>
                  <Card className="card-animate border shadow-none h-100 mb-0 bg-light bg-opacity-40">
                    <CardBody className="p-3 d-flex align-items-center">
                      <div className="avatar-sm bg-danger bg-opacity-10 rounded-3 text-danger d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                        <IconifyIcon icon="solar:info-square-bold-duotone" className="fs-22" />
                      </div>
                      <div className="flex-grow-1">
                        <p className="text-muted mb-0 fs-12 fw-medium">Past Total Outstanding</p>
                        <h4 className="mb-0 text-danger fw-bold mt-1 fs-16">
                          {formatCurrency(allSummary.total_outstanding)}
                        </h4>
                      </div>
                    </CardBody>
                  </Card>
                </Col>
              </Row>

              {/* History Table */}
              <h6 className="fs-12 text-dark fw-bold mb-2 text-uppercase tracking-wider">Past Advances</h6>
              <div className="border rounded bg-white">
                <TableView
                  data={history}
                  columns={pastAdvancesColumns}
                  actions={[]}
                  loading={false}
                  emptyText="No salary advance history found for this employee."
                  showSerial={true}
                  striped={false}
                  bordered={true}
                />
              </div>
            </CardBody>
          </div>
        </Collapse>
      </Card>

      {/* 2. Current Salary Advance Statistics */}
      {currentAdvance && (
        <Card className="border shadow-none mb-0">
          <CardHeader
            className="bg-light py-2.5 d-flex align-items-center justify-content-between cursor-pointer border-bottom-0"
            onClick={() => setOpenCurrent(!openCurrent)}
            style={{ cursor: 'pointer', userSelect: 'none' }}
          >
            <div className="d-flex align-items-center gap-2">
              <div className="bg-info bg-opacity-10 text-info rounded-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                <IconifyIcon icon="solar:stars-line-bold-duotone" className="fs-18 text-info" />
              </div>
              <div>
                <h6 className="mb-0 fw-semibold text-dark fs-13">Current Salary Advance Statistics</h6>
                <small className="text-muted fs-11">Breakdown of recovery status and details for this advance</small>
              </div>
            </div>
            <IconifyIcon
              icon={openCurrent ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"}
              className="fs-16 text-muted"
            />
          </CardHeader>
          <Collapse in={openCurrent}>
            <div>
              <CardBody className="p-3 pt-2">
                <Row className="g-3 mb-3">
                  <Col xl={3} md={6} sm={12}>
                    <Card className="card-animate border shadow-none h-100 mb-0 bg-light bg-opacity-40">
                      <CardBody className="p-3">
                        <p className="text-muted mb-0 fs-12 fw-medium">Advance Date</p>
                        <h5 className="mb-0 text-dark fw-bold mt-1 fs-14">
                          {formatDate(currentAdvance.advance_date)}
                        </h5>
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xl={3} md={6} sm={12}>
                    <Card className="card-animate border shadow-none h-100 mb-0 bg-light bg-opacity-40">
                      <CardBody className="p-3">
                        <p className="text-muted mb-0 fs-12 fw-medium">Advance Amount</p>
                        <h5 className="mb-0 text-primary fw-bold mt-1 fs-15">
                          {formatCurrency(currentAdvance.advance_amount)}
                        </h5>
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xl={3} md={6} sm={12}>
                    <Card className="card-animate border shadow-none h-100 mb-0 bg-light bg-opacity-40">
                      <CardBody className="p-3">
                        <p className="text-muted mb-0 fs-12 fw-medium">Total Recovered</p>
                        <h5 className="mb-0 text-success fw-bold mt-1 fs-15">
                          {formatCurrency(currentAdvance.total_recovered)}
                        </h5>
                      </CardBody>
                    </Card>
                  </Col>

                  <Col xl={3} md={6} sm={12}>
                    <Card className="card-animate border shadow-none h-100 mb-0 bg-light bg-opacity-40">
                      <CardBody className="p-3">
                        <p className="text-muted mb-0 fs-12 fw-medium">Remaining Balance</p>
                        <h5 className="mb-0 text-danger fw-bold mt-1 fs-15">
                          {formatCurrency(currentAdvance.remaining_balance)}
                        </h5>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>

                <h6 className="fs-12 text-dark fw-bold mb-2 text-uppercase tracking-wider">Current Advance Recoveries</h6>
                <div className="border rounded bg-white">
                  <TableView
                    data={currentAdvance.recoveries || []}
                    columns={recoveriesColumns}
                    actions={[]}
                    loading={false}
                    emptyText="No recovery payments received for this advance yet."
                    showSerial={true}
                    striped={false}
                    bordered={true}
                  />
                </div>
              </CardBody>
            </div>
          </Collapse>
        </Card>
      )}

      {/* Modal for viewing Past Advance Recoveries */}
      <Modal
        show={showRecoveriesModal}
        onHide={() => setShowRecoveriesModal(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton className="bg-light">
          <Modal.Title className="fs-14 fw-bold text-dark mb-0">
            Recoveries Log for Advance #{selectedAdvance?.id}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-3">
          <div className="mb-3 d-flex flex-wrap gap-4 bg-light bg-opacity-50 p-2.5 rounded border border-light-subtle">
            <div>
              <span className="text-muted fs-11 d-block fw-medium text-uppercase">Advance Amount</span>
              <span className="fw-bold text-primary fs-14">{formatCurrency(selectedAdvance?.advance_amount)}</span>
            </div>
            <div className="border-start ps-4">
              <span className="text-muted fs-11 d-block fw-medium text-uppercase">Total Recovered</span>
              <span className="fw-bold text-success fs-14">{formatCurrency(selectedAdvance?.total_recovered)}</span>
            </div>
            <div className="border-start ps-4">
              <span className="text-muted fs-11 d-block fw-medium text-uppercase">Remaining Balance</span>
              <span className="fw-bold text-danger fs-14">{formatCurrency(selectedAdvance?.remaining_balance)}</span>
            </div>
          </div>
          
          <h6 className="fs-12 text-dark fw-bold mb-2 text-uppercase tracking-wider">Recoveries List</h6>
          <div className="border rounded bg-white">
            <TableView
              data={selectedAdvance?.recoveries || []}
              columns={recoveriesColumns}
              actions={[]}
              loading={false}
              emptyText="No recoveries recorded for this advance."
              showSerial={true}
              striped={false}
              bordered={true}
            />
          </div>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default EmployeeAdvanceStats;
