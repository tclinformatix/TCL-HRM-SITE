'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardBody, Col, Row, Tab } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  IconifyIcon,
  showToast,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

import { employeeApi } from '../../employee-list/utils/employeeApi';
import { employeeDetailAPI } from '../../[employeeId]/utils/employeeDetailApi';
import { onboardingApi } from '../utils/onboardingApi';
import {
  ADD_EMPLOYEE_DEFAULT_VALUES,
  addEmployeeSchema,
  isValidPhoneNumber,
} from '../schemas/addEmployeeSchema';
import {
  MANDATORY_STEPS,
  STEP_FIELDS,
  buildOnboardingFormData,
  filterWorkShiftsByContext,
  validateWizardSteps,
} from '../utils/wizardHelpers';

import OnboardingWizardStyles from './OnboardingWizardStyles';
import OnboardingSidebar from './OnboardingSidebar';
import OnboardingFooter from './OnboardingFooter';
import BasicInfoStep from './steps/BasicInfoStep';
import PersonalInfoStep from './steps/PersonalInfoStep';
import ContactInfoStep from './steps/ContactInfoStep';
import EducationInfoStep from './steps/EducationInfoStep';
import ExperienceStep from './steps/ExperienceStep';
import NationalityStep from './steps/NationalityStep';
import MedicalHistoryStep from './steps/MedicalHistoryStep';
import PoliceCaseStep from './steps/PoliceCaseStep';
import BankInfoStep from './steps/BankInfoStep';
import SalaryStructureStep from './steps/SalaryStructureStep';
import WorkScheduleStep from './steps/WorkScheduleStep';

/**
 * 11-Step Employee Onboarding Wizard (`@/core` RHF + Zod + TanStack Query + httpClient).
 */
