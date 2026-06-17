import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { Badge, Card, CardBody, CardHeader, Col, Modal, Row, Spinner, Table, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton';

const ViewLayerModal = ({ show, onHide, layer, loading, error = "" }) => (
    <Modal show={show} onHide={onHide} size="lg" centered>
        <Modal.Header closeButton>
            <Modal.Title>
                <IconifyIcon icon="solar:eye-broken" className="me-2" />
                Layer Details
            </Modal.Title>
        </Modal.Header>

        <Modal.Body>
            {error != "" && 
                <Row>
                    <Col xl={12}>
                        <Alert
                            variant="danger"
                            //dismissible
                            //onClose={() => setMessage(EMPTY_MESSAGE)}
                            className="d-flex align-items-center gap-2"
                        >
                            <IconifyIcon
                                icon={"solar:danger-circle-broken"}
                                className="fs-18 flex-shrink-0"
                            />
                            {error}
                        </Alert>
                    </Col>
                </Row>
            }
            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2 text-muted">Loading details…</p>
                </div>
            ) : layer ? (
                <>
                    <Row className="mb-3 g-3">
                        <Col md={4}>
                            <small className="text-muted d-block">Layer Name</small>
                            <span className="fw-semibold">{layer.name}</span>
                        </Col>
                        <Col md={4}>
                            <small className="text-muted d-block">Layer Number</small>
                            <Badge bg="primary" className="fs-6">Layer {layer.layer_number}</Badge>
                        </Col>
                        <Col md={4}>
                            <small className="text-muted d-block">Engine</small>
                            <span className="fw-semibold">{layer.engine_name}</span>
                        </Col>
                    </Row>

                    <Card className="border">
                        <CardHeader className="bg-light py-2">
                            <h6 className="mb-0">
                                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                                Signatories
                                <Badge bg="success" className="ms-2">{layer.signatories?.length ?? 0}</Badge>
                            </h6>
                        </CardHeader>
                        <CardBody className="p-0">
                            {layer.signatories?.length ? (
                                <Table size="sm" className="mb-0" hover>
                                    <thead className="bg-light-subtle">
                                        <tr>
                                            <th>#</th>
                                            <th>Employee ID</th>
                                            <th>Name</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {layer.signatories.map((emp, idx) => (
                                            <tr key={emp.employee_id}>
                                                <td className="text-muted">{idx + 1}</td>
                                                <td><Badge bg="info">{emp.employee_id}</Badge></td>
                                                <td>{emp.employee_full_name}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            ) : (
                                <p className="text-muted text-center py-3 mb-0">No signatories assigned.</p>
                            )}
                        </CardBody>
                    </Card>

                    <div className="mt-3">
                        <small className="text-muted">
                            <strong>Created:</strong> {new Date(layer.created_at).toLocaleString()}<br />
                            <strong>Updated:</strong> {new Date(layer.updated_at).toLocaleString()}
                        </small>
                    </div>
                </>
            ) : (
                <p className="text-muted text-center py-3">No data available.</p>
            )}
        </Modal.Body>

        <Modal.Footer>
            <AppButton variant="outline-secondary" onClick={onHide}>
                <IconifyIcon icon="solar:close-circle-broken" />
                Close
            </AppButton>
        </Modal.Footer>
    </Modal>
);

export default ViewLayerModal;