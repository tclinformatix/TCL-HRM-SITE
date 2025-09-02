'use client';

import PageTitle from '@/components/PageTitle';
import AddEmployee from './components/AddEmployee';
import { Col, Row, Alert } from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BaseURL from '@/components/BaseURL';

const EmployeeAddPage = () => {
  // ✅ PERMISSIONS: Hook for add-employee permissions
  const {
    permissions,
    loading: permissionsLoading,
    hasPermission,
    hasAnyPermission,
    isSuperUser
  } = usePagePermissions('add-employee', ['view', 'create']);

  // ✅ PERMISSIONS: UI permissions object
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

  // Dropdown data states
  const [companies, setCompanies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [locations, setLocations] = useState([]);
  const [allSalaryStructures, setAllSalaryStructures] = useState([]);
  const [workShifts, setWorkShifts] = useState([]);


  // API Configuration
  const API_BASE_URL = BaseURL;
  const API_TOKEN = localStorage.getItem('access_token') || '';

  const fetchDropdownData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_TOKEN}`
      };

      // Fetch all dropdown data concurrently
      const [companiesRes, departmentsRes, designationsRes, locationsRes, salaryStructuresRes, workShiftsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, { headers }),
        fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, { headers }),
        fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, { headers }),
        fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, { headers }),
        fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/related-data/`, { headers }),
        fetch(`${API_BASE_URL}/api/service_attendance/workshifts/get-workshifts/`, { headers })
      ]);

      // Process companies
      if (companiesRes.ok) {
        const companiesData = await companiesRes.json();
        // console.log('Fetched companies:', companiesData);
        setCompanies(Array.isArray(companiesData) ? companiesData : []);
      } else {
        // console.error('Failed to fetch companies:', companiesRes.status, companiesRes.statusText);
        throw new Error(`Failed to fetch companies: ${companiesRes.status}`);
      }

      // Process departments
      if (departmentsRes.ok) {
        const departmentsData = await departmentsRes.json();
        // console.log('Fetched departments:', departmentsData);
        setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
      } else {
        // console.error('Failed to fetch departments:', departmentsRes.status, departmentsRes.statusText);
        throw new Error(`Failed to fetch departments: ${departmentsRes.status}`);
      }

      // Process designations
      if (designationsRes.ok) {
        const designationsData = await designationsRes.json();
        // console.log('Fetched designations:', designationsData);
        setDesignations(Array.isArray(designationsData) ? designationsData : []);
      } else {
        // console.error('Failed to fetch designations:', designationsRes.status, designationsRes.statusText);
        throw new Error(`Failed to fetch designations: ${designationsRes.status}`);
      }

      // Process locations
      if (locationsRes.ok) {
        const locationsData = await locationsRes.json();
        // console.log('Fetched locations:', locationsData);
        setLocations(Array.isArray(locationsData) ? locationsData : []);
      } else {
        // console.error('Failed to fetch locations:', locationsRes.status, locationsRes.statusText);
        throw new Error(`Failed to fetch locations: ${locationsRes.status}`);
      }

      // Process salary structures
      if (salaryStructuresRes.ok) {
        const salaryStructuresData = await salaryStructuresRes.json();
        // ✅ SAFER: Handle both array and object responses
        let structures = [];
        if (salaryStructuresData && Array.isArray(salaryStructuresData.salary_structures)) {
          structures = salaryStructuresData.salary_structures;
        } else if (salaryStructuresData && Array.isArray(salaryStructuresData)) {
          structures = salaryStructuresData;
        }
        setAllSalaryStructures(structures);
      } else {
        console.warn('Failed to fetch salary structures, continuing without them');
        setAllSalaryStructures([]); // ✅ Set empty array instead of throwing error
      }

      // Process work shifts
      if (workShiftsRes.ok) {
        const workShiftsData = await workShiftsRes.json();
        setWorkShifts(Array.isArray(workShiftsData) ? workShiftsData : []);
      } else {
        console.warn('Failed to fetch work shifts, continuing without them');
        setWorkShifts([]);
      }

    } catch (error) {
      // console.error('Error fetching dropdown data:', error);
      setError(`Failed to load form data: ${error.message}. Please check your connection and try refreshing the page.`);
    } finally {
      setIsLoading(false);
    }
  }, [API_BASE_URL, API_TOKEN]);

  // ✅ PERMISSIONS: Modified initial data loading with permission check
  useEffect(() => {
    if (!permissionsLoading && uiPermissions.canView) {
      // console.log('✅ User has view permission, loading form data...');
      fetchDropdownData();
    } else if (!permissionsLoading && !uiPermissions.canView) {
      // console.log('❌ User does not have view permission, skipping data load');
      setIsLoading(false);
    }
  }, [permissionsLoading, uiPermissions.canView, fetchDropdownData]);

  // Retry function for failed requests
  const handleRetry = () => {
    fetchDropdownData();
  };

  // ✅ PERMISSIONS: Permission loading check
  if (permissionsLoading) {
    return (
      <>
        <PageTitle title="Add Employee" subName="Employee Management" />
        <Row>
          <Col lg={12}>
            <Alert variant="info" className="d-flex align-items-center">
              <div className="spinner-border spinner-border-sm me-2" role="status" />
              Checking permissions...
            </Alert>
          </Col>
        </Row>
      </>
    );
  }

  return (
    // ✅ PERMISSIONS: PageAccessGuard wrapper
    <PageAccessGuard featureName="add-employee" requiredAction="view">
      <>
        <PageTitle title="Add Employee" subName="Employee Management" />

        {/* ✅ PERMISSIONS: Read-only access alert */}
        {uiPermissions.isReadOnly && (
          <Row>
            <Col lg={12}>
              <Alert variant="warning" className="d-flex align-items-center">
                <i className="fas fa-eye me-2"></i>
                You can view the employee form but cannot create new employees.
              </Alert>
            </Col>
          </Row>
        )}

        {/* Loading State */}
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

        {/* Error State */}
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

        {/* Main Content - Only show when not loading and no error */}
        {!isLoading && !error && (
          <Row>
            <Col xl={12} lg={12}>
              <AddEmployee
                setFormData={setFormData}
                setPhotoPreview={setPhotoPreview}
                setCompletedTabs={setCompletedTabs}
                companies={companies}
                departments={departments}
                designations={designations}
                locations={locations}
                allSalaryStructures={allSalaryStructures} // Pass the full list
                workShifts={workShifts} // Add this line
                uiPermissions={uiPermissions}
              />
            </Col>
          </Row>
        )}

        {/* Fallback Content - Show basic form even if dropdown data fails */}
        {!isLoading && error && (
          <Row>
            <Col xl={3} lg={12}>
              <div className="card">
                <div className="card-body text-center">
                  <div className="avatar-xl bg-light rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                    <i className="fas fa-user text-muted" style={{ fontSize: '2rem' }}></i>
                  </div>
                  <h5>New Employee</h5>
                  <p className="text-muted">Form data loading failed</p>
                  {uiPermissions.isReadOnly && (
                    <small className="text-warning">Read-only access</small>
                  )}
                </div>
              </div>
            </Col>
            <Col xl={9} lg={12}>
              <div className="card">
                <div className="card-body">
                  <h4>Employee Form Unavailable</h4>
                  <p>There was an error loading the employee form. Please check your connection and try again.</p>
                  <button className="btn btn-primary" onClick={handleRetry}>
                    Retry Loading Form
                  </button>
                </div>
              </div>
            </Col>
          </Row>
        )}
      </>
    </PageAccessGuard>
  );
};

export default EmployeeAddPage;