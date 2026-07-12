'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Form, Alert, Spinner, Card, CardBody, Badge, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useRef, useEffect } from 'react';

/**
 * BulkUploadModal Component
 * Modal for bulk uploading loans via Excel file
 */
const BulkUploadModal = ({
    show,
    onHide,
    onDownloadTemplate,
    onUploadFile,
    uploadLoading,
    uploadResult,
    setUploadResult
}) => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadError, setUploadError] = useState('');
    const fileInputRef = useRef(null);

    useEffect(() => {
        if (!show) {
            setSelectedFile(null);
            setUploadError('');
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    }, [show]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const fileExtension = file.name.split('.').pop().toLowerCase();
            if (fileExtension === 'xlsx' || fileExtension === 'xls') {
                setSelectedFile(file);
                setUploadError('');
            } else {
                setSelectedFile(null);
                setUploadError('Please select a valid Excel file (.xlsx or .xls)');
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            }
        }
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            setUploadError('Please select a file to upload');
            return;
        }

        try {
            await onUploadFile(selectedFile);
            setSelectedFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        } catch (error) {
            setUploadError(error.message);
        }
    };

    const handleClose = () => {
        onHide();
    };

    return (
        <Modal show={show} onHide={handleClose} size="xl" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:upload-square-broken" className="me-2" />
                    Bulk Upload Loans
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {/* Instructions */}
                <Alert variant="info" className="mb-3">
                    <h6 className="alert-heading">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Instructions
                    </h6>
                    <ol className="mb-0 ps-3">
                        <li>Download the Excel template by clicking the button below</li>
                        <li>Fill in the loan details following the template format</li>
                        <li>Upload the completed Excel file</li>
                        <li>All successfully created loans will be <strong>auto-approved</strong></li>
                    </ol>
                </Alert>

                {/* Download Template Button */}
                <div className="mb-4 text-center">
                    <AppButton
                        variant="outline-primary"
                        onClick={onDownloadTemplate}
                        disabled={uploadLoading}
                    >
                        <IconifyIcon icon="solar:download-minimalistic-broken" className="me-2" />
                        Download Excel Template
                    </AppButton>
                </div>

                <hr />

                {/* File Upload */}
                <Form.Group className="mb-3">
                    <Form.Label className="fw-bold">Upload Completed Excel File</Form.Label>
                    <Form.Control
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleFileChange}
                        disabled={uploadLoading}
                    />
                    <Form.Text className="text-muted">
                        Accepted formats: .xlsx, .xls
                    </Form.Text>
                </Form.Group>

                {/* Selected File Info */}
                {selectedFile && (
                    <Alert variant="success">
                        <IconifyIcon icon="solar:file-check-broken" className="me-2" />
                        Selected: <strong>{selectedFile.name}</strong> ({(selectedFile.size / 1024).toFixed(2)} KB)
                    </Alert>
                )}

                {/* Upload Error */}
                {uploadError && (
                    <Alert variant="danger">
                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                        {uploadError}
                    </Alert>
                )}

                {/* Upload Result */}
                {uploadResult && (
                    <Card className="border-success mt-3">
                        <CardBody>
                            <h6 className="text-success mb-3">
                                <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                Upload Completed
                            </h6>
                            
                            {/* Summary */}
                            <div className="d-flex gap-3 mb-3">
                                <Badge bg="primary" className="p-2">
                                    Total: {uploadResult.summary?.total_processed || 0}
                                </Badge>
                                <Badge bg="success" className="p-2">
                                    Success: {uploadResult.summary?.successful || 0}
                                </Badge>
                                <Badge bg="danger" className="p-2">
                                    Failed: {uploadResult.summary?.failed || 0}
                                </Badge>
                            </div>

                            <p className="mb-3">{uploadResult.message}</p>

                            {/* Created Loans */}
                            {uploadResult.created_loans && uploadResult.created_loans.length > 0 && (
                                <div className="mb-3">
                                    <h6 className="text-success">Successfully Created Loans:</h6>
                                    <div style={{
 maxHeight: '200px',
overflowY: 'auto' 
}}>
                                        <Table size="sm" bordered hover>
                                            <thead className="bg-light sticky-top">
                                                <tr>
                                                    <th>Row</th>
                                                    <th>Employee ID</th>
                                                    <th>Loan Type</th>
                                                    <th>Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {uploadResult.created_loans.map((loan, idx) => (
                                                    <tr key={idx}>
                                                        <td>{loan.row}</td>
                                                        <td>{loan.employee_id}</td>
                                                        <td>{loan.loan_type}</td>
                                                        <td>৳{loan.loan_amount.toLocaleString()}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                </div>
                            )}

                            {/* Failed Rows */}
                            {uploadResult.failed_rows && uploadResult.failed_rows.length > 0 && (
                                <div>
                                    <h6 className="text-danger">Failed Rows:</h6>
                                    <div style={{
 maxHeight: '200px',
overflowY: 'auto' 
}}>
                                        <Table size="sm" bordered hover>
                                            <thead className="bg-light sticky-top">
                                                <tr>
                                                    <th>Row</th>
                                                    <th>Employee ID</th>
                                                    <th>Error</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {uploadResult.failed_rows.map((row, idx) => (
                                                    <tr key={idx}>
                                                        <td>{row.row}</td>
                                                        <td>{row.employee_id}</td>
                                                        <td className="text-danger">{row.error}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                </div>
                            )}
                        </CardBody>
                    </Card>
                )}
            </Modal.Body>
            <Modal.Footer>
                <AppButton variant="secondary" onClick={handleClose} disabled={uploadLoading}>
                    {uploadResult ? 'Close' : 'Cancel'}
                </AppButton>
                {!uploadResult && (
                    <AppButton
                        variant="primary"
                        onClick={handleUpload}
                        disabled={uploadLoading || !selectedFile}
                    >
                        {uploadLoading ? (
                            <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Uploading...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:upload-square-broken" className="me-2" />
                                Upload File
                            </>
                        )}
                    </AppButton>
                )}
            </Modal.Footer>
        </Modal>
    );
};

export default BulkUploadModal;