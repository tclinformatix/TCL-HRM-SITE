'use client';

import PageTitle from '@/components/ui/PageTitle';
import AddEmployee from './components/AddEmployee';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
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
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [allSalaryStructures, setAllSalaryStructures] = useState([]);
  const [workShifts, setWorkShifts] = useState([]);

  // API Configuration
  const API_BASE_URL = BaseURL;
  const API_TOKEN = secureTokenManager.getToken('access_token');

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

  const fetchDropdownData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      const [salaryStructuresRes, workShiftsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/related-data/`, { headers }),
        fetch(`${API_BASE_URL}/api/service_attendance/workshifts/get-workshifts/`, { headers })
      ]);

      if (salaryStructuresRes.ok) {
        const salaryStructuresData = await salaryStructuresRes.json();
        let structures = [];
        if (salaryStructuresData && Array.isArray(salaryStructuresData.salary_structures)) {
          structures = salaryStructuresData.salary_structures;
        } else if (salaryStructuresData && Array.isArray(salaryStructuresData)) {
          structures = salaryStructuresData;
        }
        setAllSalaryStructures(structures);
      }

      if (workShiftsRes.ok) {
        const workShiftsData = await workShiftsRes.json();
        setWorkShifts(Array.isArray(workShiftsData) ? workShiftsData : []);
      }

    } catch (error) {
      setError(`Failed to load form data: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN]);

  useEffect(() => {
    if (!permissionsLoading && uiPermissions.canView) {
      fetchDropdownData();
    } else if (!permissionsLoading && !uiPermissions.canView) {
      setIsLoading(false);
    }
  }, [permissionsLoading, uiPermissions.canView, fetchDropdownData]);

  const handleRetry = () => {
    fetchDropdownData();
  };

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

        {isLoading && (
          <Row>
            <Col lg={12}>
              <Alert variant="info" className="d-flex align-items-center">
                <div className="spinner-border spinner-border-sm me-2" role="status" />
                Loading form data...
              </Alert>
            </Col>
          </Row>
        )}

        {error && !isLoading && (
          <Row>
            <Col lg={12}>
              <Alert variant="danger" className="d-flex justify-content-between align-items-center">
                <div>
                  <strong>Error:</strong> {error}
                </div>
                <button
                  className="btn btn-outline-danger btn-sm"
                  onClick={handleRetry}
                >
                  Retry
                </button>
              </Alert>
            </Col>
          </Row>
        )}

        {!isLoading && !error && (
          <Row>
            <Col xl={12} lg={12}>
              <AddEmployee
                setFormData={setFormData}
                setPhotoPreview={setPhotoPreview}
                setCompletedTabs={setCompletedTabs}
                companies={companies}
                company={company}
                allSalaryStructures={allSalaryStructures}
                workShifts={workShifts}
                uiPermissions={uiPermissions}
              />
            </Col>
          </Row>
        )}
      </>
    </PageAccessGuard>
  );
};

export default EmployeeAddPage;