'use client';

import React, { useMemo, useState } from 'react';
import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudWorkbenchPage,
  IconifyIcon,
  showToast,
  useWorkbenchScope,
} from '@/core';
import { GENERATE_DOCUMENTS_CONFIG } from './config/module.config';
import { generateDocumentsApi } from './utils/generateDocumentsApi';
import GenerateDocumentModal from './modals/GenerateDocumentModal';

const EMPTY_DROPDOWNS = {
  companies: [],
  departments: [],
  locations: [],
  designations: [],
};

function GenerateDocumentsWorkbench() {
  const queryClient = useQueryClient();
  const { can } = useWorkbenchScope();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const modalOpen = Boolean(selectedTemplate);

  const {
    data: templates = [],
    isLoading: templatesLoading,
    isError: templatesError,
    error: templatesLoadError,
    refetch: refetchTemplates,
  } = useQuery({
    queryKey: ['generate-documents', 'templates'],
    queryFn: generateDocumentsApi.getTemplates,
    enabled: Boolean(can.view),
    staleTime: 2 * 60 * 1000,
  });

  const {
    data: employees = [],
    isLoading: employeesLoading,
    error: employeesError,
    refetch: refetchEmployees,
  } = useQuery({
    queryKey: ['generate-documents', 'employees'],
    queryFn: generateDocumentsApi.getEmployees,
    enabled: Boolean(can.view && modalOpen),
    staleTime: 2 * 60 * 1000,
  });

  const {
    data: dropdownData = EMPTY_DROPDOWNS,
    error: dropdownError,
    refetch: refetchDropdowns,
  } = useQuery({
    queryKey: ['generate-documents', 'dropdowns'],
    queryFn: generateDocumentsApi.getDropdownData,
    enabled: Boolean(can.view && modalOpen),
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: salaryStructures = [],
    isLoading: salaryStructuresLoading,
    error: salaryStructuresError,
    refetch: refetchSalaryStructures,
  } = useQuery({
    queryKey: ['generate-documents', 'salary-structures'],
    queryFn: generateDocumentsApi.getSalaryStructures,
    enabled: Boolean(can.view && modalOpen),
    staleTime: 5 * 60 * 1000,
  });

  const filteredTemplates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (template) =>
        template.name?.toLowerCase().includes(q) ||
        template.description?.toLowerCase().includes(q)
    );
  }, [templates, searchTerm]);

  const handleTemplateSelect = (template) => {
    if (!can.export) {
      showToast('You do not have permission to generate documents.', 'danger');
      return;
    }
    setSelectedTemplate(template);
  };

  return (
    <>
      <Row>
        <Col xl={12}>
          <Card>
            <CardHeader className="border-bottom">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="mb-0">All Document Templates</h4>
              </div>

              <Row>
                <Col md={6}>
                  <InputGroup>
                    <InputGroup.Text>
                      <IconifyIcon icon="solar:magnifer-broken" />
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Search templates..."
                      aria-label="Search templates"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </InputGroup>
                </Col>
              </Row>
            </CardHeader>

            <CardBody>
              {templatesLoading ? (
                <div className="text-center py-5 text-muted">
                  <Spinner animation="border" size="sm" className="me-2" />
                  Loading document templates...
                </div>
              ) : templatesError ? (
                <Alert
                  variant="danger"
                  className="d-flex align-items-center justify-content-between gap-2 mb-0"
                >
                  <span>
                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                    {templatesLoadError?.message || 'Failed to load document templates.'}
                  </span>
                  <AppButton
                    type="button"
                    variant="outline-danger"
                    size="sm"
                    onClick={() => refetchTemplates()}
                  >
                    Retry
                  </AppButton>
                </Alert>
              ) : filteredTemplates.length === 0 ? (
                <div className="text-center py-5">
                  <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                  <h5 className="text-muted">No Templates Found</h5>
                  <p className="text-muted mb-0">
                    {searchTerm ? 'Try adjusting your search criteria' : 'No templates available'}
                  </p>
                </div>
              ) : (
                <Row className="g-4">
                  {filteredTemplates.map((template) => (
                    <Col key={template.id} md={4}>
                      <Card
                        as="button"
                        type="button"
                        className="h-100 w-100 border-2 hover-card bg-body text-center p-0"
                        onClick={() => handleTemplateSelect(template)}
                        style={{ transition: 'all 0.2s' }}
                      >
                        <CardBody className="d-flex flex-column justify-content-between">
                          <div>
                            <div className="mb-3">
                              <IconifyIcon
                                icon="solar:document-text-broken"
                                className="fs-48 text-primary"
                              />
                            </div>
                            <h5 className="mb-2">{template.name}</h5>
                            {template.description && (
                              <p className="text-muted small mb-3">{template.description}</p>
                            )}
                          </div>
                          <div>
                            <Badge bg={can.export ? 'primary' : 'secondary'}>
                              {can.export ? 'Click to Generate' : 'View Only'}
                            </Badge>
                          </div>
                        </CardBody>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <GenerateDocumentModal
        show={modalOpen}
        onHide={() => setSelectedTemplate(null)}
        template={selectedTemplate}
        employees={employees}
        employeesLoading={employeesLoading}
        employeesError={employeesError}
        onRetryEmployees={() => refetchEmployees()}
        companies={dropdownData.companies}
        locations={dropdownData.locations}
        departments={dropdownData.departments}
        designations={dropdownData.designations}
        dropdownError={dropdownError}
        onRetryDropdowns={() => refetchDropdowns()}
        salaryStructures={salaryStructures}
        salaryStructuresLoading={salaryStructuresLoading}
        salaryStructuresError={salaryStructuresError}
        onRetrySalaryStructures={() => refetchSalaryStructures()}
        onEmployeeCreated={() => {
          queryClient.invalidateQueries({ queryKey: ['generate-documents', 'employees'] });
        }}
      />
    </>
  );
}

export default function DocumentTemplatesPage() {
  return (
    <CrudWorkbenchPage
      config={GENERATE_DOCUMENTS_CONFIG}
      filterContainer={false}
    >
      <GenerateDocumentsWorkbench />
    </CrudWorkbenchPage>
  );
}
