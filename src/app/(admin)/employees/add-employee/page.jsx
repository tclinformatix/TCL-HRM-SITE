'use client';

import PageTitle from '@/components/ui/PageTitle';
import AddEmployee from './components/AddEmployee';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import { employeeApi } from '../employee-list/utils/employeeApi';

const EmployeeAddPage = () => {
  // ── 1. RBAC Permissions ──────────────────────────────────────────────────
  const {
    permissions,
    loading: permissionsLoading,
    hasPermission,
    isSuperUser
  } = usePagePermissions('add-employee', ['view', 'create']);

  const uiPermissions = useMemo(() => ({
    canView: hasPermission('view'),
    canCreate: hasPermission('create'),
    isReadOnly: hasPermission('view') && !hasPermission('create'),
    isSuperUser: isSuperUser
  }), [hasPermission, isSuperUser]);

  const [formData, setFormData] = useState({});
  const [photoPreview, setPhotoPreview] = useState('');
  const [completedTabs, setCompletedTabs] = useState({});

  // ── 2. Global Company Filter Context ──────────────────────────────────────
  const {
    companies,
    companyId: company,
    loading: companyLoading,
  } = useCompanyFilter(() => {
    console.log('[EmployeeAddPage] Fetching companies via employeeApi.getUtils...');
    return employeeApi.getUtils({ static: 'true' })
      .then((r) => {
        console.log('[EmployeeAddPage] employeeApi.getUtils response:', r);
        return r.companies || [];
      })
      .catch((err) => {
        console.error('[EmployeeAddPage] Failed to fetch companies:', err);
        return [];
      });
  });

  if (permissionsLoading || companyLoading) {
    return (
      <>
        <PageTitle title="Add Employee" subName="Employee Management" />
        <Row>
          <Col lg={12}>
            <Alert variant="info" className="d-flex align-items-center">
              <div className="spinner-border spinner-border-sm me-2" role="status" />
              Initializing page context...
            </Alert>
          </Col>
        </Row>
      </>
    );
  }

  return (
    <PageAccessGuard featureName="add-employee" requiredAction="view">
      <>
        <PageTitle title="Add Employee" subName="Employee Management" />

        <Row>
          <Col xl={12} lg={12}>
            <AddEmployee
              setFormData={setFormData}
              setPhotoPreview={setPhotoPreview}
              setCompletedTabs={setCompletedTabs}
              companies={companies}
              company={company}
              uiPermissions={uiPermissions}
            />
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  );
};

export default EmployeeAddPage;