'use client';

import { useForm, Controller } from 'react-hook-form';
import { useCallback, useEffect, useState, useRef } from 'react'; // Add useRef here
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import TextFormInput from '@/components/form/TextFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
  createEmployee,
  createEmployeePersonalInfo,
  createEmployeeContactInfo,
  createEmployeeEducationalInfo,
  createEmployeeWorkExperience,
  createEmployeeNationalityInfo,
  createEmployeeMedicalHistory,
  createEmployeePoliceCaseInfo,
  createEmployeeBankInfo,
  createEmployeeEmergencyContact
} from '@/helpers/employeeData';
import { yupResolver } from '@hookform/resolvers/yup';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Nav, Tab, Alert, Form, InputGroup, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import Image from 'next/image';
import * as yup from 'yup';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const AddEmployee = ({
  setFormData,
  setPhotoPreview,
  setCompletedTabs,
  companies = [],
  departments = [],
  designations = [],
  locations = [],
  allSalaryStructures = [], // Accept the full list
  workShifts = [], // Add this prop
  uiPermissions = { canView: false, canCreate: false, isReadOnly: true }
}) => {
  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Employee ID generation states
  const [isGeneratingId, setIsGeneratingId] = useState(false);
  const [generatedId, setGeneratedId] = useState('');
  const [idGenerationError, setIdGenerationError] = useState('');
  const [isIdManuallyChanged, setIsIdManuallyChanged] = useState(false);

  const [salaryStructures, setSalaryStructures] = useState([]);
  const [filteredSalaryStructures, setFilteredSalaryStructures] = useState([]);
  const [filteredWorkShifts, setFilteredWorkShifts] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);

  // Photo and file states
  const [localPhotoPreview, setLocalPhotoPreview] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState({
    // Educational certificates
    employee_psc_certificate: null,
    employee_jsc_certificate: null,
    employee_ssc_certificate: null,
    employee_hsc_certificate: null,
    employee_diploma_certificate: null,
    employee_bachelor_certificate: null,
    employee_master_certificate: null,
    employee_phd_certificate: null,
    // Work experience certificate
    employee_previous_organization_experience_certificate: null,
    // Nationality documents
    employee_national_id_scanned_copy: null,
    employee_passport_scanned_copy: null,
    employee_other_nationality_document: null,
  });

  // Tab validation states
  const [tabErrors, setTabErrors] = useState({});
  const [localCompletedTabs, setLocalCompletedTabs] = useState({});

  // Filtered dropdown states
  const [filteredLocations, setFilteredLocations] = useState([]);
  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [filteredDesignations, setFilteredDesignations] = useState([]);

  // API Configuration
  const API_BASE_URL = BaseURL;
  const API_TOKEN = secureTokenManager.getToken('access_token');

  // Comprehensive validation schema
  const employeeSchema = yup.object({
    // Basic Information - ALL fields from EmployeeBasicInformation model
    employee_id: yup.string().required('Employee ID is required'),
    employee_first_name: yup.string().required('First name is required'),
    employee_middle_name: yup.string(),
    employee_last_name: yup.string().required('Last name is required'),
    employee_company: yup.string().required('Company is required'),
    employee_department: yup.string(),
    employee_designation: yup.string(),
    employee_appointment_location: yup.string(),
    employee_working_location: yup.string(),
    employee_salary_location: yup.string().transform((value) => {
      return value === '' || value === null || value === undefined ? '' : value;
    }),
    employee_status: yup.string().required('Employee status is required'),
    employee_hiring_date: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    employee_joining_date: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    employee_termination_date: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    employee_resigned_date: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    employee_retired_date: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),

    // Personal Information
    employee_gender: yup.string().required('Gender is required'),
    employee_fathers_name: yup.string().required('Father\'s name is required'),
    employee_mothers_name: yup.string().required('Mother\'s name is required'),
    employee_marital_status: yup.string().required('Marital status is required'),
    employee_spouse_name: yup.string(),
    employee_blood_group: yup.string().required('Blood group is required'),
    employee_date_of_birth: yup.date().required('Date of birth is required'),
    employee_religion: yup.string().required('Religion is required'),

    // Contact Information
    employee_personal_contact_no: yup.string().required('Personal contact is required'),
    employee_alternative_contact_no: yup.string(),
    employee_office_contact_no: yup.string(),
    employee_personal_email: yup.string().email('Invalid email').required('Personal email is required'),
    employee_office_email: yup.string().email('Invalid email'),
    employee_present_address: yup.string().required('Present address is required'),
    employee_permanent_address: yup.string().required('Permanent address is required'),

    // Educational Information
    employee_highest_achieved_degree: yup.string().required('Highest degree is required'),
    employee_highest_achieving_institution_name: yup.string().required('Institution name is required'),

    // Work Experience (all optional)
    employee_previous_organization_name: yup.string(),
    employee_previous_organization_designation: yup.string(),
    employee_previous_organization_joining_date: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    employee_previous_organization_leaving_date: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),

    // Nationality Information
    employee_nationality: yup.string().required('Nationality is required'),
    employee_national_id: yup.string(),
    employee_passport_number: yup.string(),
    employe_ssn: yup.string(),

    // Bank Information (ALL OPTIONAL - NO REQUIRED FIELDS)
    bank_name: yup.string(),
    branch_name: yup.string(),
    account_number: yup.string(),
    account_type: yup.string(),
    account_holder_name: yup.string(),
    bank_address: yup.string(),

    // Medical History
    asthma_history: yup.boolean(),
    diabetes_history: yup.boolean(),
    heart_disease_history: yup.boolean(),
    epilepsy_history: yup.boolean(),
    kidney_disease_history: yup.boolean(),
    blood_pressure_history: yup.boolean(),
    allergy_history: yup.string(),

    // Police Case Information
    police_case_history: yup.boolean(),
    police_case_description: yup.string(),

    // Salary Structure Information
    salary_structure: yup.string().required('Salary structure is required'),
    salary_effective_from: yup.date().required('Effective from date is required'),
    salary_effective_to: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    custom_base_salary: yup.number().nullable().positive('Custom base salary must be positive').transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    custom_hourly_rate: yup.number().nullable().positive('Custom hourly rate must be positive').transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    salary_remarks: yup.string(),

    // Work Schedule Information
    employee_workshift: yup.string().required('Work shift is required'),
    schedule_effective_from: yup.date().required('Schedule effective from date is required'),
    schedule_effective_to: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    schedule_is_current: yup.boolean(),
  });

  const {
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setValue,
    trigger
  } = useForm({
    resolver: yupResolver(employeeSchema),
    defaultValues: {
      employee_status: 'Active',
      employee_gender: 'male',
      employee_marital_status: 'Single',
      employee_blood_group: 'A+',
      employee_religion: 'Islam',
      employee_highest_achieved_degree: 'Bachelor',
      employee_nationality: 'Bangladeshi',
      account_type: 'Salary',
      asthma_history: false,
      diabetes_history: false,
      heart_disease_history: false,
      epilepsy_history: false,
      kidney_disease_history: false,
      blood_pressure_history: false,
      police_case_history: false,
      schedule_is_current: true,
    }
  });

  const showPermissionAlert = (action) => {
    setError(`You do not have permission to ${action} employees`);
    setTimeout(() => setError(''), 3000);
  };

  // Employee ID generation function
  const generateEmployeeID = useCallback(async (locationId, departmentId = '') => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/business_company/company-employeeID-settings/generate-employee-id/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_TOKEN}`,
        },
        body: JSON.stringify({
          location_id: locationId,
          department_id: departmentId || ''
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate employee ID');
      }

      const data = await response.json();
      return data.employee_id;
    } catch (error) {
        throw error;
    }
  }, [API_BASE_URL, API_TOKEN]);

  // Auto-generate employee ID when company and location are selected
  const handleAutoGenerateEmployeeId = useCallback(async (companyId, locationId, departmentId = '') => {
    if (!companyId || !locationId || isIdManuallyChanged) {
      return;
    }

    try {
      setIsGeneratingId(true);
      setIdGenerationError('');

      const employeeId = await generateEmployeeID(locationId, departmentId);
      setGeneratedId(employeeId);
      setValue('employee_id', employeeId);

    } catch (error) {
      setIdGenerationError(error.message);
    } finally {
      setIsGeneratingId(false);
    }
  }, [isIdManuallyChanged, setValue, generateEmployeeID]);

  // ✅ PERMISSIONS: Manual regenerate employee ID with permission check
  const handleManualGenerateEmployeeId = async () => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('generate employee IDs for');
      return;
    }

    const selectedCompany = watch('employee_company');
    const selectedLocation = watch('employee_appointment_location') || watch('employee_working_location');
    const selectedDepartment = watch('employee_department');

    if (!selectedCompany || !selectedLocation) {
      setIdGenerationError('Please select company and location first');
      return;
    }

    try {
      setIsGeneratingId(true);
      setIdGenerationError('');

      const employeeId = await generateEmployeeID(selectedLocation, selectedDepartment);
      setGeneratedId(employeeId);
      setValue('employee_id', employeeId);
      setIsIdManuallyChanged(false); // Reset manual change flag

      // console.log('Manually generated employee ID:', employeeId);
    } catch (error) {
      // console.error('Failed to generate employee ID:', error);
      setIdGenerationError(error.message);
    } finally {
      setIsGeneratingId(false);
    }
  };

  // ✅ PERMISSIONS: Handle manual employee ID changes with permission check
  const handleEmployeeIdChange = (value) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('modify employee IDs for');
      return;
    }

    if (value !== generatedId) {
      setIsIdManuallyChanged(true);
    }
  };

  const isWorkShiftForCompany = (workshift, companyId) => {
    if (!workshift || !workshift.company || !companyId) return false;

    // Handle both array and single value cases for backward compatibility
    if (Array.isArray(workshift.company)) {
      return workshift.company.some(id => id.toString() === companyId.toString());
    } else {
      return workshift.company.toString() === companyId.toString();
    }
  };

  const isWorkShiftForLocation = (workshift, locationId) => {
    if (!workshift || !workshift.location || !locationId) return false;

    // Handle both array and single value cases
    if (Array.isArray(workshift.location)) {
      return workshift.location.some(id => id.toString() === locationId.toString());
    } else {
      return workshift.location.toString() === locationId.toString();
    }
  };

  const isWorkShiftForDepartment = (workshift, departmentId) => {
    if (!workshift || !workshift.department || !departmentId) return false;

    // Handle both array and single value cases
    if (Array.isArray(workshift.department)) {
      return workshift.department.some(id => id.toString() === departmentId.toString());
    } else {
      return workshift.department.toString() === departmentId.toString();
    }
  };

  const filterWorkShiftsByContext = useCallback((workShifts, filters = {}) => {
    const { companyId, locationId, departmentId } = filters;

    return workShifts.filter(shift => {
      if (companyId && !isWorkShiftForCompany(shift, companyId)) return false;
      if (locationId && !isWorkShiftForLocation(shift, locationId)) return false;
      if (departmentId && !isWorkShiftForDepartment(shift, departmentId)) return false;
      return true;
    });
  }, []);

  const addEmergencyContact = () => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('add emergency contacts for');
      return;
    }

    const newContact = {
      id: Date.now(), // Temporary ID for frontend
      employee_emergency_contact_name: '',
      employee_emergency_contact_relationship: 'Others',
      employee_emergency_contact_no: '',
      employee_emergency_contact_address: ''
    };
    setEmergencyContacts(prev => [...prev, newContact]);
  };

  const removeEmergencyContact = (contactId) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('remove emergency contacts for');
      return;
    }

    setEmergencyContacts(prev => prev.filter(contact => contact.id !== contactId));
  };

  const updateEmergencyContact = (contactId, field, value) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('modify emergency contacts for');
      return;
    }

    setEmergencyContacts(prev =>
      prev.map(contact =>
        contact.id === contactId
          ? { ...contact, [field]: value }
          : contact
      )
    );
  };

  // Form validation and completion tracking
  const validateTabCompletion = (formData) => {
    const errors = {};
    const completed = {};

    // Basic Info validation
    const basicRequired = ['employee_id', 'employee_first_name', 'employee_last_name', 'employee_status', 'employee_company'];
    const basicErrors = basicRequired.filter(field => !formData[field] || formData[field] === '');
    if (basicErrors.length > 0) {
      errors.basic = `Missing: ${basicErrors.join(', ')}`;
      completed.basic = false;
    } else {
      completed.basic = true;
    }

    // Personal Info validation
    const personalRequired = ['employee_gender', 'employee_fathers_name', 'employee_mothers_name', 'employee_marital_status', 'employee_blood_group','employee_religion', 'employee_date_of_birth'];
    const personalErrors = personalRequired.filter(field => !formData[field] || formData[field] === '');
    if (personalErrors.length > 0) {
      errors.personal = `Missing: ${personalErrors.join(', ')}`;
      completed.personal = false;
    } else {
      completed.personal = true;
    }

    // Contact Info validation
    const contactRequired = ['employee_personal_contact_no', 'employee_personal_email', 'employee_present_address', 'employee_permanent_address'];
    const contactErrors = contactRequired.filter(field => !formData[field] || formData[field] === '');
    if (contactErrors.length > 0) {
      errors.contact = `Missing: ${contactErrors.join(', ')}`;
      completed.contact = false;
    } else {
      completed.contact = true;
    }

    // Education Info validation
    const educationRequired = ['employee_highest_achieved_degree', 'employee_highest_achieving_institution_name'];
    const educationErrors = educationRequired.filter(field => !formData[field] || formData[field] === '');
    if (educationErrors.length > 0) {
      errors.education = `Missing: ${educationErrors.join(', ')}`;
      completed.education = false;
    } else {
      completed.education = true;
    }

    // Work experience is completely optional
    completed.work_experience = true;

    // Nationality Info validation
    const nationalityRequired = ['employee_nationality'];
    const nationalityErrors = nationalityRequired.filter(field => !formData[field] || formData[field] === '');
    if (nationalityErrors.length > 0) {
      errors.nationality = `Missing: ${nationalityErrors.join(', ')}`;
      completed.nationality = false;
    } else {
      completed.nationality = true;
    }

    completed.medical = true;
    completed.police_case = true;
    completed.bank = true;

    // Salary Structure validation
    const salaryStructureRequired = ['salary_structure', 'salary_effective_from'];
    const salaryStructureErrors = salaryStructureRequired.filter(field => !formData[field] || formData[field] === '');
    if (salaryStructureErrors.length > 0) {
      errors.salary_structure = `Missing: ${salaryStructureErrors.join(', ')}`;
      completed.salary_structure = false;
    } else {
      if (formData.custom_base_salary && formData.custom_hourly_rate) {
        errors.salary_structure = 'Cannot provide both custom base salary and hourly rate';
        completed.salary_structure = false;
      } else if (formData.custom_base_salary && parseFloat(formData.custom_base_salary) <= 0) {
        errors.salary_structure = 'Custom base salary must be positive';
        completed.salary_structure = false;
      } else if (formData.custom_hourly_rate && parseFloat(formData.custom_hourly_rate) <= 0) {
        errors.salary_structure = 'Custom hourly rate must be positive';
        completed.salary_structure = false;
      } else {
        completed.salary_structure = true;
      }
    }

    const workScheduleRequired = ['employee_workshift', 'schedule_effective_from'];
    const workScheduleErrors = workScheduleRequired.filter(field => !formData[field] || formData[field] === '');
    if (workScheduleErrors.length > 0) {
      errors.work_schedule = `Missing: ${workScheduleErrors.join(', ')}`;
      completed.work_schedule = false;
    } else {
      completed.work_schedule = true;
    }

    return { errors, completed };
  };

  // Watch form changes and update parent
  const watchedFields = watch();
  const selectedCompany = watch('employee_company');
  const selectedDepartment = watch('employee_department');
  const selectedAppointmentLocation = watch('employee_appointment_location');
  const selectedWorkingLocation = watch('employee_working_location');
  const employeeStatus = watch('employee_status');

  // Auto-generate employee ID when company and location change
  useEffect(() => {
    const primaryLocation = selectedAppointmentLocation || selectedWorkingLocation;

    if (selectedCompany && primaryLocation && !isIdManuallyChanged && !uiPermissions.isReadOnly) {
      handleAutoGenerateEmployeeId(selectedCompany, primaryLocation, selectedDepartment);
    }
  }, [selectedCompany, selectedAppointmentLocation, selectedWorkingLocation, selectedDepartment, uiPermissions.isReadOnly, isIdManuallyChanged, handleAutoGenerateEmployeeId]);

  // Track previous company to detect actual changes
  const prevCompanyRef = useRef(null);

  // Company selection handler - filters locations only
  useEffect(() => {
    // Filter locations based on selected company
    if (selectedCompany && locations.length > 0) {
      const filtered = locations.filter(location =>
        location.company && location.company.toString() === selectedCompany.toString()
      );
      setFilteredLocations(filtered);
    } else {
      setFilteredLocations([]);
    }

    // Filter work shifts based on selected company
    if (selectedCompany && workShifts.length > 0) {
      const filtered = filterWorkShiftsByContext(workShifts, {
        companyId: selectedCompany,
        locationId: selectedWorkingLocation,
        departmentId: selectedDepartment
      });
      setFilteredWorkShifts(filtered);
    } else {
      setFilteredWorkShifts(workShifts);
    }

    // Filter salary structures based on selected company
    if (selectedCompany && allSalaryStructures.length > 0) {
      const filteredStructures = allSalaryStructures.filter(structure =>
        structure.company && structure.company.toString() === selectedCompany.toString()
      );
      setFilteredSalaryStructures(filteredStructures);
    } else {
      setFilteredSalaryStructures(allSalaryStructures);
    }

    // Only reset fields if company has ACTUALLY changed (not just re-render)
    const companyActuallyChanged = prevCompanyRef.current !== null &&
      prevCompanyRef.current !== selectedCompany;

    if (companyActuallyChanged && !uiPermissions.isReadOnly) {
      setValue('employee_appointment_location', '');
      setValue('employee_working_location', '');
      setValue('employee_department', '');
      setValue('employee_designation', '');
      setValue('employee_salary_location', '');

      // Reset employee ID generation state when company changes
      setIsIdManuallyChanged(false);
      setGeneratedId('');
      setValue('employee_id', '');

      // Reset filtered departments and designations
      setFilteredDepartments([]);
      setFilteredDesignations([]);
    }

    // Update the previous company reference
    prevCompanyRef.current = selectedCompany;
  }, [selectedCompany, locations, allSalaryStructures, workShifts, setValue, uiPermissions.isReadOnly, filterWorkShiftsByContext, selectedDepartment, selectedWorkingLocation]);
  useEffect(() => {
    setFilteredWorkShifts(workShifts);
  }, [workShifts]);


  // Department selection handler - filters designations based on working location, not company
  useEffect(() => {
    // Filter departments based on selected working location (not company)
    if (selectedWorkingLocation && departments.length > 0) {
      const filtered = departments.filter(department =>
        department.location && department.location.toString() === selectedWorkingLocation.toString()
      );
      setFilteredDepartments(filtered);
    } else {
      setFilteredDepartments([]);
    }

    // Only reset department and designation if working location actually changed from a previous value
    // Don't reset on initial load or when just setting the value for the first time
    if (selectedWorkingLocation && !uiPermissions.isReadOnly) {
      const currentDept = watch('employee_department');
      // Only reset if department is already set and might be incompatible
      if (currentDept) {
        const isDeptCompatible = departments.some(d =>
          d.id.toString() === currentDept.toString() &&
          d.location && d.location.toString() === selectedWorkingLocation.toString()
        );
        if (!isDeptCompatible) {
          setValue('employee_department', '');
          setValue('employee_designation', '');
        }
      }
    }
  }, [selectedWorkingLocation, departments, setValue, uiPermissions.isReadOnly, watch]);

  useEffect(() => {
    if (selectedCompany && designations.length > 0) {
      const filtered = designations.filter(designation =>
        designation.company && designation.company.toString() === selectedCompany.toString()
      );
      setFilteredDesignations(filtered);
    } else {
      setFilteredDesignations([]);
    }
  }, [selectedCompany, designations]);

  useEffect(() => {
    const validation = validateTabCompletion(watchedFields);

    setTabErrors(validation.errors);
    setLocalCompletedTabs(validation.completed);


    if (setFormData) {
      setFormData(watchedFields);
    }

    if (setCompletedTabs) {
      setCompletedTabs(validation.completed);
    }
  }, [watchedFields, setFormData, setCompletedTabs]);



  const handlePhotoChange = (e) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('upload photos for');
      return;
    }

    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError('Photo file size must be less than 5MB');
        return;
      }

      setSelectedPhoto(file);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        const preview = reader.result;
        setLocalPhotoPreview(preview);
        if (setPhotoPreview) {
          setPhotoPreview(preview);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (fieldName, file) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('upload files for');
      return;
    }

    if (file && file.size > 10 * 1024 * 1024) { // 10MB limit for documents
      setError(`${fieldName} file size must be less than 10MB`);
      return;
    }

    setSelectedFiles(prev => ({
      ...prev,
      [fieldName]: file
    }));
  };

  // Handle cancel navigation using window.location.href
  const handleCancel = () => {
    window.location.href = '/employees/employee-list';
  };

  const formatDate = (dateString) => {
    if (!dateString || dateString === '' || dateString === 'Invalid Date') return null;

    // Handle different date formats
    let dateValue = dateString;

    // If it's already in YYYY-MM-DD format, return as-is
    if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return dateString;
    }

    // If it's a Date object or other format, format it properly
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;

    // Use local date methods to avoid timezone conversion
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  // ✅ PERMISSIONS: Form submission with permission check
  const onSubmit = async (data) => {
    // Check create permission
    if (!uiPermissions.canCreate) {
      showPermissionAlert('create');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Step 1: Create basic employee information with photo
      const basicData = {
        employee_id: data.employee_id,
        employee_first_name: data.employee_first_name,
        employee_middle_name: data.employee_middle_name || '',
        employee_last_name: data.employee_last_name,
        employee_company: data.employee_company,
        employee_department: data.employee_department || '',
        employee_designation: data.employee_designation || '',
        employee_appointment_location: data.employee_appointment_location || '',
        employee_working_location: data.employee_working_location || '',
        employee_salary_location: data.employee_salary_location || '',
        employee_status: data.employee_status,
        employee_hiring_date: formatDate(data.employee_hiring_date),
        employee_joining_date: formatDate(data.employee_joining_date),
        employee_termination_date: formatDate(data.employee_termination_date),
        employee_resigned_date: formatDate(data.employee_resigned_date),
        employee_retired_date: formatDate(data.employee_retired_date),
      };

      const createdEmployee = await createEmployee(basicData, selectedPhoto);
      const employeeId = createdEmployee.employee_id;

      // Step 2: Create personal information
      const personalData = {
        employee_id: employeeId,
        employee_gender: data.employee_gender,
        employee_fathers_name: data.employee_fathers_name,
        employee_mothers_name: data.employee_mothers_name,
        employee_marital_status: data.employee_marital_status,
        employee_spouse_name: data.employee_spouse_name || '',
        employee_blood_group: data.employee_blood_group,
        employee_religion: data.employee_religion || 'Islam',
        employee_date_of_birth: formatDate(data.employee_date_of_birth),
      };

      await createEmployeePersonalInfo(personalData);

      // Step 3: Create contact information
      const contactData = {
        employee_id: employeeId,
        employee_personal_contact_no: data.employee_personal_contact_no,
        employee_alternative_contact_no: data.employee_alternative_contact_no || '',
        employee_office_contact_no: data.employee_office_contact_no || '',
        employee_personal_email: data.employee_personal_email,
        employee_office_email: data.employee_office_email || '',
        employee_present_address: data.employee_present_address,
        employee_permanent_address: data.employee_permanent_address,
      };

      await createEmployeeContactInfo(contactData);

      // Step 4: Create educational information with certificates
      const educationalData = {
        employee_id: employeeId,
        employee_highest_achieved_degree: data.employee_highest_achieved_degree,
        employee_highest_achieving_institution_name: data.employee_highest_achieving_institution_name,
      };

      const educationalFiles = {
        employee_psc_certificate: selectedFiles.employee_psc_certificate,
        employee_jsc_certificate: selectedFiles.employee_jsc_certificate,
        employee_ssc_certificate: selectedFiles.employee_ssc_certificate,
        employee_hsc_certificate: selectedFiles.employee_hsc_certificate,
        employee_diploma_certificate: selectedFiles.employee_diploma_certificate,
        employee_bachelor_certificate: selectedFiles.employee_bachelor_certificate,
        employee_master_certificate: selectedFiles.employee_master_certificate,
        employee_phd_certificate: selectedFiles.employee_phd_certificate,
      };

      await createEmployeeEducationalInfo(educationalData, educationalFiles);

      // Step 5: Create work experience (if provided)
      if (data.employee_previous_organization_name) {
        const workExperienceData = {
          employee_id: employeeId,
          employee_previous_organization_name: data.employee_previous_organization_name,
          employee_previous_organization_designation: data.employee_previous_organization_designation || '',
          employee_previous_organization_joining_date: formatDate(data.employee_previous_organization_joining_date),
          employee_previous_organization_leaving_date: formatDate(data.employee_previous_organization_leaving_date),
        };

        await createEmployeeWorkExperience(
          workExperienceData,
          selectedFiles.employee_previous_organization_experience_certificate
        );
      }

      // Step 6: Create nationality information with documents
      const nationalityData = {
        employee_id: employeeId,
        employee_nationality: data.employee_nationality,
        employee_national_id: data.employee_national_id || '',
        employee_passport_number: data.employee_passport_number || '',
        employe_ssn: data.employe_ssn || '',
      };

      const nationalityFiles = {
        employee_national_id_scanned_copy: selectedFiles.employee_national_id_scanned_copy,
        employee_passport_scanned_copy: selectedFiles.employee_passport_scanned_copy,
        employee_other_nationality_document: selectedFiles.employee_other_nationality_document,
      };

      await createEmployeeNationalityInfo(nationalityData, nationalityFiles);

      // ✅ UPDATED: Step 7: Create bank information (only if any bank data is provided)
      const hasBankData = data.bank_name || data.branch_name || data.account_number || data.account_type || data.account_holder_name || data.bank_address;

      if (hasBankData) {
        const bankData = {
          employee_id: employeeId,
          bank_name: data.bank_name || '',
          branch_name: data.branch_name || '',
          account_number: data.account_number || '',
          account_type: data.account_type || 'Salary',
          account_holder_name: data.account_holder_name || `${data.employee_full_name}`,
          bank_address: data.bank_address || '',
        };

        await createEmployeeBankInfo(bankData);
      }

      // Step 8: Create medical history
      const medicalData = {
        employee_id: employeeId,
        asthma_history: data.asthma_history || false,
        diabetes_history: data.diabetes_history || false,
        heart_disease_history: data.heart_disease_history || false,
        epilepsy_history: data.epilepsy_history || false,
        kidney_disease_history: data.kidney_disease_history || false,
        blood_pressure_history: data.blood_pressure_history || false,
        allergy_history: data.allergy_history || '',
      };

      await createEmployeeMedicalHistory(medicalData);

      // Step 9: Create police case information
      const policeCaseData = {
        employee_id: employeeId,
        police_case_history: data.police_case_history || false,
        police_case_description: data.police_case_description || '',
      };

      await createEmployeePoliceCaseInfo(policeCaseData);

      if (emergencyContacts.length > 0) {
        for (const contact of emergencyContacts) {
          // Only create contacts that have required fields filled
          if (contact.employee_emergency_contact_name && contact.employee_emergency_contact_no) {
            const emergencyContactData = {
              employee_emergency_contact_name: contact.employee_emergency_contact_name,
              employee_emergency_contact_relationship: contact.employee_emergency_contact_relationship,
              employee_emergency_contact_no: contact.employee_emergency_contact_no,
              employee_emergency_contact_address: contact.employee_emergency_contact_address || ''
            };

            try {
              await createEmployeeEmergencyContact(employeeId, emergencyContactData);
            } catch (error) {
              console.warn('Failed to create emergency contact:', error.message);
              // Don't fail the entire employee creation if emergency contact fails
            }
          }
        }
      }

      // Step 10: Create salary structure assignment
      if (data.salary_structure && data.salary_effective_from) {
        const salaryStructureData = {
          employee: employeeId, // ✅ FIXED: Use 'employee' not 'employee_id'
          salary_structure: data.salary_structure,
          effective_from: formatDate(data.salary_effective_from),
          effective_to: formatDate(data.salary_effective_to),
          custom_base_salary: data.custom_base_salary || null,
          custom_hourly_rate: data.custom_hourly_rate || null,
          is_active: true,
          remarks: data.salary_remarks || '',
        };

        const salaryAssignmentResponse = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/create/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_TOKEN}`,
          },
          body: JSON.stringify(salaryStructureData),
        });

        if (!salaryAssignmentResponse.ok) {
          const errorData = await salaryAssignmentResponse.json();
          // ✅ IMPROVED: Better error handling for salary structure
          console.warn('Salary structure assignment failed:', errorData);
          // Don't fail the entire employee creation if salary structure fails
          // throw new Error(errorData.error || 'Failed to assign salary structure');
        }
      }

      // Step 11: Create work schedule assignment
      if (data.employee_workshift && data.schedule_effective_from) {
        const isCurrentValue = data.schedule_is_current === true ? true : false;

        const workScheduleData = {
          employee: employeeId,
          workshift: parseInt(data.employee_workshift), // Ensure it's an integer
          effective_from: formatDate(data.schedule_effective_from),
          effective_to: formatDate(data.schedule_effective_to) || null,
          is_current: isCurrentValue
        };

        try {
          const workScheduleResponse = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/create/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(workScheduleData),
          });

          if (!workScheduleResponse.ok) {
            const errorData = await workScheduleResponse.json();
            console.error('Work schedule assignment failed:', errorData);
            throw new Error(errorData.error || errorData.detail || 'Failed to create work schedule');
          }
        } catch (scheduleError) {
          console.warn('Work schedule creation failed:', scheduleError.message);
          // Don't fail the entire employee creation if work schedule fails
        }
      }

      setSuccess('Employee created successfully!');

      // Use window.location.href for clean navigation
      setTimeout(() => {
        window.location.href = `/employees/${employeeId}`;
      }, 2000);

    } catch (error) {
      // console.error('Error creating employee:', error);
      setError(error.message || 'Failed to create employee. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Render functions for each tab
  const renderBasicInformation = () => (
    <Row>
      {/* Company, Department, Designation */}
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info" className="py-2">
            <small>
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              <strong>Selection Flow:</strong> Company → Location → Department | Company → Designation | Employee ID will be auto-generated
            </small>
          </Alert>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="employee_company" className="form-label">Company *</label>
          <Controller
            name="employee_company"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={companies}
                valueKey="id"
                labelKey="name"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Company"
                name="employee_company"
                disabled={uiPermissions.isReadOnly}
                isInvalid={!!errors.employee_company}
              />
            )}
          />
          {errors.employee_company && (
            <div className="invalid-feedback d-block">{errors.employee_company.message}</div>
          )}
          {selectedCompany && (
            <Form.Text className="text-success">
              Selected: {companies.find(c => c.id.toString() === selectedCompany.toString())?.name} |
              Locations: {filteredLocations.length} |
              Departments: {filteredDepartments.length}
            </Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_appointment_location" className="form-label">Appointment Location</label>
          <Controller
            name="employee_appointment_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredLocations.map(loc => ({ id: loc.id, display: `${loc.name} - ${loc.location_type}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Location"
                name="employee_appointment_location"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredLocations.length === 0 && (
            <Form.Text className="text-warning">No locations available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_working_location" className="form-label">Working Location</label>
          <Controller
            name="employee_working_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredLocations.map(loc => ({ id: loc.id, display: `${loc.name} - ${loc.location_type}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Location"
                name="employee_working_location"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_department" className="form-label">Department</label>
          <Controller
            name="employee_department"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredDepartments}
                valueKey="id"
                labelKey="name"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Department"
                name="employee_department"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredDepartments.length === 0 && (
            <Form.Text className="text-warning">No departments available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_designation" className="form-label">Designation</label>
          <Controller
            name="employee_designation"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredDesignations}
                valueKey="id"
                labelKey="title"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Designation"
                name="employee_designation"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredDesignations.length === 0 && (
            <Form.Text className="text-warning">No designations available for this company</Form.Text>
          )}
        </div>
      </Col>

      {/* ✅ PERMISSIONS: Employee ID with Auto-Generation and permission checks */}
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_id" className="form-label">Employee ID *</label>
          <InputGroup>
            <Controller
              name="employee_id"
              control={control}
              render={({ field }) => (
                <Form.Control
                  {...field}
                  type="text"
                  placeholder="Will be auto-generated"
                  className={errors.employee_id ? 'is-invalid' : ''}
                  disabled={uiPermissions.isReadOnly}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    handleEmployeeIdChange(e.target.value);
                  }}
                />
              )}
            />
            <AppButton
              variant="outline-primary"
              onClick={handleManualGenerateEmployeeId}
              disabled={isGeneratingId || !selectedCompany || (!selectedAppointmentLocation && !selectedWorkingLocation) || uiPermissions.isReadOnly}
              title={uiPermissions.isReadOnly ? "Read-only access" : "Generate new employee ID"}
            >
              {isGeneratingId ? (
                <div className="spinner-border spinner-border-sm" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              ) : (
                <IconifyIcon icon="solar:refresh-broken" />
              )}
            </AppButton>
          </InputGroup>

          {errors.employee_id && (
            <div className="invalid-feedback d-block">{errors.employee_id.message}</div>
          )}

          {idGenerationError && (
            <div className="text-danger small mt-1">
              <IconifyIcon icon="solar:danger-circle-broken" className="me-1" />
              {idGenerationError}
            </div>
          )}

          {generatedId && !isIdManuallyChanged && (
            <div className="text-success small mt-1">
              <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
              Auto-generated ID: <code>{generatedId}</code>
            </div>
          )}

          {isIdManuallyChanged && (
            <div className="text-warning small mt-1">
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              Using custom employee ID
            </div>
          )}

          <Form.Text className="text-muted">
            System generated Employee ID based on company settings and ID availability!
          </Form.Text>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_status" className="form-label">Employment Status *</label>
          <Controller
            name="employee_status"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Active', 'Inactive', 'On Leave', 'Resigned', 'Terminated', 'Retired'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  setValue("employee_resigned_date", null);
                  setValue("employee_termination_date", null);
                  setValue("employee_retired_date", null);
                }}
                placeholder="Select Employment Status"
                name="employee_status"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>

      {/* Name Fields */}
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_first_name"
            placeholder="Enter First Name"
            label="First Name *"
            error={errors.employee_first_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_middle_name"
            placeholder="Enter Middle Name"
            label="Middle Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_last_name"
            placeholder="Enter Last Name"
            label="Last Name *"
            error={errors.employee_last_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Date Fields */}
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_hiring_date"
            type="date"
            label="Hiring Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_joining_date"
            type="date"
            label="Joining Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      {employeeStatus === 'Resigned' && (
        <Col lg={6}>
          <div className="mb-3">
            <TextFormInput
              control={control}
              name="employee_resigned_date"
              type="date"
              label="Resignation Date"
              disabled={uiPermissions.isReadOnly}
            />
          </div>
        </Col>
      )}
      {employeeStatus === 'Terminated' && (
        <Col lg={6}>
          <div className="mb-3">
            <TextFormInput
              control={control}
              name="employee_termination_date"
              type="date"
              label="Termination Date"
              disabled={uiPermissions.isReadOnly}
            />
          </div>
        </Col>
      )}
      {employeeStatus === 'Retired' && (
        <Col lg={6}>
          <div className="mb-3">
            <TextFormInput
              control={control}
              name="employee_retired_date"
              type="date"
              label="Retired Date"
              disabled={uiPermissions.isReadOnly}
            />
          </div>
        </Col>
      )}

      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_salary_location" className="form-label">Salary Location (Optional)</label>
          <Controller
            name="employee_salary_location"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredLocations.map(loc => ({ id: loc.id, display: `${loc.name} - ${loc.location_type}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  field.onChange(val === '' ? '' : val);
                }}
                placeholder="Select Salary Location"
                name="employee_salary_location"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
        </div>
      </Col>

      {/* ✅ PERMISSIONS: Photo Upload with permission check */}
      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="employee_photo" className="form-label">Employee Photo</label>
          <Form.Control
            type="file"
            id="employee_photo"
            accept="image/*"
            onChange={handlePhotoChange}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">
            Upload employee photo (Max 5MB, JPG/PNG)
            {uiPermissions.isReadOnly && <span className="text-warning"> - Read-only mode</span>}
          </Form.Text>
        </div>
        {localPhotoPreview && (
          <div className="mb-3">
            <label className="form-label">Photo Preview</label>
            <div className="d-flex justify-content-center">
              <Image
                src={localPhotoPreview}
                alt="Photo preview"
                width={120}
                height={120}
                className="rounded-circle border"
                style={{ objectFit: 'cover' }}
              />
            </div>
          </div>
        )}
      </Col>
    </Row>
  );

  const renderPersonalInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_gender" className="form-label">Gender *</label>
          <Controller
            name="employee_gender"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={[
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'other', label: 'Other' },
                  { value: 'prefer_not_to_say', label: 'Prefer Not to Say' }
                ]}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Gender"
                name="employee_gender"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_date_of_birth"
            type="date"
            label="Date of Birth *"
            error={errors.employee_date_of_birth?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_fathers_name"
            placeholder="Father's Name"
            label="Father's Name *"
            error={errors.employee_fathers_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_mothers_name"
            placeholder="Mother's Name"
            label="Mother's Name *"
            error={errors.employee_mothers_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
            <label htmlFor="employee_religion" className="form-label">Religion *</label>
            <Controller
                name="employee_religion"
                control={control}
                render={({ field }) => (
                    <UniversalSearchableDropdown
                        options={['Islam', 'Hinduism', 'Christian', 'Buddhism'].map(v => ({ value: v, label: v }))}
                        valueKey="value"
                        labelKey="label"
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.value)}
                        placeholder="Select Religion"
                        name="employee_religion"
                    />
                )}
            />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_marital_status" className="form-label">Marital Status *</label>
          <Controller
            name="employee_marital_status"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Single', 'Married', 'Divorced', 'Widowed', 'Widower'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Marital Status"
                name="employee_marital_status"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_spouse_name"
            placeholder="Spouse Name"
            label="Spouse Name (if married)"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_blood_group" className="form-label">Blood Group *</label>
          <Controller
            name="employee_blood_group"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Blood Group"
                name="employee_blood_group"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
    </Row>
  );

  const renderContactInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_personal_contact_no"
            placeholder="+1234567890"
            label="Personal Contact *"
            error={errors.employee_personal_contact_no?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_alternative_contact_no"
            placeholder="+1234567890"
            label="Alternative Contact"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_office_contact_no"
            placeholder="+1234567890"
            label="Office Contact"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_personal_email"
            type="email"
            placeholder="john@example.com"
            label="Personal Email *"
            error={errors.employee_personal_email?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_office_email"
            type="email"
            placeholder="john@company.com"
            label="Office Email"
            error={errors.employee_office_email?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="employee_present_address"
            label="Present Address *"
            rows={3}
            placeholder="Enter present address"
            error={errors.employee_present_address?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="employee_permanent_address"
            label="Permanent Address *"
            rows={3}
            placeholder="Enter permanent address"
            error={errors.employee_permanent_address?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Emergency Contacts Section */}
      <Col lg={12}>
        <div className="mb-3 mt-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="mb-0">
              <IconifyIcon icon="solar:phone-calling-broken" className="me-2" />
              Emergency Contacts
            </h6>
            {!uiPermissions.isReadOnly && (
              <AppButton
                variant="outline-primary"
                size="sm"
                onClick={addEmergencyContact}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Add Contact
              </AppButton>
            )}
          </div>

          {emergencyContacts.length === 0 ? (
            <Alert variant="info" className="py-2">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
              No emergency contacts added yet. Click &quot;Add Contact&quot; to add emergency contact information.
            </Alert>
          ) : (
            emergencyContacts.map((contact, index) => (
              <Card key={contact.id} className="mb-3 border">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="mb-0">Emergency Contact {index + 1}</h6>
                    {!uiPermissions.isReadOnly && (
                      <AppButton
                        variant="outline-danger"
                        size="sm"
                        onClick={() => removeEmergencyContact(contact.id)}
                      >
                        <IconifyIcon icon="solar:trash-bin-trash-broken" />
                      </AppButton>
                    )}
                  </div>

                  <Row>
                    <Col md={6}>
                      <div className="mb-3">
                        <label className="form-label">Contact Name *</label>
                        <Form.Control
                          type="text"
                          placeholder="Emergency contact name"
                          value={contact.employee_emergency_contact_name}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_name', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="mb-3">
                        <label className="form-label">Relationship *</label>
                        <UniversalSearchableDropdown
                          options={['Father', 'Mother', 'Brother', 'Sister', 'Spouse', 'Friend', 'Others'].map(v => ({ value: v, label: v }))}
                          valueKey="value"
                          labelKey="label"
                          value={contact.employee_emergency_contact_relationship}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_relationship', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                          placeholder="Select Relationship"
                          name={`relationship_${contact.id}`}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="mb-3">
                        <label className="form-label">Contact Number *</label>
                        <Form.Control
                          type="text"
                          placeholder="+1234567890"
                          value={contact.employee_emergency_contact_no}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_no', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                        />
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="mb-3">
                        <label className="form-label">Address</label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          placeholder="Emergency contact address"
                          value={contact.employee_emergency_contact_address}
                          onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_address', e.target.value)}
                          disabled={uiPermissions.isReadOnly}
                        />
                      </div>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            ))
          )}
        </div>
      </Col>
    </Row>
  );

  const renderEducationalInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_highest_achieved_degree" className="form-label">Highest Degree *</label>
          <Controller
            name="employee_highest_achieved_degree"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['PSC', 'JSC', 'SSC', 'HSC', 'Diploma', 'Bachelor', 'Master', 'PhD'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Highest Degree"
                name="employee_highest_achieved_degree"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_highest_achieving_institution_name"
            placeholder="University/Institution Name"
            label="Institution Name *"
            error={errors.employee_highest_achieving_institution_name?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Educational Certificates Upload */}
      <Col lg={12}>
        <h5 className="mb-3 mt-4">Educational Certificates</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">PSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_psc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">JSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_jsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">SSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_ssc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">HSC Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_hsc_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Diploma Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_diploma_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Bachelor Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_bachelor_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Master Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_master_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">PhD Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_phd_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
    </Row>
  );

  const renderWorkExperience = () => (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
            Work experience information is optional. Fill only if the employee has previous work experience.
          </Alert>
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_name"
            placeholder="Previous Organization Name"
            label="Previous Organization Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_designation"
            placeholder="Previous Designation"
            label="Previous Designation"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_joining_date"
            type="date"
            label="Previous Job Joining Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_previous_organization_leaving_date"
            type="date"
            label="Previous Job Leaving Date"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <label className="form-label">Experience Certificate</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_previous_organization_experience_certificate', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">
            PDF, DOC, or Image files (Max 10MB)
            {uiPermissions.isReadOnly && <span className="text-warning"> - Disabled in read-only mode</span>}
          </Form.Text>
        </div>
      </Col>
    </Row>
  );

  const renderNationalityInformation = () => (
    <Row>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="employee_nationality" className="form-label">Nationality *</label>
          <Controller
            name="employee_nationality"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Bangladeshi', 'Indian', 'Emirati', 'Nepali', 'Bhutanese', 'Sri Lankan', 'Pakistani', 'Afghani', 'Other'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Nationality"
                name="employee_nationality"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_national_id"
            placeholder="National ID Number"
            label="National ID Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employee_passport_number"
            placeholder="Passport Number"
            label="Passport Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="employe_ssn"
            placeholder="Social Security Number"
            label="SSN"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      {/* Identity Documents Upload */}
      <Col lg={12}>
        <h5 className="mb-3 mt-4">Identity Documents</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">National ID Scanned Copy</label>
          <Form.Control
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_national_id_scanned_copy', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label className="form-label">Passport Scanned Copy</label>
          <Form.Control
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_passport_scanned_copy', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">PDF or Image files (Max 10MB)</Form.Text>
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <label className="form-label">Other Nationality Document</label>
          <Form.Control
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => handleFileChange('employee_other_nationality_document', e.target.files[0])}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Any other nationality-related document (Max 10MB)</Form.Text>
        </div>
      </Col>
    </Row>
  );

  const renderMedicalHistory = () => (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info">
            <IconifyIcon icon="solar:health-broken" className="me-2" />
            Medical history information is confidential and optional. This information helps in emergency situations.
          </Alert>
        </div>
      </Col>
      <Col lg={12}>
        <h5 className="mb-3">Medical History</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="asthma_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="asthma_history"
                label="Asthma History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="diabetes_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="diabetes_history"
                label="Diabetes History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="heart_disease_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="heart_disease_history"
                label="Heart Disease History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="epilepsy_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="epilepsy_history"
                label="Epilepsy History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="kidney_disease_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="kidney_disease_history"
                label="Kidney Disease History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="blood_pressure_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="blood_pressure_history"
                label="Blood Pressure History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="allergy_history"
            label="Allergy History"
            rows={3}
            placeholder="Describe any known allergies or leave blank if none"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
    </Row>
  );

  const renderPoliceCaseInformation = () => (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="warning">
            <IconifyIcon icon="solar:shield-broken" className="me-2" />
            Police case information is confidential and optional. This information is required for security clearance purposes.
          </Alert>
        </div>
      </Col>
      <Col lg={12}>
        <h5 className="mb-3">Police Case Information</h5>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <Controller
            name="police_case_history"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="police_case_history"
                label="Any Police Case History"
                checked={field.value || false}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="police_case_description"
            label="Police Case Description (if any)"
            rows={4}
            placeholder="Describe any police case history or leave blank if none"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
    </Row>
  );

  // ✅ UPDATED: Bank Information render function with clear optional messaging
  const renderBankInformation = () => (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="info">
            <IconifyIcon icon="solar:card-broken" className="me-2" />
            <strong>Bank information is completely optional.</strong> You can skip this section and complete it later if needed.
          </Alert>
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="bank_name"
            placeholder="Bank Name"
            label="Bank Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="branch_name"
            placeholder="Branch Name"
            label="Branch Name"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="bank_address"
            label="Bank Address"
            rows={2}
            placeholder="Enter bank address"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="account_number"
            placeholder="Account Number"
            label="Account Number"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
      <Col lg={6}>
        <div className="mb-3">
          <label htmlFor="account_type" className="form-label">Account Type</label>
          <Controller
            name="account_type"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={['Savings', 'Salary', 'Current', 'Joint', 'Business', 'Corporate', 'NRI', 'Student', 'Zero Balance', 'Fixed Deposit', 'Recurring Deposit'].map(v => ({ value: v, label: v }))}
                valueKey="value"
                labelKey="label"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Account Type"
                name="account_type"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
        </div>
      </Col>
      <Col lg={12}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="account_holder_name"
            placeholder="Account Holder Name"
            label="Account Holder Name"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">
            Leave blank to auto-fill with employee name
          </Form.Text>
        </div>
      </Col>
    </Row>
  );

  const renderSalaryStructure = () => (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="salary_structure" className="form-label">Salary Structure *</label>
          <Controller
            name="salary_structure"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredSalaryStructures.map(str => ({ id: str.id, display: `${str.structure_name} - ${str.company_name}${str.base_salary ? ` (Base: ${str.base_salary})` : ''}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Salary Structure"
                name="salary_structure"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {errors.salary_structure && (
            <div className="invalid-feedback d-block">{errors.salary_structure.message}</div>
          )}
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first</Form.Text>
          )}
          {selectedCompany && filteredSalaryStructures.length === 0 && (
            <Form.Text className="text-warning">No salary structures available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="salary_effective_from"
            type="date"
            label="Effective From *"
            error={errors.salary_effective_from?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="salary_effective_to"
            type="date"
            label="Effective To (Optional)"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Leave blank if currently active</Form.Text>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
          <Alert variant="warning" className="py-2">
            <small>
              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
              <strong>Custom Salary Override:</strong> You can override the salary structure&apos;s default amounts below. Only fill if different from structure defaults.
            </small>
          </Alert>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="custom_base_salary"
            type="number"
            step="0.01"
            placeholder="0.00"
            label="Custom Base Salary (Optional)"
            error={errors.custom_base_salary?.message}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Override base salary if different from structure</Form.Text>
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="custom_hourly_rate"
            type="number"
            step="0.01"
            placeholder="0.00"
            label="Custom Hourly Rate (Optional)"
            error={errors.custom_hourly_rate?.message}
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Override hourly rate if different from structure</Form.Text>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
          <TextAreaFormInput
            control={control}
            name="salary_remarks"
            label="Salary Assignment Remarks"
            rows={3}
            placeholder="Any additional notes about this salary assignment"
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>
    </Row>
  );

  // Add renderWorkSchedule function (add this after renderSalaryStructure function)
  const renderWorkSchedule = () => (
    <Row>
      <Col lg={12}>
        <div className="mb-3">
          <label htmlFor="employee_workshift" className="form-label">Work Shift *</label>
          <Controller
            name="employee_workshift"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={filteredWorkShifts.map(shift => ({ id: shift.id, display: `${shift.name} (${shift.start_time} - ${shift.end_time})${shift.flexible_hours ? ' - Flexible Hours' : ''}${shift.is_night_shift ? ' - Night Shift' : ''}` }))}
                valueKey="id"
                labelKey="display"
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Select Work Shift"
                name="employee_workshift"
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          {errors.employee_workshift && (
            <div className="invalid-feedback d-block">{errors.employee_workshift.message}</div>
          )}
          {!selectedCompany && (
            <Form.Text className="text-muted">Please select a company first to see available work shifts</Form.Text>
          )}
          {selectedCompany && filteredWorkShifts.length === 0 && (
            <Form.Text className="text-warning">No work shifts available for this company</Form.Text>
          )}
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="schedule_effective_from"
            type="date"
            label="Schedule Effective From *"
            error={errors.schedule_effective_from?.message}
            disabled={uiPermissions.isReadOnly}
          />
        </div>
      </Col>

      <Col lg={6}>
        <div className="mb-3">
          <TextFormInput
            control={control}
            name="schedule_effective_to"
            type="date"
            label="Schedule Effective To (Optional)"
            disabled={uiPermissions.isReadOnly}
          />
          <Form.Text className="text-muted">Leave blank if this is a permanent schedule</Form.Text>
        </div>
      </Col>

      <Col lg={12}>
        <div className="mb-3">
          <Controller
            name="schedule_is_current"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="schedule_is_current"
                label="Set as Current Active Schedule"
                checked={!!field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={uiPermissions.isReadOnly}
              />
            )}
          />
          <Form.Text className="text-muted">
            Check this if this should be the employee&apos;s current active schedule
          </Form.Text>
        </div>
      </Col>
    </Row>
  );

  const mandatorySteps = ['basic', 'personal', 'contact', 'education', 'nationality', 'salary_structure', 'work_schedule'];

  const isOptionalTabFilled = (key, data) => {
    if (!data) return false;
    if (key === 'work_experience') {
      return !!(data.employee_previous_organization_name || data.employee_previous_organization_designation);
    }
    if (key === 'medical') {
      return !!(data.employee_blood_pressure || data.employee_any_food_allergies || data.employee_chronic_illness_details || data.employee_any_other_medical_history);
    }
    if (key === 'police_case') {
      return !!(data.employee_any_police_case_history || data.employee_any_police_case_details);
    }
    if (key === 'bank') {
      return !!(data.employee_bank_account_no || data.employee_bank_name || data.employee_bank_account_name);
    }
    return false;
  };

  const tabs = [
    { key: 'basic', label: 'Basic Info', icon: 'solar:user-broken', content: renderBasicInformation },
    { key: 'personal', label: 'Personal', icon: 'solar:heart-broken', content: renderPersonalInformation },
    { key: 'contact', label: 'Contact', icon: 'solar:phone-broken', content: renderContactInformation },
    { key: 'education', label: 'Education', icon: 'solar:book-broken', content: renderEducationalInformation },
    { key: 'work_experience', label: 'Experience', icon: 'solar:case-broken', content: renderWorkExperience },
    { key: 'nationality', label: 'Nationality', icon: 'solar:flag-broken', content: renderNationalityInformation },
    { key: 'medical', label: 'Medical History', icon: 'solar:medical-kit-broken', content: renderMedicalHistory },
    { key: 'police_case', label: 'Police Case', icon: 'solar:shield-broken', content: renderPoliceCaseInformation },
    { key: 'bank', label: 'Bank Info', icon: 'solar:card-broken', content: renderBankInformation },
    { key: 'salary_structure', label: 'Salary Structure', icon: 'solar:dollar-broken', content: renderSalaryStructure },
    { key: 'work_schedule', label: 'Work Schedule', icon: 'solar:clock-circle-broken', content: renderWorkSchedule }
  ];

  const currentStepIndex = tabs.findIndex(t => t.key === activeTab) !== -1
    ? tabs.findIndex(t => t.key === activeTab)
    : 0;

  const handleNextStep = () => {
    if (currentStepIndex < tabs.length - 1) {
      setActiveTab(tabs[currentStepIndex + 1].key);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setActiveTab(tabs[currentStepIndex - 1].key);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {error && (
        <Alert variant="danger" className="mb-3">
          <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
          {error}
        </Alert>
      )}

      {success && (
        <Alert variant="success" className="mb-3">
          <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
          {success}
        </Alert>
      )}

      <Card className="overflow-hidden">
        <CardBody className="p-0">
          <Tab.Container activeKey={activeTab} onSelect={setActiveTab}>
            <Row className="g-0">
              {/* Left Column: Stepper Sidebar */}
              <Col lg={3} md={4} className="border-end p-3 d-flex flex-column" style={{ minHeight: '600px', backgroundColor: 'rgba(120, 120, 120, 0.06)' }}>
                <div className="mb-4 mt-2 px-2">
                  <h5 className="text-uppercase tracking-wider fs-11 text-muted fw-bold mb-1">Onboarding Wizard</h5>
                  <p className="text-muted fs-11 mb-0">Fill in all steps to add the employee</p>
                </div>

                <div className="position-relative d-flex flex-column gap-2 flex-grow-1">
                  {/* Vertical Progress Connector Line */}
                  <div
                    className="position-absolute"
                    style={{
                      top: '18px',
                      bottom: '18px',
                      left: '21px',
                      width: '2px',
                      backgroundColor: 'rgba(120, 120, 120, 0.15)',
                      zIndex: 0
                    }}
                  />

                  {tabs.map((tab, idx) => {
                    const isActive = activeTab === tab.key;
                    const isCompleted = localCompletedTabs[tab.key] && !tabErrors[tab.key];
                    const hasError = tabErrors[tab.key];
                    const isMandatory = mandatorySteps.includes(tab.key);
                    const isFilled = !isMandatory && isOptionalTabFilled(tab.key, watchedFields);

                    let circleBg = 'rgba(255, 255, 255, 0.03)';
                    let circleBorderColor = 'rgba(255, 255, 255, 0.15)';
                    let iconColor = 'rgba(255, 255, 255, 0.4)';
                    let borderStyle = 'dashed';
                    let labelColorClass = 'text-muted';
                    let subtitle = 'Pending';
                    let renderIcon = <IconifyIcon icon={tab.icon} className="fs-16" />;

                    if (isActive) {
                      circleBg = 'rgba(147, 51, 234, 0.08)';
                      circleBorderColor = '#9333ea';
                      iconColor = '#9333ea';
                      borderStyle = 'solid';
                      labelColorClass = 'text-primary fw-bold';
                      subtitle = isMandatory ? 'Current Step (Mandatory)' : 'Current Step (Optional)';
                    } else if (isMandatory) {
                      if (isCompleted) {
                        circleBg = 'rgba(16, 185, 129, 0.06)';
                        circleBorderColor = '#10b981';
                        iconColor = '#10b981';
                        borderStyle = 'solid';
                        labelColorClass = 'text-success';
                        subtitle = 'Completed';
                        renderIcon = <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />;
                      } else {
                        circleBg = 'rgba(239, 68, 68, 0.06)';
                        circleBorderColor = '#ef4444';
                        iconColor = '#ef4444';
                        borderStyle = 'solid';
                        labelColorClass = 'text-danger';
                        subtitle = 'Mandatory';
                        renderIcon = <IconifyIcon icon="solar:danger-circle-broken" className="fs-16" />;
                      }
                    } else {
                      // Optional Step -> GREEN/Teal
                      circleBg = 'rgba(16, 185, 129, 0.04)';
                      circleBorderColor = '#10b981';
                      iconColor = '#10b981';
                      labelColorClass = 'text-success';
                      
                      if (isFilled) {
                        borderStyle = 'solid';
                        subtitle = 'Completed (Optional)';
                        renderIcon = <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />;
                      } else {
                        borderStyle = 'dashed';
                        subtitle = 'Optional';
                      }
                    }

                    return (
                      <div
                        key={tab.key}
                        className={`d-flex align-items-center gap-3 cursor-pointer px-2 py-2 rounded position-relative transition-all`}
                        style={{
                          zIndex: 1,
                          backgroundColor: isActive ? 'rgba(147, 51, 234, 0.06)' : 'transparent',
                          transition: 'background-color 0.2s ease'
                        }}
                        onClick={() => setActiveTab(tab.key)}
                      >
                        {/* Custom Circular Node */}
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center"
                          style={{
                            width: '32px',
                            height: '32px',
                            backgroundColor: circleBg,
                            border: `2px ${borderStyle} ${circleBorderColor}`,
                            color: iconColor,
                            transition: 'all 0.2s ease'
                          }}
                        >
                          {renderIcon}
                        </div>

                        {/* Step Details Label */}
                        <div className="d-flex flex-column text-start">
                          <span className={`fs-13 fw-semibold transition-all ${labelColorClass}`}>
                            {tab.label}
                          </span>
                          <span className="text-muted fs-10" style={{ opacity: 0.6 }}>
                            {subtitle}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Col>

              {/* Right Column: Content Area */}
              <Col lg={9} md={8} className="p-4 d-flex flex-column justify-content-between" style={{ minHeight: '600px' }}>
                <div>
                  {/* Step Header */}
                  <div 
                    className="d-flex align-items-center justify-content-between mb-4 pb-3"
                    style={{ borderBottom: '1px solid rgba(120, 120, 120, 0.15)' }}
                  >
                    <div>
                      <h4 className="m-0 d-flex align-items-center gap-2">
                        <IconifyIcon icon={tabs[currentStepIndex].icon} className="text-primary" />
                        {tabs[currentStepIndex].label}
                      </h4>
                      <p className="text-muted fs-12 m-0 mt-1">
                        Step {currentStepIndex + 1} of {tabs.length} &mdash; Fill in the section details below.
                      </p>
                    </div>

                    {/* Progress Badge */}
                    <Badge bg="dark" className="border border-secondary px-3 py-2 fs-12 text-white">
                      Progress: {Math.round((Object.values(localCompletedTabs).filter(Boolean).length / tabs.length) * 100)}%
                    </Badge>
                  </div>

                  {/* Active Panel Content */}
                  <Tab.Content className="pe-1">
                    {tabs.map(tab => (
                      <Tab.Pane key={tab.key} eventKey={tab.key}>
                        {tab.content()}
                      </Tab.Pane>
                    ))}
                  </Tab.Content>
                </div>

                {/* Footer Navigation Area */}
                <div>
                  <div 
                    className="mt-5 pt-3 d-flex flex-wrap justify-content-between align-items-center gap-3"
                    style={{ borderTop: '1px solid rgba(120, 120, 120, 0.15)' }}
                  >
                    {/* Navigation Buttons */}
                    <div className="d-flex gap-2">
                      <AppButton
                        variant="light"
                        className="px-4"
                        disabled={currentStepIndex === 0}
                        onClick={handlePrevStep}
                        type="button"
                      >
                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                        Back
                      </AppButton>

                      {currentStepIndex < tabs.length - 1 && (
                        <AppButton
                          variant="primary"
                          className="px-4"
                          onClick={handleNextStep}
                          type="button"
                        >
                          Next Step
                          <IconifyIcon icon="solar:arrow-right-broken" className="ms-1" />
                        </AppButton>
                      )}
                    </div>

                    {/* Global Actions */}
                    <div className="d-flex gap-2">
                      {uiPermissions.canCreate && (
                        <AppButton
                          variant={currentStepIndex === tabs.length - 1 ? "success" : "outline-primary"}
                          type="submit"
                          className="px-4"
                          disabled={loading}
                        >
                          {loading ? (
                            <>
                              <div className="spinner-border spinner-border-sm me-2" role="status" />
                              Creating...
                            </>
                          ) : (
                            <>
                              <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                              Create Employee
                            </>
                          )}
                        </AppButton>
                      )}

                      <AppButton
                        variant="danger"
                        className="px-4"
                        type="button"
                        onClick={handleCancel}
                        disabled={loading}
                      >
                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                        {uiPermissions.isReadOnly ? 'Back' : 'Cancel'}
                      </AppButton>
                    </div>
                  </div>

                  {/* Checklist of Missing Information */}
                  {Object.keys(tabErrors).length > 0 && (
                    <Alert variant="warning" className="mt-4 mb-0">
                      <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                      <strong>Please correct the following section details:</strong>
                      <ul className="mb-0 mt-2 fs-12">
                        {Object.entries(tabErrors).map(([tabKey, errorMessage]) => (
                          <li key={tabKey} style={{ cursor: 'pointer' }} onClick={() => setActiveTab(tabKey)} className="my-1">
                            <span className="text-decoration-underline text-warning fw-semibold">
                              {tabs.find(t => t.key === tabKey)?.label}
                            </span>
                            : {errorMessage}
                          </li>
                        ))}
                      </ul>
                    </Alert>
                  )}
                </div>
              </Col>
            </Row>
          </Tab.Container>
        </CardBody>
      </Card>
    </form>
  );
};

export default AddEmployee;