export default function AddEmployee({
  companies = [],
  company = '',
  uiPermissions = {},
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(false);

  // Employee ID auto-generation state
  const [isGeneratingId, setIsGeneratingId] = useState(false);
  const [generatedId, setGeneratedId] = useState('');
  const [idGenerationError, setIdGenerationError] = useState('');
  const [isIdManuallyChanged, setIsIdManuallyChanged] = useState(false);

  // Emergency contacts & uploaded files state
  const [emergencyContacts, setEmergencyContacts] = useState([
    {
      id: Date.now(),
      employee_emergency_contact_name: '',
      employee_emergency_contact_relationship: '',
      employee_emergency_contact_no: '',
      employee_emergency_contact_address: '',
    },
  ]);
  const [localPhotoPreview, setLocalPhotoPreview] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState({
    employee_psc_certificate: null,
    employee_jsc_certificate: null,
    employee_ssc_certificate: null,
    employee_hsc_certificate: null,
    employee_diploma_certificate: null,
    employee_bachelor_certificate: null,
    employee_master_certificate: null,
    employee_phd_certificate: null,
    employee_previous_organization_experience_certificate: null,
    employee_national_id_scanned_copy: null,
    employee_passport_scanned_copy: null,
    employee_other_nationality_document: null,
  });

  const [tabErrors, setTabErrors] = useState({});
  const [localCompletedTabs, setLocalCompletedTabs] = useState({});
  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [filteredDesignations, setFilteredDesignations] = useState([]);

  const {
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setValue,
    trigger,
  } = useForm({
    mode: 'onChange',
    reValidateMode: 'onChange',
    resolver: zodResolver(addEmployeeSchema),
    defaultValues: ADD_EMPLOYEE_DEFAULT_VALUES,
  });

  // Reference data via TanStack Query
  const { data: workShifts = [] } = useQuery({
    queryKey: ['onboarding-workshifts'],
    queryFn: () => onboardingApi.getWorkShifts().then((d) => (Array.isArray(d) ? d : [])),
    staleTime: 5 * 60 * 1000,
  });

  const { data: relationshipChoices = [] } = useQuery({
    queryKey: ['onboarding-emergency-utils'],
    queryFn: async () => {
      const d = await onboardingApi.getEmergencyContactUtils();
      const map = d?.emergency_contact_relationship_choice || {};
      return Object.entries(map).map(([k, v]) => ({ value: k, label: v }));
    },
    staleTime: 5 * 60 * 1000,
  });

  const watchedFields = watch();
  const selectedCompany = watch('employee_company');
  const selectedDepartment = watch('employee_department');
  const selectedAppointmentLocation = watch('employee_appointment_location');
  const selectedWorkingLocation = watch('employee_working_location');
  const employeeStatus = watch('employee_status');

  // Seed default emergency contact relationship once choices load
  useEffect(() => {
    if (relationshipChoices.length === 0) return;
    setEmergencyContacts((prev) =>
      prev.map((contact, idx) =>
        idx === 0 && !contact.employee_emergency_contact_relationship
          ? { ...contact, employee_emergency_contact_relationship: relationshipChoices[0].value }
          : contact
      )
    );
  }, [relationshipChoices]);

  // Cascading Basic Info dropdowns
  const {
    options: basicDropdownOptions,
    fetchers: basicDropdownFetchers,
    hasMoreMap: basicHasMoreMap,
    loadingMoreMap: basicLoadingMoreMap,
    handleLoadMore: handleBasicLoadMore,
    nextUrlMap: basicNextUrlMap,
  } = useDependencyDropdowns(
    employeeApi.getUtils,
    {
      company: {
        value: selectedCompany,
        queryParamKey: 'company_id',
        apiKey: 'static',
        responseKey: 'companies',
        valueKey: 'id',
        labelKey: 'name',
      },
      location: {
        value: selectedCompany ? 'true' : '',
        dependsOn: 'company',
        apiKey: 'location',
        responseKey: 'locations',
        searchParam: 'location_search',
        pageParam: 'location_page',
        valueKey: 'id',
        labelKey: (loc) =>
          loc.location_code
            ? `${loc.name} - ${loc.location_code}`
            : loc.name || loc.label || loc.display || '',
      },
      department: {
        value: selectedCompany ? 'true' : '',
        dependsOn: 'company',
        optionalDependsOn: 'working_location',
        apiKey: 'department',
        responseKey: 'departments',
        searchParam: 'department_search',
        pageParam: 'department_page',
        valueKey: 'id',
        labelKey: 'name',
      },
      designation: {
        value: selectedCompany ? 'true' : '',
        dependsOn: 'company',
        apiKey: 'designation',
        responseKey: 'designations',
        searchParam: 'designation_search',
        pageParam: 'designation_page',
        valueKey: 'id',
        labelKey: 'title',
      },
    },
    { syncUrl: false }
  );

  // Emergency Contact Relationship dropdowns
  const {
    options: emergencyDropdownOptions,
    fetchers: emergencyDropdownFetchers,
    hasMoreMap: emergencyHasMoreMap,
    loadingMoreMap: emergencyLoadingMoreMap,
    handleLoadMore: handleEmergencyLoadMore,
  } = useDependencyDropdowns(
    employeeDetailAPI.getEmergencyContactDetailsUtils,
    {
      relationship: {
        apiKey: 'static',
        responseKey: 'emergency_contact_relationship_choice',
        valueKey: 'id',
        labelKey: 'name',
      },
    },
    { syncUrl: false }
  );

  const showPermissionAlert = (action) => {
    showToast(`You do not have permission to ${action} employees`, 'danger');
  };

  // Seed initial company when auto-resolved by parent page
  useEffect(() => {
    if (company && !selectedCompany) {
      setValue('employee_company', String(company));
    }
  }, [company, selectedCompany, setValue]);

  // Reset dependent fields only when user switches companies
  const prevCompanyRef = useRef(null);
  useEffect(() => {
    const changed =
      prevCompanyRef.current !== null && prevCompanyRef.current !== selectedCompany;
    if (changed && !uiPermissions.isReadOnly) {
      setValue('employee_appointment_location', '');
      setValue('employee_working_location', '');
      setValue('employee_department', '');
      setValue('employee_designation', '');
      setValue('employee_salary_location', '');
      setIsIdManuallyChanged(false);
      setGeneratedId('');
      setValue('employee_id', '');
      setFilteredDepartments([]);
      setFilteredDesignations([]);
    }
    prevCompanyRef.current = selectedCompany;
  }, [selectedCompany, setValue, uiPermissions.isReadOnly]);

  // Scope work shifts to company/location/department context
  const filteredWorkShifts = useMemo(
    () =>
      filterWorkShiftsByContext(workShifts, {
        companyId: selectedCompany,
        locationId: selectedWorkingLocation,
        departmentId: selectedDepartment,
      }),
    [workShifts, selectedCompany, selectedWorkingLocation, selectedDepartment]
  );

  // Auto-generate employee ID when company & location change
  const generateAndApplyEmployeeId = useCallback(
    async (companyId, locationId, departmentId = '') => {
      try {
        setIsGeneratingId(true);
        setIdGenerationError('');
        const employeeId = await onboardingApi.autoGenerateEmployeeId({
          companyId,
          locationId,
          departmentId,
        });
        setGeneratedId(employeeId);
        setValue('employee_id', employeeId, { shouldValidate: true, shouldDirty: true });
      } catch (err) {
        setIdGenerationError(err?.message || 'Failed to generate employee ID');
      } finally {
        setIsGeneratingId(false);
      }
    },
    [setValue]
  );

  useEffect(() => {
    const primaryLocation = selectedAppointmentLocation || selectedWorkingLocation;
    if (selectedCompany && primaryLocation && !isIdManuallyChanged && !uiPermissions.isReadOnly) {
      generateAndApplyEmployeeId(selectedCompany, primaryLocation, selectedDepartment);
    }
  }, [
    selectedCompany,
    selectedAppointmentLocation,
    selectedWorkingLocation,
    selectedDepartment,
    isIdManuallyChanged,
    uiPermissions.isReadOnly,
    generateAndApplyEmployeeId,
  ]);

  const handleManualGenerateEmployeeId = () => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('generate employee IDs for');
      return;
    }
    const primaryLocation = selectedAppointmentLocation || selectedWorkingLocation;
    if (!selectedCompany || !primaryLocation) {
      setIdGenerationError('Please select company and location first');
      return;
    }
    setIsIdManuallyChanged(false);
    generateAndApplyEmployeeId(selectedCompany, primaryLocation, selectedDepartment);
  };

  const handleEmployeeIdChange = (value) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('modify employee IDs for');
      return;
    }
    if (value !== generatedId) {
      setIsIdManuallyChanged(true);
    }
  };

  // Emergency contacts CRUD
  const addEmergencyContact = () => {
    if (uiPermissions.isReadOnly) return showPermissionAlert('add emergency contacts for');
    setEmergencyContacts((prev) => [
      ...prev,
      {
        id: Date.now(),
        employee_emergency_contact_name: '',
        employee_emergency_contact_relationship: relationshipChoices[0]?.value || '',
        employee_emergency_contact_no: '',
        employee_emergency_contact_address: '',
      },
    ]);
  };

  const removeEmergencyContact = (contactId) => {
    if (uiPermissions.isReadOnly) return showPermissionAlert('remove emergency contacts for');
    if (emergencyContacts.length <= 1) {
      showToast('At least one emergency contact is required', 'warning');
      return;
    }
    setEmergencyContacts((prev) => prev.filter((c) => c.id !== contactId));
  };

  const updateEmergencyContact = (contactId, field, value) => {
    if (uiPermissions.isReadOnly) return showPermissionAlert('modify emergency contacts for');
    setEmergencyContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, [field]: value } : c))
    );
  };

  // File & Photo Uploads
  const handlePhotoChange = (e) => {
    if (uiPermissions.isReadOnly) return showPermissionAlert('upload photos for');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Photo file size must be less than 5MB', 'danger');
      return;
    }
    setSelectedPhoto(file);
    const reader = new FileReader();
    reader.onloadend = () => setLocalPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleFileChange = (fieldName, file) => {
    if (uiPermissions.isReadOnly) return showPermissionAlert('upload files for');
    if (file && file.size > 10 * 1024 * 1024) {
      showToast(`${fieldName} file size must be less than 10MB`, 'danger');
      return;
    }
    setSelectedFiles((prev) => ({ ...prev, [fieldName]: file }));
  };

  // Live step validation & progress tracking
  useEffect(() => {
    const validation = validateWizardSteps(watchedFields, {
      selectedFiles,
      emergencyContacts,
    });
    setTabErrors((prev) =>
      JSON.stringify(prev) === JSON.stringify(validation.errors) ? prev : validation.errors
    );
    setLocalCompletedTabs((prev) =>
      JSON.stringify(prev) === JSON.stringify(validation.completed) ? prev : validation.completed
    );
  }, [watchedFields, selectedFiles, emergencyContacts]);

  const onSubmit = async (data) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('create');
      return;
    }
    setLoading(true);
    try {
      const formData = buildOnboardingFormData(data, {
        selectedPhoto,
        selectedFiles,
        emergencyContacts,
      });
      const result = await onboardingApi.createEmployee(formData);
      const createdId = result?.employee_id || data.employee_id;
      queryClient.invalidateQueries({ queryKey: ['employee'] });
      showToast('Employee created successfully! Redirecting...', 'success');
      setTimeout(() => {
        router.push(`/employees/${createdId}`);
      }, 1200);
    } catch (err) {
      showToast(err?.message || 'Failed to create employee. Please try again.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    {
      key: 'basic',
      label: 'Basic Info',
      icon: 'solar:user-broken',
      description: 'Company & branch selections',
      content: () => (
        <BasicInfoStep
          control={control}
          errors={errors}
          companies={companies}
          selectedCompany={selectedCompany}
          filteredLocations={[]}
          filteredDepartments={filteredDepartments}
          filteredDesignations={filteredDesignations}
          dropdownOptions={basicDropdownOptions}
          dropdownFetchers={basicDropdownFetchers}
          hasMoreMap={basicHasMoreMap}
          loadingMoreMap={basicLoadingMoreMap}
          handleLoadMore={handleBasicLoadMore}
          nextUrlMap={basicNextUrlMap}
          uiPermissions={uiPermissions}
          employeeStatus={employeeStatus}
          isGeneratingId={isGeneratingId}
          idGenerationError={idGenerationError}
          generatedId={generatedId}
          isIdManuallyChanged={isIdManuallyChanged}
          handleEmployeeIdChange={handleEmployeeIdChange}
          handleManualGenerateEmployeeId={handleManualGenerateEmployeeId}
          selectedAppointmentLocation={selectedAppointmentLocation}
          selectedWorkingLocation={selectedWorkingLocation}
          setValue={setValue}
          handlePhotoChange={handlePhotoChange}
          localPhotoPreview={localPhotoPreview}
        />
      ),
    },
    {
      key: 'personal',
      label: 'Personal',
      icon: 'solar:heart-broken',
      description: 'DOB, gender & marital status',
      content: () => (
        <PersonalInfoStep
          control={control}
          errors={errors}
          isActive={activeTab === 'personal'}
          uiPermissions={uiPermissions}
        />
      ),
    },
    {
      key: 'contact',
      label: 'Contact',
      icon: 'solar:phone-broken',
      description: 'Address & emergency info',
      content: () => (
        <ContactInfoStep
          control={control}
          watch={watch}
          setValue={setValue}
          errors={errors}
          uiPermissions={uiPermissions}
          emergencyContacts={emergencyContacts}
          relationshipChoices={emergencyDropdownOptions.relationship || relationshipChoices}
          dropdownOptions={emergencyDropdownOptions}
          dropdownFetchers={emergencyDropdownFetchers}
          hasMoreMap={emergencyHasMoreMap}
          loadingMoreMap={emergencyLoadingMoreMap}
          handleLoadMore={handleEmergencyLoadMore}
          addEmergencyContact={addEmergencyContact}
          removeEmergencyContact={removeEmergencyContact}
          updateEmergencyContact={updateEmergencyContact}
        />
      ),
    },
    {
      key: 'education',
      label: 'Education',
      icon: 'solar:book-broken',
      description: 'Degrees & academic level',
      content: () => (
        <EducationInfoStep
          control={control}
          errors={errors}
          isActive={activeTab === 'education'}
          uiPermissions={uiPermissions}
          handleFileChange={handleFileChange}
        />
      ),
    },
    {
      key: 'nationality',
      label: 'Nationality',
      icon: 'solar:flag-broken',
      description: 'Passport & citizen details',
      content: () => (
        <NationalityStep
          control={control}
          errors={errors}
          isActive={activeTab === 'nationality'}
          uiPermissions={uiPermissions}
          handleFileChange={handleFileChange}
        />
      ),
    },
    {
      key: 'salary_structure',
      label: 'Salary Structure',
      icon: 'solar:dollar-broken',
      description: 'Base salary & allowances',
      content: () => (
        <SalaryStructureStep
          control={control}
          errors={errors}
          isActive={activeTab === 'salary_structure'}
          selectedCompany={selectedCompany}
          uiPermissions={uiPermissions}
        />
      ),
    },
    {
      key: 'work_schedule',
      label: 'Work Schedule',
      icon: 'solar:clock-circle-broken',
      description: 'Active shifts & schedules',
      content: () => (
        <WorkScheduleStep
          control={control}
          errors={errors}
          filteredWorkShifts={filteredWorkShifts}
          selectedCompany={selectedCompany}
          uiPermissions={uiPermissions}
        />
      ),
    },
    {
      key: 'work_experience',
      label: 'Experience',
      icon: 'solar:case-broken',
      description: 'Previous job histories',
      content: () => (
        <ExperienceStep
          control={control}
          errors={errors}
          uiPermissions={uiPermissions}
          handleFileChange={handleFileChange}
        />
      ),
    },
    {
      key: 'bank',
      label: 'Bank Info',
      icon: 'solar:card-broken',
      description: 'Accounts details for payroll',
      content: () => (
        <BankInfoStep
          control={control}
          errors={errors}
          isActive={activeTab === 'bank'}
          uiPermissions={uiPermissions}
        />
      ),
    },
    {
      key: 'medical',
      label: 'Medical History',
      icon: 'solar:medical-kit-broken',
      description: 'BP, allergies & illnesses',
      content: () => <MedicalHistoryStep control={control} uiPermissions={uiPermissions} />,
    },
    {
      key: 'police_case',
      label: 'Police Case',
      icon: 'solar:shield-broken',
      description: 'Background legal records',
      content: () => (
        <PoliceCaseStep control={control} setValue={setValue} uiPermissions={uiPermissions} />
      ),
    },
  ];

  const allRequiredFilled = MANDATORY_STEPS.every((s) => localCompletedTabs[s] === true);
  const currentStepIndex = Math.max(
    0,
    tabs.findIndex((t) => t.key === activeTab)
  );

  const scrollToFirstError = (fieldNames = []) => {
    setTimeout(() => {
      const scrollContainer = document.querySelector('.onb-custom-scrollbar');
      let targetEl = null;
      for (const fieldName of fieldNames) {
        const el = document.querySelector(
          `[data-name="${fieldName}"], [name="${fieldName}"], #${fieldName}, [data-field="${fieldName}"]`
        );
        if (el) {
          targetEl =
            el.closest('.col-12, .col-lg-6, .col-lg-12, .col-md-6, .mb-2, .mb-3, .form-group') ||
            el;
          break;
        }
      }
      if (!targetEl) {
        const invalidEl = document.querySelector(
          '.invalid-feedback:not([style*="display: none"]), .is-invalid, [aria-invalid="true"]'
        );
        if (invalidEl) {
          targetEl =
            invalidEl.closest(
              '.col-12, .col-lg-6, .col-lg-12, .col-md-6, .mb-2, .mb-3, .form-group'
            ) || invalidEl;
        }
      }
      if (targetEl) {
        if (scrollContainer) {
          const containerRect = scrollContainer.getBoundingClientRect();
          const targetRect = targetEl.getBoundingClientRect();
          scrollContainer.scrollTo({
            top: Math.max(0, scrollContainer.scrollTop + (targetRect.top - containerRect.top) - 30),
            behavior: 'smooth',
          });
        }
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        const box = targetEl.querySelector('.form-control, .universal-dropdown-control') || targetEl;
        box.classList.add('error-field-active-pulse');
        setTimeout(() => box.classList.remove('error-field-active-pulse'), 1600);
      }
    }, 50);
  };

  const handleNextStep = async () => {
    const currentTabKey = tabs[currentStepIndex]?.key;
    const fieldsToValidate = STEP_FIELDS[currentTabKey] || [];
    const isSchemaValid = fieldsToValidate.length > 0 ? await trigger(fieldsToValidate) : true;
    const { errors: tabValidationErrors, completed } = validateWizardSteps(watch(), {
      selectedFiles,
      emergencyContacts,
    });

    const isMandatory = MANDATORY_STEPS.includes(currentTabKey);
    if (!isSchemaValid || (isMandatory && !completed[currentTabKey])) {
      showToast(
        tabValidationErrors[currentTabKey] ||
          'Please complete all required fields correctly before proceeding.',
        'danger'
      );
      scrollToFirstError(fieldsToValidate.filter((f) => Boolean(errors[f])));
      return;
    }

    if (currentTabKey === 'contact') {
      if (!emergencyContacts || emergencyContacts.length === 0) {
        showToast('At least one emergency contact is required', 'danger');
        return;
      }
      for (let i = 0; i < emergencyContacts.length; i++) {
        const ec = emergencyContacts[i];
        if (!ec.employee_emergency_contact_name?.trim()) {
          showToast(`Emergency Contact #${i + 1} Name is required`, 'danger');
          return;
        }
        if (!ec.employee_emergency_contact_relationship) {
          showToast(`Emergency Contact #${i + 1} Relationship is required`, 'danger');
          return;
        }
        if (!ec.employee_emergency_contact_no?.trim() || !isValidPhoneNumber(ec.employee_emergency_contact_no)) {
          showToast(`Emergency Contact #${i + 1} must have a valid phone number (6-20 digits)`, 'danger');
          return;
        }
      }
    }

    if (currentStepIndex < tabs.length - 1) {
      setActiveTab(tabs[currentStepIndex + 1].key);
    }
  };

  const handleSkipStep = () => {
    const currentTabKey = tabs[currentStepIndex]?.key;
    if (currentTabKey === 'work_experience') {
      setValue('employee_previous_organization_name', '');
      setValue('employee_previous_organization_designation', '');
      setValue('employee_previous_organization_joining_date', null);
      setValue('employee_previous_organization_leaving_date', null);
      setSelectedFiles((p) => ({
        ...p,
        employee_previous_organization_experience_certificate: null,
      }));
    } else if (currentTabKey === 'bank') {
      setValue('bank_name', '');
      setValue('branch_name', '');
      setValue('account_number', '');
      setValue('account_type', 'Salary');
      setValue('account_holder_name', '');
      setValue('bank_address', '');
    } else if (currentTabKey === 'medical') {
      [
        'asthma_history',
        'diabetes_history',
        'heart_disease_history',
        'epilepsy_history',
        'kidney_disease_history',
        'blood_pressure_history',
      ].forEach((k) => setValue(k, false));
      setValue('allergy_history', '');
    } else if (currentTabKey === 'police_case') {
      setValue('police_case_history', false);
      setValue('police_case_description', '');
    }

    if (currentStepIndex < tabs.length - 1) {
      setActiveTab(tabs[currentStepIndex + 1].key);
    }
  };

  const onFormError = (formErrors) => {
    const errorKeys = Object.keys(formErrors || {});
    if (errorKeys.length === 0) return;
    for (const [tabKey, fields] of Object.entries(STEP_FIELDS)) {
      const match = fields.find((f) => errorKeys.includes(f));
      if (match) {
        setActiveTab(tabKey);
        showToast(
          `Please fix the errors in ${tabs.find((t) => t.key === tabKey)?.label || tabKey}`,
          'danger'
        );
        scrollToFirstError([match, ...errorKeys]);
        return;
      }
    }
    scrollToFirstError(errorKeys);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onFormError)}>
      <OnboardingWizardStyles />

      <Card
        className="overflow-hidden shadow-sm border-0 responsive-card position-relative"
        style={{ zIndex: 1 }}
      >
        <CardBody className="p-0 h-100 responsive-card-body">
          <Tab.Container activeKey={activeTab}>
            <Row className="g-0 flex-wrap flex-md-nowrap responsive-row" style={{ minHeight: 0 }}>
              <OnboardingSidebar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                tabs={tabs}
                localCompletedTabs={localCompletedTabs}
                tabErrors={tabErrors}
                mandatorySteps={MANDATORY_STEPS}
                watchedFields={watchedFields}
              />

              <Col
                xs={12}
                md={8}
                lg={9}
                className="d-flex flex-column justify-content-between responsive-content-col"
                style={{ minHeight: 0 }}
              >
                <div className="p-4 pb-0 flex-shrink-0">
                  <div
                    className="d-flex align-items-center justify-content-between mb-2 pb-3"
                    style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <div className="onb-header-icon">
                        <IconifyIcon icon={tabs[currentStepIndex].icon} className="fs-16" />
                      </div>
                      <div>
                        <h4
                          className="m-0 d-flex align-items-center gap-2 flex-wrap fw-bold"
                          style={{ fontSize: '17px', letterSpacing: '-0.01em' }}
                        >
                          {tabs[currentStepIndex].label}
                          {watchedFields?.employee_id && (
                            <span className="onb-id-badge ms-1">
                              ID: {watchedFields.employee_id}
                            </span>
                          )}
                        </h4>
                        <p className="text-muted fs-12 m-0 mt-0.5">
                          {tabs[currentStepIndex].description}
                        </p>
                      </div>
                    </div>

                    <span className="onb-step-pill d-none d-sm-inline-flex">
                      <IconifyIcon icon="ri:footprint-line" style={{ fontSize: '13px' }} />
                      Step {currentStepIndex + 1} / {tabs.length}
                    </span>
                  </div>
                </div>

                <div
                  className="flex-grow-1 overflow-auto px-4 py-2 onb-custom-scrollbar"
                  style={{ minHeight: 0 }}
                >
                  <Tab.Content className="pe-1">
                    {tabs.map((tab) => (
                      <Tab.Pane key={tab.key} eventKey={tab.key} className="step-fade-in">
                        {tab.content()}
                      </Tab.Pane>
                    ))}
                  </Tab.Content>
                </div>

                <OnboardingFooter
                  currentStepIndex={currentStepIndex}
                  totalSteps={tabs.length}
                  handlePrevStep={() =>
                    currentStepIndex > 0 && setActiveTab(tabs[currentStepIndex - 1].key)
                  }
                  handleNextStep={handleNextStep}
                  handleSkipStep={handleSkipStep}
                  isOptionalStep={!MANDATORY_STEPS.includes(tabs[currentStepIndex]?.key)}
                  loading={loading}
                  uiPermissions={uiPermissions}
                  handleCancel={() => router.push('/employees/employee-list')}
                  isCreateDisabled={!allRequiredFilled}
                  isNextDisabled={false}
                />
              </Col>
            </Row>
          </Tab.Container>
        </CardBody>
      </Card>
    </form>
  );
}
