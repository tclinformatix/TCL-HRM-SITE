'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Alert, Card, CardBody, Col, Modal, Row, Spinner } from 'react-bootstrap';
import { AppButton, IconifyIcon, showToast } from '@/core';
import { generateDocumentsApi } from '../utils/generateDocumentsApi';
import { toNewEmployeeDocPayload } from '../schemas/generateDocumentsSchema';
import ExistingEmployeeSelector from './ExistingEmployeeSelector';
import NewEmployeeDocForm from './NewEmployeeDocForm';

const EMPTY_ARRAY = [];
const NEW_EMP_FORM_ID = 'generate-new-employee-doc-form';

export default function GenerateDocumentModal({
  show,
  onHide,
  template = null,
  employees = EMPTY_ARRAY,
  employeesLoading = false,
  employeesError = null,
  onRetryEmployees = null,
  companies = EMPTY_ARRAY,
  locations = EMPTY_ARRAY,
  departments = EMPTY_ARRAY,
  designations = EMPTY_ARRAY,
  dropdownError = null,
  onRetryDropdowns = null,
  salaryStructures = EMPTY_ARRAY,
  salaryStructuresLoading = false,
  salaryStructuresError = null,
  onRetrySalaryStructures = null,
  onEmployeeCreated = null,
}) {
  const [step, setStep] = useState('type'); // 'type' | 'selection'
  const [generationType, setGenerationType] = useState(''); // 'existing' | 'new'
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingDownload, setPendingDownload] = useState(null);
  const [result, setResult] = useState(null);

  const sessionRef = useRef(0);

  useEffect(() => {
    sessionRef.current += 1;
    setStep('type');
    setGenerationType('');
    setSelectedEmployeeIds([]);
    setSubmitting(false);
    setErrorMessage('');
    setPendingDownload(null);
    setResult(null);
  }, [show, template?.id]);

  const handleClose = () => {
    if (submitting) return;
    sessionRef.current += 1;
    onHide?.();
  };

  const handleSelectType = (type) => {
    setGenerationType(type);
    setStep('selection');
    setSelectedEmployeeIds([]);
    setPendingDownload(null);
    setErrorMessage('');
  };

  const handleBack = () => {
    if (submitting) return;
    setStep('type');
    setGenerationType('');
    setSelectedEmployeeIds([]);
    setPendingDownload(null);
    setErrorMessage('');
  };

  const handleToggleEmployee = (employeeId) => {
    setPendingDownload(null);
    setSelectedEmployeeIds((prev) =>
      prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId]
    );
  };

  const executeDownload = async (downloadSpec, activeSession) => {
    const summary = await generateDocumentsApi.downloadAppointmentDocx(
      downloadSpec.payload,
      downloadSpec.fallbackFilename
    );
    if (sessionRef.current !== activeSession) return;

    setPendingDownload(null);

    if (downloadSpec.isBulk) {
      const hasCounts = summary.successful !== null || summary.failed !== null;
      const failedCount = summary.failed ?? 0;
      const message = hasCounts
        ? `Successfully generated document(s).${failedCount > 0 ? ` ${failedCount} failed.` : ''}`
        : 'Documents generated and downloaded successfully.';

      setResult({
        message,
        successCount: summary.successful,
        failedCount: summary.failed,
        errors: null,
      });

      const toastMsg = hasCounts
        ? `Documents generated: ${summary.successful ?? 0} successful${
            failedCount > 0 ? `, ${failedCount} failed` : ''
          }`
        : message;
      showToast(toastMsg, failedCount > 0 ? 'warning' : 'success');
    } else {
      const message = downloadSpec.successMessage;
      setResult({ message, successCount: 1, failedCount: 0, errors: null });
      showToast(message, 'success');
    }
  };

  const handleRetryDownload = async () => {
    if (!pendingDownload || submitting) return;
    const activeSession = sessionRef.current;
    setSubmitting(true);
    setErrorMessage('');
    try {
      await executeDownload(pendingDownload, activeSession);
    } catch (err) {
      if (sessionRef.current !== activeSession) return;
      const msg = err?.message || 'Failed to download document. Please retry.';
      setErrorMessage(msg);
      showToast(msg, 'danger');
    } finally {
      if (sessionRef.current === activeSession) {
        setSubmitting(false);
      }
    }
  };

  const handleGenerateForExisting = async () => {
    if (!template?.id) return;
    if (selectedEmployeeIds.length === 0) {
      setErrorMessage('Please select at least one employee.');
      return;
    }

    const activeSession = sessionRef.current;
    setSubmitting(true);
    setErrorMessage('');

    try {
      const isSingle = selectedEmployeeIds.length === 1;
      const createPayload = isSingle
        ? { employee_id: selectedEmployeeIds[0], template: Number(template.id) }
        : { employee_ids: selectedEmployeeIds, template: Number(template.id) };

      const createData = await generateDocumentsApi.createForExistingEmployee(createPayload);
      if (sessionRef.current !== activeSession) return;

      const downloadSpec = isSingle
        ? {
            payload: { document_generation_id: createData?.data?.id ?? createData?.id },
            fallbackFilename: `${
              createData?.data?.document_number || createData?.document_number || 'document'
            }.docx`,
            isBulk: false,
            successMessage: createData?.message || 'Document generated and downloaded successfully!',
          }
        : {
            payload: {
              document_generation_ids: (createData?.results || [])
                .map((doc) => doc.id)
                .filter(Boolean),
            },
            fallbackFilename: 'documents.zip',
            isBulk: true,
            successMessage: 'Documents generated and downloaded successfully.',
          };

      setPendingDownload(downloadSpec);
      await executeDownload(downloadSpec, activeSession);
    } catch (err) {
      if (sessionRef.current !== activeSession) return;
      const msg = err?.message || 'Failed to generate documents. Please try again.';
      setErrorMessage(msg);
      showToast(msg, 'danger');
    } finally {
      if (sessionRef.current === activeSession) {
        setSubmitting(false);
      }
    }
  };

  const handleGenerateForNewEmployee = async (values) => {
    if (!template?.id) return;
    const activeSession = sessionRef.current;
    setSubmitting(true);
    setErrorMessage('');

    try {
      const payload = toNewEmployeeDocPayload(values, template.id);
      const createData = await generateDocumentsApi.createForNewEmployee(payload);
      // Always invalidate cached employee list once the new employee record is created on the server.
      onEmployeeCreated?.();
      if (sessionRef.current !== activeSession) return;

      const docId = createData?.id ?? createData?.data?.id;
      const docNumber = createData?.document_number || createData?.data?.document_number || 'document';
      const downloadSpec = {
        payload: { document_generation_id: docId },
        fallbackFilename: `${docNumber}.docx`,
        isBulk: false,
        successMessage: 'New employee created and document generated successfully!',
      };

      setPendingDownload(downloadSpec);
      await executeDownload(downloadSpec, activeSession);
    } catch (err) {
      if (sessionRef.current !== activeSession) return;
      const msg = err?.message || 'Failed to create employee and generate document.';
      setErrorMessage(msg);
      showToast(msg, 'danger');
    } finally {
      if (sessionRef.current === activeSession) {
        setSubmitting(false);
      }
    }
  };

  return (
    <Modal
      show={show}
      onHide={handleClose}
      backdrop={submitting ? 'static' : true}
      keyboard={!submitting}
      size="lg"
      centered
    >
      <Modal.Header closeButton={!submitting}>
        <Modal.Title className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-add-broken" className="text-primary" />
          <span>Generate: {template?.name}</span>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {result ? (
          <div>
            <Alert variant="success">
              <h6 className="alert-heading d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:check-circle-broken" />
                <span>Document Generation Complete!</span>
              </h6>
              <p className="mb-0">{result.message}</p>
            </Alert>

            {Array.isArray(result.errors) && result.errors.length > 0 && (
              <Alert variant="warning" className="mt-3">
                <h6 className="alert-heading d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:danger-triangle-broken" />
                  <span>Some Issues Occurred</span>
                </h6>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {result.errors.map((errText, idx) => (
                    <div key={idx} className="small mb-1">
                      • {errText}
                    </div>
                  ))}
                </div>
              </Alert>
            )}

            <div className="text-center mt-3">
              <AppButton type="button" variant="primary" onClick={handleClose}>
                Close
              </AppButton>
            </div>
          </div>
        ) : step === 'type' ? (
          <div>
            <Alert variant="info" className="mb-4">
              <h6 className="alert-heading d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:info-circle-broken" />
                <span>Document Generation</span>
              </h6>
              <p className="mb-0">Select employee type for document generation.</p>
            </Alert>

            <Row className="g-3">
              <Col md={6}>
                <Card
                  as="button"
                  type="button"
                  className="h-100 w-100 border-2 hover-card text-center bg-body p-0"
                  onClick={() => handleSelectType('existing')}
                >
                  <CardBody className="p-4">
                    <IconifyIcon
                      icon="solar:users-group-rounded-broken"
                      className="fs-48 text-primary mb-3"
                    />
                    <h5 className="mb-2">Existing Employees</h5>
                    <p className="text-muted mb-0">Generate documents for existing employees</p>
                  </CardBody>
                </Card>
              </Col>
              <Col md={6}>
                <Card
                  as="button"
                  type="button"
                  className="h-100 w-100 border-2 hover-card text-center bg-body p-0"
                  onClick={() => handleSelectType('new')}
                >
                  <CardBody className="p-4">
                    <IconifyIcon
                      icon="solar:user-plus-broken"
                      className="fs-48 text-success mb-3"
                    />
                    <h5 className="mb-2">New Employee</h5>
                    <p className="text-muted mb-0">Create employee with document</p>
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </div>
        ) : (
          <div>
            {errorMessage && (
              <Alert variant="danger" className="mb-3">
                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                {errorMessage}
              </Alert>
            )}

            <AppButton
              type="button"
              variant="outline-secondary"
              size="sm"
              className="mb-3"
              disabled={submitting}
              onClick={handleBack}
            >
              <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
              Back
            </AppButton>

            {generationType === 'existing' ? (
              <ExistingEmployeeSelector
                employees={employees}
                employeesLoading={employeesLoading}
                employeesError={employeesError}
                onRetryEmployees={onRetryEmployees}
                companies={companies}
                locations={locations}
                departments={departments}
                selectedEmployeeIds={selectedEmployeeIds}
                onToggle={handleToggleEmployee}
                onSelectAll={(ids) => {
                  setPendingDownload(null);
                  setSelectedEmployeeIds(ids);
                }}
                onDeselectAll={() => {
                  setPendingDownload(null);
                  setSelectedEmployeeIds([]);
                }}
                disabled={submitting || Boolean(pendingDownload)}
              />
            ) : (
              <NewEmployeeDocForm
                formId={NEW_EMP_FORM_ID}
                companies={companies}
                locations={locations}
                departments={departments}
                designations={designations}
                dropdownError={dropdownError}
                onRetryDropdowns={onRetryDropdowns}
                employees={employees}
                employeesError={employeesError}
                onRetryEmployees={onRetryEmployees}
                salaryStructures={salaryStructures}
                salaryStructuresLoading={salaryStructuresLoading}
                salaryStructuresError={salaryStructuresError}
                onRetrySalaryStructures={onRetrySalaryStructures}
                submitting={submitting || Boolean(pendingDownload)}
                onSubmit={handleGenerateForNewEmployee}
              />
            )}
          </div>
        )}
      </Modal.Body>

      {!result && step === 'selection' && (
        <Modal.Footer>
          <AppButton type="button" variant="secondary" disabled={submitting} onClick={handleClose}>
            Cancel
          </AppButton>

          {pendingDownload ? (
            <AppButton
              type="button"
              variant="warning"
              disabled={submitting}
              onClick={handleRetryDownload}
            >
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Downloading...
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:download-broken" className="me-1" />
                  Retry Download
                </>
              )}
            </AppButton>
          ) : generationType === 'new' ? (
            <AppButton
              type="submit"
              form={NEW_EMP_FORM_ID}
              variant="primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Generating...
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                  Create &amp; Generate
                </>
              )}
            </AppButton>
          ) : (
            <AppButton
              type="button"
              variant="primary"
              disabled={submitting || selectedEmployeeIds.length === 0}
              onClick={handleGenerateForExisting}
            >
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Generating...
                </>
              ) : (
                <>
                  <IconifyIcon icon="solar:download-broken" className="me-1" />
                  Generate &amp; Download ({selectedEmployeeIds.length})
                </>
              )}
            </AppButton>
          )}
        </Modal.Footer>
      )}
    </Modal>
  );
}
