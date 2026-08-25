'use client';

import { useForm, Controller } from 'react-hook-form';
import { useCallback, useEffect, useState, useRef } from 'react'; // Add useRef here
import TextAreaFormInput from '@/components/form/TextAreaFormInput';
import TextFormInput from '@/components/form/TextFormInput';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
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
import { employeeApi } from '../../employee-list/utils/employeeApi';
import { showToast } from '@/utils/toast';

const AddEmployee = ({
  setFormData,
  setPhotoPreview,
  setCompletedTabs,
  companies = [],
  company = '', // Accept active company filter value
  uiPermissions = { canView: false, canCreate: false, isReadOnly: true }
}) => {
  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(false);

  // Employee ID generation states
  const [isGeneratingId, setIsGeneratingId] = useState(false);
  const [generatedId, setGeneratedId] = useState('');
  const [idGenerationError, setIdGenerationError] = useState('');
  const [isIdManuallyChanged, setIsIdManuallyChanged] = useState(false);

  const [workShifts, setWorkShifts] = useState([]);
  const [filteredWorkShifts, setFilteredWorkShifts] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);

  // Fetch work shifts on mount
  useEffect(() => {
    const fetchWorkShifts = async () => {
      try {
        const token = secureTokenManager.getToken('access_token');
        if (!token) return;
        const headers = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        };
        const res = await fetch(`${BaseURL}/api/service_attendance/workshifts/get-workshifts/`, { headers });
        if (res.ok) {
          const data = await res.json();
          setWorkShifts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('[AddEmployee] Failed to fetch work shifts:', err);
      }
    };
    fetchWorkShifts();
  }, []);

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

  // Phone number validation helper: digits, spaces, hyphens, parentheses, optional leading +, 7-15 digits
  const isValidPhoneNumber = (value) => {
    if (!value || typeof value !== 'string' || value.trim() === '') return true;
    const digitsOnly = value.replace(/\D/g, '');
    const phoneRegex = /^(\+?[0-9\s\-()]{7,20})$/;
    return phoneRegex.test(value.trim()) && digitsOnly.length >= 7 && digitsOnly.length <= 15;
  };

  // Comprehensive validation schema
  const employeeSchema = yup.object({
    // Basic Information - ALL fields from EmployeeBasicInformation model
    employee_id: yup.string().required('Employee ID is required'),
    employee_first_name: yup.string().required('First name is required'),
    employee_middle_name: yup.string(),
    employee_last_name: yup.string().required('Last name is required'),
    employee_company: yup.mixed().required('Company is required').test('is-not-empty', 'Company is required', val => val !== '' && val !== null && val !== undefined),
    employee_department: yup.mixed().required('Department is required').test('is-not-empty', 'Department is required', val => val !== '' && val !== null && val !== undefined),
    employee_designation: yup.mixed().required('Designation is required').test('is-not-empty', 'Designation is required', val => val !== '' && val !== null && val !== undefined),
    employee_appointment_location: yup.mixed().required('Appointment Location is required').test('is-not-empty', 'Appointment Location is required', val => val !== '' && val !== null && val !== undefined),
    employee_working_location: yup.mixed().required('Working Location is required').test('is-not-empty', 'Working Location is required', val => val !== '' && val !== null && val !== undefined),
    employee_salary_location: yup.mixed().nullable().transform((value) => {
      return value === '' || value === null || value === undefined ? '' : value;
    }),
    employee_status: yup.string().required('Employee status is required'),
    employee_hiring_date: yup.date().typeError('Hiring date is required').required('Hiring date is required'),
    employee_joining_date: yup.date().typeError('Joining date is required').required('Joining date is required')
      .test('joining-date-check', 'Joining date must be after or equal to hiring date', function(value) {
        const { employee_hiring_date } = this.parent;
        if (!employee_hiring_date || !value) return true;
        return new Date(value) >= new Date(employee_hiring_date);
      }),
    employee_termination_date: yup.date().nullable()
      .transform((value, originalValue) => (originalValue === '' || originalValue === null ? null : value))
      .when('employee_status', {
        is: 'Terminated',
        then: (schema) => schema.typeError('Termination date is required when status is Terminated').required('Termination date is required when status is Terminated')
          .test('term-after-join', 'Termination date cannot be before joining date', function(value) {
            const { employee_joining_date } = this.parent;
            if (!employee_joining_date || !value) return true;
            return new Date(value) >= new Date(employee_joining_date);
          }),
        otherwise: (schema) => schema.nullable(),
      }),
    employee_resigned_date: yup.date().nullable()
      .transform((value, originalValue) => (originalValue === '' || originalValue === null ? null : value))
      .when('employee_status', {
        is: 'Resigned',
        then: (schema) => schema.typeError('Resignation date is required when status is Resigned').required('Resignation date is required when status is Resigned')
          .test('res-after-join', 'Resignation date cannot be before joining date', function(value) {
            const { employee_joining_date } = this.parent;
            if (!employee_joining_date || !value) return true;
            return new Date(value) >= new Date(employee_joining_date);
          }),
        otherwise: (schema) => schema.nullable(),
      }),
    employee_retired_date: yup.date().nullable()
      .transform((value, originalValue) => (originalValue === '' || originalValue === null ? null : value))
      .when('employee_status', {
        is: 'Retired',
        then: (schema) => schema.typeError('Retirement date is required when status is Retired').required('Retirement date is required when status is Retired')
          .test('ret-after-join', 'Retirement date cannot be before joining date', function(value) {
            const { employee_joining_date } = this.parent;
            if (!employee_joining_date || !value) return true;
            return new Date(value) >= new Date(employee_joining_date);
          }),
        otherwise: (schema) => schema.nullable(),
      }),
    employee_inactive_date: yup.date().nullable()
      .transform((value, originalValue) => (originalValue === '' || originalValue === null ? null : value))
      .when('employee_status', {
        is: 'Inactive',
        then: (schema) => schema.typeError('Inactive date is required when status is Inactive').required('Inactive date is required when status is Inactive')
          .test('inact-after-join', 'Inactive date cannot be before joining date', function(value) {
            const { employee_joining_date } = this.parent;
            if (!employee_joining_date || !value) return true;
            return new Date(value) >= new Date(employee_joining_date);
          }),
        otherwise: (schema) => schema.nullable(),
      }),

    // Personal Information
    employee_gender: yup.string().required('Gender is required'),
    employee_fathers_name: yup.string().required('Father\'s name is required'),
    employee_mothers_name: yup.string().required('Mother\'s name is required'),
    employee_marital_status: yup.string().required('Marital status is required'),
    employee_spouse_name: yup.string().when('employee_marital_status', {
      is: (val) => val && typeof val === 'string' && val.toLowerCase() === 'married',
      then: (schema) => schema.required('Spouse name is required when married').trim(),
      otherwise: (schema) => schema.nullable().transform(v => v || ''),
    }),
    employee_blood_group: yup.string().required('Blood group is required'),
    employee_date_of_birth: yup.date().typeError('Date of birth is required').required('Date of birth is required'),
    employee_religion: yup.string().required('Religion is required'),

    // Contact Information
    employee_personal_contact_no: yup.string()
      .required('Personal contact is required')
      .test('is-valid-phone', 'Please enter a valid phone number (7-15 digits)', isValidPhoneNumber),
    employee_alternative_contact_no: yup.string()
      .nullable()
      .transform(v => (v === '' ? null : v))
      .test('is-valid-alt-phone', 'Please enter a valid phone number (7-15 digits)', isValidPhoneNumber),
    employee_office_contact_no: yup.string()
      .nullable()
      .transform(v => (v === '' ? null : v))
      .test('is-valid-office-phone', 'Please enter a valid phone number (7-15 digits)', isValidPhoneNumber),
    employee_personal_email: yup.string().email('Please enter a valid email address').required('Personal email is required'),
    employee_office_email: yup.string().email('Please enter a valid email address').nullable().transform(v => (v === '' ? null : v)),
    employee_present_address: yup.string().required('Present address is required'),
    employee_permanent_address: yup.string().required('Permanent address is required'),

    // Educational Information
    employee_highest_achieved_degree: yup.string().required('Highest degree is required'),
    employee_highest_achieving_institution_name: yup.string().required('Institution name is required'),

    // Work Experience (conditional validation)
    employee_previous_organization_name: yup.string().nullable().transform(v => (v === '' ? null : v))
      .test('req-if-exp-entered', 'Previous organization name is required if any previous employment detail is provided', function(value) {
        const { employee_previous_organization_designation, employee_previous_organization_joining_date, employee_previous_organization_leaving_date } = this.parent;
        const hasAnyExp = !!(employee_previous_organization_designation || employee_previous_organization_joining_date || employee_previous_organization_leaving_date);
        if (hasAnyExp && !value) return false;
        return true;
      }),
    employee_previous_organization_designation: yup.string().nullable().transform(v => (v === '' ? null : v)),
    employee_previous_organization_joining_date: yup.date().nullable()
      .transform((value, originalValue) => (originalValue === '' || originalValue === null ? null : value))
      .test('req-if-leaving-date', 'Previous job joining date is required if leaving date is provided', function(value) {
        const { employee_previous_organization_leaving_date } = this.parent;
        if (employee_previous_organization_leaving_date && !value) return false;
        return true;
      }),
    employee_previous_organization_leaving_date: yup.date().nullable()
      .transform((value, originalValue) => (originalValue === '' || originalValue === null ? null : value))
      .test('exp-leave-after-join', 'Previous job leaving date cannot be before joining date', function(value) {
        const { employee_previous_organization_joining_date } = this.parent;
        if (employee_previous_organization_joining_date && value) {
          return new Date(value) >= new Date(employee_previous_organization_joining_date);
        }
        return true;
      }),

    // Nationality Information
    employee_nationality: yup.string().required('Nationality is required'),
    employee_national_id: yup.string().nullable().transform(v => (v === '' ? null : v)),
    employee_passport_number: yup.string().nullable().transform(v => (v === '' ? null : v)),
    employe_ssn: yup.string().nullable().transform(v => (v === '' ? null : v)),

    // Bank Information (Conditional: required if any bank detail is entered)
    bank_name: yup.string().nullable().transform(v => (v === '' ? null : v))
      .test('req-bank-name', 'Bank name is required if bank details are entered', function(value) {
        const { branch_name, account_number, account_holder_name, bank_address } = this.parent;
        const hasAny = !!(branch_name || account_number || account_holder_name || bank_address);
        if (hasAny && !value) return false;
        return true;
      }),
    branch_name: yup.string().nullable().transform(v => (v === '' ? null : v))
      .test('req-branch-name', 'Branch name is required if bank details are entered', function(value) {
        const { bank_name, account_number, account_holder_name, bank_address } = this.parent;
        const hasAny = !!(bank_name || account_number || account_holder_name || bank_address);
        if (hasAny && !value) return false;
        return true;
      }),
    account_number: yup.string().nullable().transform(v => (v === '' ? null : v))
      .test('req-account-number', 'Account number is required if bank details are entered', function(value) {
        const { bank_name, branch_name, account_holder_name, bank_address } = this.parent;
        const hasAny = !!(bank_name || branch_name || account_holder_name || bank_address);
        if (hasAny && !value) return false;
        return true;
      }),
    account_type: yup.string().nullable().transform(v => (v === '' ? null : v)),
    account_holder_name: yup.string().nullable().transform(v => (v === '' ? null : v))
      .test('req-account-holder', 'Account holder name is required if bank details are entered', function(value) {
        const { bank_name, branch_name, account_number, bank_address } = this.parent;
        const hasAny = !!(bank_name || branch_name || account_number || bank_address);
        if (hasAny && !value) return false;
        return true;
      }),
    bank_address: yup.string().nullable().transform(v => (v === '' ? null : v)),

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
    salary_structure: yup.mixed().required('Salary structure is required').test('is-not-empty', 'Salary structure is required', val => val !== '' && val !== null && val !== undefined),
    salary_effective_from: yup.date().typeError('Effective from date is required').required('Effective from date is required'),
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
    employee_workshift: yup.mixed().required('Work shift is required').test('is-not-empty', 'Work shift is required', val => val !== '' && val !== null && val !== undefined),
    schedule_effective_from: yup.date().typeError('Schedule effective from date is required').required('Schedule effective from date is required'),
    schedule_effective_to: yup.date().nullable().transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
    schedule_is_current: yup.boolean(),
  }).test('identity-doc-check', 'At least one identity document (National ID, Passport, or SSN) is required', function(values) {
    const { employee_national_id, employee_passport_number, employe_ssn } = values;
    const hasDoc = !!(
      (employee_national_id && String(employee_national_id).trim() !== '') ||
      (employee_passport_number && String(employee_passport_number).trim() !== '') ||
      (employe_ssn && String(employe_ssn).trim() !== '')
    );
    if (!hasDoc) {
      return this.createError({
        path: 'employee_national_id',
        message: 'At least one identity document (National ID, Passport Number, or SSN) is required'
      });
    }
    return true;
  }).test('salary-override-check', 'Cannot provide both custom base salary and hourly rate', function(values) {
    const { custom_base_salary, custom_hourly_rate } = values;
    if (custom_base_salary && custom_hourly_rate) {
      return this.createError({
        path: 'custom_base_salary',
        message: 'Cannot provide both custom base salary and hourly rate'
      });
    }
    return true;
  });

  const {
    handleSubmit,
    control,
    formState: { errors },
    watch,
    setValue,
    trigger
  } = useForm({
    mode: 'onChange',
    reValidateMode: 'onChange',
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
    showToast(`You do not have permission to ${action} employees`, 'danger');
  };

  // Employee ID generation function
  const generateEmployeeID = useCallback(async (companyId, locationId, departmentId = '') => {
    try {
      const queryParams = new URLSearchParams({
        company_id: companyId,
        location_id: locationId,
      });
      if (departmentId) {
        queryParams.append('department_id', departmentId);
      }

      const response = await fetch(`${API_BASE_URL}/api/employee/employee/auto-generate-id/?${queryParams.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_TOKEN}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.detail || 'Failed to generate employee ID');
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

      const employeeId = await generateEmployeeID(companyId, locationId, departmentId);
      setGeneratedId(employeeId);
      setValue('employee_id', employeeId, { shouldValidate: true, shouldDirty: true });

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

      const employeeId = await generateEmployeeID(selectedCompany, selectedLocation, selectedDepartment);
      setGeneratedId(employeeId);
      setValue('employee_id', employeeId, { shouldValidate: true, shouldDirty: true });
      setIsIdManuallyChanged(false); // Reset manual change flag
    } catch (error) {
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

  // Human-readable field names for user-facing validation toasts
  const fieldLabels = {
    // Basic Info
    employee_id: 'Employee ID',
    employee_first_name: 'First Name',
    employee_middle_name: 'Middle Name',
    employee_last_name: 'Last Name',
    employee_company: 'Company',
    employee_appointment_location: 'Appointment Location',
    employee_working_location: 'Working Location',
    employee_salary_location: 'Salary Location',
    employee_department: 'Department',
    employee_designation: 'Designation',
    employee_status: 'Employment Status',
    employee_hiring_date: 'Hiring Date',
    employee_joining_date: 'Joining Date',
    employee_resigned_date: 'Resignation Date',
    employee_termination_date: 'Termination Date',
    employee_retired_date: 'Retired Date',
    employee_inactive_date: 'Inactive Date',

    // Personal Info
    employee_gender: 'Gender',
    employee_fathers_name: "Father's Name",
    employee_mothers_name: "Mother's Name",
    employee_marital_status: 'Marital Status',
    employee_spouse_name: 'Spouse Name',
    employee_blood_group: 'Blood Group',
    employee_date_of_birth: 'Date of Birth',
    employee_religion: 'Religion',

    // Contact Info
    employee_personal_contact_no: 'Personal Contact Number',
    employee_alternative_contact_no: 'Alternative Contact Number',
    employee_office_contact_no: 'Office Contact Number',
    employee_personal_email: 'Personal Email',
    employee_office_email: 'Office Email',
    employee_present_address: 'Present Address',
    employee_permanent_address: 'Permanent Address',

    // Education Info
    employee_highest_achieved_degree: 'Highest Achieved Degree',
    employee_highest_achieving_institution_name: 'Institution Name',

    // Work Experience
    employee_previous_organization_name: 'Previous Organization Name',
    employee_previous_organization_designation: 'Previous Designation',
    employee_previous_organization_joining_date: 'Previous Joining Date',
    employee_previous_organization_leaving_date: 'Previous Leaving Date',

    // Nationality Info
    employee_nationality: 'Nationality',
    employee_national_id: 'National ID',
    employee_passport_number: 'Passport Number',
    employe_ssn: 'SSN',

    // Bank Info
    bank_name: 'Bank Name',
    branch_name: 'Branch Name',
    account_number: 'Account Number',
    account_type: 'Account Type',
    account_holder_name: 'Account Holder Name',
    bank_address: 'Bank Address',

    // Salary Structure
    salary_structure: 'Salary Structure',
    salary_effective_from: 'Salary Effective Date',
    salary_effective_to: 'Salary Effective To Date',
    custom_base_salary: 'Custom Base Salary',
    custom_hourly_rate: 'Custom Hourly Rate',
    salary_remarks: 'Salary Remarks',

    // Work Schedule
    employee_workshift: 'Work Shift',
    schedule_effective_from: 'Schedule Effective Date',
    schedule_effective_to: 'Schedule Effective To Date',
    schedule_is_current: 'Current Schedule Flag',
  };

  const getMissingFieldsMessage = (fields) => {
    const readableNames = fields.map(f => fieldLabels[f] || f.replace(/_/g, ' '));
    return `Please fill in required fields: ${readableNames.join(', ')}`;
  };

  // Form validation and completion tracking
  const validateTabCompletion = (formData) => {
    const errors = {};
    const completed = {};

    const basicRequired = ['employee_id', 'employee_first_name', 'employee_last_name', 'employee_status', 'employee_company', 'employee_appointment_location', 'employee_working_location', 'employee_department', 'employee_designation', 'employee_hiring_date', 'employee_joining_date'];
    
    if (formData.employee_status === 'Resigned') {
      basicRequired.push('employee_resigned_date');
    } else if (formData.employee_status === 'Terminated') {
      basicRequired.push('employee_termination_date');
    } else if (formData.employee_status === 'Retired') {
      basicRequired.push('employee_retired_date');
    } else if (formData.employee_status === 'Inactive') {
      basicRequired.push('employee_inactive_date');
    }

    const basicErrors = basicRequired.filter(field => !formData[field] || formData[field] === '');
    if (basicErrors.length > 0) {
      errors.basic = getMissingFieldsMessage(basicErrors);
      completed.basic = false;
    } else {
      completed.basic = true;
    }

    // Personal Info validation
    const personalRequired = ['employee_gender', 'employee_fathers_name', 'employee_mothers_name', 'employee_marital_status', 'employee_blood_group', 'employee_religion', 'employee_date_of_birth'];
    if (formData.employee_marital_status && typeof formData.employee_marital_status === 'string' && formData.employee_marital_status.toLowerCase() === 'married') {
      personalRequired.push('employee_spouse_name');
    }
    const personalErrors = personalRequired.filter(field => !formData[field] || formData[field] === '');
    if (personalErrors.length > 0) {
      errors.personal = getMissingFieldsMessage(personalErrors);
      completed.personal = false;
    } else {
      completed.personal = true;
    }

    // Contact Info validation
    const contactRequired = ['employee_personal_contact_no', 'employee_personal_email', 'employee_present_address', 'employee_permanent_address'];
    const contactErrors = contactRequired.filter(field => !formData[field] || formData[field] === '');
    if (contactErrors.length > 0) {
      errors.contact = getMissingFieldsMessage(contactErrors);
      completed.contact = false;
    } else if (!isValidPhoneNumber(formData.employee_personal_contact_no)) {
      errors.contact = 'Personal contact must be a valid phone number (7-15 digits)';
      completed.contact = false;
    } else if (formData.employee_alternative_contact_no && !isValidPhoneNumber(formData.employee_alternative_contact_no)) {
      errors.contact = 'Alternative contact must be a valid phone number (7-15 digits)';
      completed.contact = false;
    } else if (formData.employee_office_contact_no && !isValidPhoneNumber(formData.employee_office_contact_no)) {
      errors.contact = 'Office contact must be a valid phone number (7-15 digits)';
      completed.contact = false;
    } else {
      completed.contact = true;
    }

    // Education Info validation
    const educationRequired = ['employee_highest_achieved_degree', 'employee_highest_achieving_institution_name'];
    const educationErrors = educationRequired.filter(field => !formData[field] || formData[field] === '');
    if (educationErrors.length > 0) {
      errors.education = getMissingFieldsMessage(educationErrors);
      completed.education = false;
    } else {
      completed.education = true;
    }

    // Work experience validation
    const hasWorkExp = !!(
      formData.employee_previous_organization_name ||
      formData.employee_previous_organization_designation ||
      formData.employee_previous_organization_joining_date ||
      formData.employee_previous_organization_leaving_date ||
      selectedFiles?.employee_previous_organization_experience_certificate
    );

    if (hasWorkExp) {
      if (!formData.employee_previous_organization_name || String(formData.employee_previous_organization_name).trim() === '') {
        errors.work_experience = 'Previous organization name is required if any previous employment detail is provided';
        completed.work_experience = false;
      } else if (formData.employee_previous_organization_leaving_date && !formData.employee_previous_organization_joining_date) {
        errors.work_experience = 'Previous job joining date is required if leaving date is provided';
        completed.work_experience = false;
      } else if (
        formData.employee_previous_organization_joining_date &&
        formData.employee_previous_organization_leaving_date &&
        new Date(formData.employee_previous_organization_leaving_date) < new Date(formData.employee_previous_organization_joining_date)
      ) {
        errors.work_experience = 'Previous job leaving date cannot be before joining date';
        completed.work_experience = false;
      } else {
        completed.work_experience = true;
      }
    } else {
      completed.work_experience = true;
    }

    // Nationality Info validation
    const nationalityRequired = ['employee_nationality'];
    const nationalityErrors = nationalityRequired.filter(field => !formData[field] || formData[field] === '');

    const hasIdentityDoc = !!(
      (formData.employee_national_id && String(formData.employee_national_id).trim() !== '') ||
      (formData.employee_passport_number && String(formData.employee_passport_number).trim() !== '') ||
      (formData.employe_ssn && String(formData.employe_ssn).trim() !== '')
    );

    if (nationalityErrors.length > 0) {
      errors.nationality = getMissingFieldsMessage(nationalityErrors);
      completed.nationality = false;
    } else if (!hasIdentityDoc) {
      errors.nationality = 'At least one identity document (National ID, Passport Number, or SSN) is required';
      completed.nationality = false;
    } else if (selectedFiles?.employee_national_id_scanned_copy && (!formData.employee_national_id || String(formData.employee_national_id).trim() === '')) {
      errors.nationality = 'National ID Number is required when National ID scanned copy is uploaded';
      completed.nationality = false;
    } else if (selectedFiles?.employee_passport_scanned_copy && (!formData.employee_passport_number || String(formData.employee_passport_number).trim() === '')) {
      errors.nationality = 'Passport Number is required when Passport scanned copy is uploaded';
      completed.nationality = false;
    } else {
      completed.nationality = true;
    }

    completed.medical = true;
    completed.police_case = true;

    // Bank Info validation
    const hasBankDetails = !!(
      (formData.bank_name && String(formData.bank_name).trim() !== '') ||
      (formData.branch_name && String(formData.branch_name).trim() !== '') ||
      (formData.account_number && String(formData.account_number).trim() !== '') ||
      (formData.account_holder_name && String(formData.account_holder_name).trim() !== '') ||
      (formData.bank_address && String(formData.bank_address).trim() !== '')
    );

    if (hasBankDetails) {
      const bankRequired = ['bank_name', 'branch_name', 'account_number', 'account_holder_name'];
      const bankErrors = bankRequired.filter(field => !formData[field] || String(formData[field]).trim() === '');
      if (bankErrors.length > 0) {
        errors.bank = getMissingFieldsMessage(bankErrors);
        completed.bank = false;
      } else {
        completed.bank = true;
      }
    } else {
      completed.bank = true;
    }

    // Salary Structure validation
    const salaryStructureRequired = ['salary_structure', 'salary_effective_from'];
    const salaryStructureErrors = salaryStructureRequired.filter(field => !formData[field] || formData[field] === '');
    if (salaryStructureErrors.length > 0) {
      errors.salary_structure = getMissingFieldsMessage(salaryStructureErrors);
      completed.salary_structure = false;
    } else {
      if (formData.custom_base_salary && formData.custom_hourly_rate) {
        errors.salary_structure = 'Cannot provide both custom base salary and hourly rate';
        completed.salary_structure = false;
      } else if (formData.custom_base_salary && parseFloat(formData.custom_base_salary) <= 0) {
        errors.salary_structure = 'Custom base salary must be a positive number';
        completed.salary_structure = false;
      } else if (formData.custom_hourly_rate && parseFloat(formData.custom_hourly_rate) <= 0) {
        errors.salary_structure = 'Custom hourly rate must be a positive number';
        completed.salary_structure = false;
      } else {
        completed.salary_structure = true;
      }
    }

    const workScheduleRequired = ['employee_workshift', 'schedule_effective_from'];
    const workScheduleErrors = workScheduleRequired.filter(field => !formData[field] || formData[field] === '');
    if (workScheduleErrors.length > 0) {
      errors.work_schedule = getMissingFieldsMessage(workScheduleErrors);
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

  // Set initial company from company filter prop if present
  useEffect(() => {
    const currentCompany = watch('employee_company');
    if (company && !currentCompany) {
      setValue('employee_company', String(company));
    }
  }, [company, setValue, watch]);

  // Fetch locations from basic-utils API
  useEffect(() => {
    if (!selectedCompany) {
      setFilteredLocations([]);
      return;
    }
    employeeApi.getUtils({ location: 'true', company_id: selectedCompany })
      .then(res => {
        const list = res?.locations?.results || res?.locations || [];
        setFilteredLocations(list);
      })
      .catch(err => console.error('Failed to fetch locations:', err));
  }, [selectedCompany]);

  // Fetch designations from basic-utils API
  useEffect(() => {
    if (!selectedCompany) {
      setFilteredDesignations([]);
      return;
    }
    employeeApi.getUtils({ designation: 'true', company_id: selectedCompany })
      .then(res => {
        const list = res?.designations?.results || res?.designations || [];
        setFilteredDesignations(list);
      })
      .catch(err => console.error('Failed to fetch designations:', err));
  }, [selectedCompany]);

  // Fetch departments from basic-utils API (depends on working location)
  useEffect(() => {
    if (!selectedCompany) {
      setFilteredDepartments([]);
      return;
    }
    const params = { department: 'true', company_id: selectedCompany };
    if (selectedWorkingLocation) {
      params.location_id = selectedWorkingLocation;
    }
    employeeApi.getUtils(params)
      .then(res => {
        const list = res?.departments?.results || res?.departments || [];
        setFilteredDepartments(list);
      })
      .catch(err => console.error('Failed to fetch departments:', err));
  }, [selectedCompany, selectedWorkingLocation]);

  // Track previous company to detect actual changes
  const prevCompanyRef = useRef(null);

  // Company selection handler - resets fields and filters work shifts
  useEffect(() => {
    // Filter work shifts based on selected company
    let newShifts = workShifts;
    if (selectedCompany && workShifts.length > 0) {
      newShifts = filterWorkShiftsByContext(workShifts, {
        companyId: selectedCompany,
        locationId: selectedWorkingLocation,
        departmentId: selectedDepartment
      });
    }
    setFilteredWorkShifts(prev => {
      if (JSON.stringify(prev) === JSON.stringify(newShifts)) return prev;
      return newShifts;
    });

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
  }, [selectedCompany, workShifts, setValue, uiPermissions.isReadOnly, filterWorkShiftsByContext, selectedDepartment, selectedWorkingLocation]);

  useEffect(() => {
    setFilteredWorkShifts(prev => {
      if (JSON.stringify(prev) === JSON.stringify(workShifts)) return prev;
      return workShifts;
    });
  }, [workShifts]);

  // Handle department-dependent compatibility checks
  useEffect(() => {
    if (selectedWorkingLocation && !uiPermissions.isReadOnly) {
      const currentDept = watch('employee_department');
      if (currentDept && filteredDepartments.length > 0) {
        const isDeptCompatible = filteredDepartments.some(d => d.id.toString() === currentDept.toString());
        if (!isDeptCompatible) {
          setValue('employee_department', '');
          setValue('employee_designation', '');
        }
      }
    }
  }, [selectedWorkingLocation, filteredDepartments, setValue, uiPermissions.isReadOnly, watch]);

  useEffect(() => {
    const validation = validateTabCompletion(watchedFields);

    setTabErrors(prev => {
      if (JSON.stringify(prev) === JSON.stringify(validation.errors)) return prev;
      return validation.errors;
    });

    setLocalCompletedTabs(prev => {
      if (JSON.stringify(prev) === JSON.stringify(validation.completed)) return prev;
      return validation.completed;
    });


    if (setFormData) {
      setFormData(prev => {
        if (JSON.stringify(prev) === JSON.stringify(watchedFields)) return prev;
        return watchedFields;
      });
    }

    if (setCompletedTabs) {
      setCompletedTabs(prev => {
        if (JSON.stringify(prev) === JSON.stringify(validation.completed)) return prev;
        return validation.completed;
      });
    }
  }, [watchedFields, selectedFiles, setFormData, setCompletedTabs]);



  const handlePhotoChange = (e) => {
    if (uiPermissions.isReadOnly) {
      showPermissionAlert('upload photos for');
      return;
    }

    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showToast('Photo file size must be less than 5MB', 'danger');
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
      showToast(`${fieldName} file size must be less than 10MB`, 'danger');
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
      if (typeof window !== 'undefined') {
        window.__suppressInterceptorToast = true;
        if (window.__pendingInterceptorToasts) {
          window.__pendingInterceptorToasts.forEach((t) => t.cancel && t.cancel());
          window.__pendingInterceptorToasts = [];
        }
      }

      setLoading(true);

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
        employee_inactive_date: formatDate(data.employee_inactive_date),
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

      // Step 7: Create bank information (only if any bank data is provided)
      const hasBankData = data.bank_name || data.branch_name || data.account_number || data.account_type || data.account_holder_name || data.bank_address;

      if (hasBankData) {
        const bankData = {
          employee_id: employeeId,
          bank_name: data.bank_name || '',
          branch_name: data.branch_name || '',
          account_number: data.account_number || '',
          account_type: data.account_type || 'Salary',
          account_holder_name: data.account_holder_name || `${data.employee_first_name} ${data.employee_last_name}`.trim(),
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
            }
          }
        }
      }

      // Step 10: Create salary structure assignment
      if (data.salary_structure && data.salary_effective_from) {
        const salaryStructureData = {
          employee: employeeId,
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
          console.warn('Salary structure assignment failed:', errorData);
        }
      }

      // Step 11: Create work schedule assignment
      if (data.employee_workshift && data.schedule_effective_from) {
        const isCurrentValue = data.schedule_is_current === true ? true : false;

        const workScheduleData = {
          employee: employeeId,
          workshift: parseInt(data.employee_workshift),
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
        }
      }

      // Clear any pending toasts from background interceptor
      if (typeof window !== 'undefined') {
        if (window.__pendingInterceptorToasts) {
          window.__pendingInterceptorToasts.forEach((t) => t.cancel && t.cancel());
          window.__pendingInterceptorToasts = [];
        }
        window.__suppressInterceptorToast = false;
      }

      // Show exactly ONE clean success toast message
      showToast('Employee created successfully! Redirecting...', 'success');

      // Clean navigation to newly created employee page
      setTimeout(() => {
        window.location.href = `/employees/${employeeId}`;
      }, 1500);

    } catch (error) {
      if (typeof window !== 'undefined') {
        window.__suppressInterceptorToast = false;
      }
      showToast(error.message || 'Failed to create employee. Please try again.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Render functions for each tab
  // Render functions for each tab
  const renderBasicInformation = () => (
    <BasicInfoStep
      control={control}
      errors={errors}
      companies={companies}
      selectedCompany={selectedCompany}
      filteredLocations={filteredLocations}
      filteredDepartments={filteredDepartments}
      filteredDesignations={filteredDesignations}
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
  );

  const renderPersonalInformation = () => (
    <PersonalInfoStep
      control={control}
      errors={errors}
      isActive={activeTab === 'personal'}
      uiPermissions={uiPermissions}
    />
  );

  const renderContactInformation = () => (
    <ContactInfoStep
      control={control}
      errors={errors}
      uiPermissions={uiPermissions}
      emergencyContacts={emergencyContacts}
      addEmergencyContact={addEmergencyContact}
      removeEmergencyContact={removeEmergencyContact}
      updateEmergencyContact={updateEmergencyContact}
    />
  );

  const renderEducationalInformation = () => (
    <EducationInfoStep
      control={control}
      errors={errors}
      isActive={activeTab === 'education'}
      uiPermissions={uiPermissions}
      handleFileChange={handleFileChange}
    />
  );

  const renderWorkExperience = () => (
    <ExperienceStep
      control={control}
      errors={errors}
      uiPermissions={uiPermissions}
      handleFileChange={handleFileChange}
    />
  );

  const renderNationalityInformation = () => (
    <NationalityStep
      control={control}
      errors={errors}
      isActive={activeTab === 'nationality'}
      uiPermissions={uiPermissions}
      handleFileChange={handleFileChange}
    />
  );

  const renderMedicalHistory = () => (
    <MedicalHistoryStep
      control={control}
      uiPermissions={uiPermissions}
    />
  );

  const renderPoliceCaseInformation = () => (
    <PoliceCaseStep
      control={control}
      setValue={setValue}
      uiPermissions={uiPermissions}
    />
  );

  const renderBankInformation = () => (
    <BankInfoStep
      control={control}
      errors={errors}
      isActive={activeTab === 'bank'}
      uiPermissions={uiPermissions}
    />
  );

  const renderSalaryStructure = () => (
    <SalaryStructureStep
      control={control}
      errors={errors}
      isActive={activeTab === 'salary_structure'}
      selectedCompany={selectedCompany}
      uiPermissions={uiPermissions}
    />
  );

  const renderWorkSchedule = () => (
    <WorkScheduleStep
      control={control}
      errors={errors}
      filteredWorkShifts={filteredWorkShifts}
      selectedCompany={selectedCompany}
      uiPermissions={uiPermissions}
    />
  );

  const mandatorySteps = ['basic', 'personal', 'contact', 'education', 'nationality', 'salary_structure', 'work_schedule'];

  const isOptionalTabFilled = (key, data) => {
    if (!data) return false;
    if (key === 'work_experience') {
      return !!(
        data.employee_previous_organization_name ||
        data.employee_previous_organization_designation ||
        data.employee_previous_organization_joining_date ||
        data.employee_previous_organization_leaving_date
      );
    }
    if (key === 'medical') {
      return !!(
        data.asthma_history ||
        data.diabetes_history ||
        data.heart_disease_history ||
        data.epilepsy_history ||
        data.kidney_disease_history ||
        data.blood_pressure_history ||
        (typeof data.allergy_history === 'string' && data.allergy_history.trim() !== '')
      );
    }
    if (key === 'police_case') {
      return !!(
        data.police_case_history ||
        (typeof data.police_case_description === 'string' && data.police_case_description.trim() !== '')
      );
    }
    if (key === 'bank') {
      return !!(
        (data.account_number && String(data.account_number).trim() !== '') ||
        (data.bank_name && String(data.bank_name).trim() !== '') ||
        (data.branch_name && String(data.branch_name).trim() !== '') ||
        (data.account_holder_name && String(data.account_holder_name).trim() !== '') ||
        (data.bank_address && String(data.bank_address).trim() !== '')
      );
    }
    return false;
  };

  const tabs = [
    // Required Steps (Top)
    { key: 'basic', label: 'Basic Info', icon: 'solar:user-broken', content: renderBasicInformation, description: 'Company & branch selections' },
    { key: 'personal', label: 'Personal', icon: 'solar:heart-broken', content: renderPersonalInformation, description: 'DOB, gender & marital status' },
    { key: 'contact', label: 'Contact', icon: 'solar:phone-broken', content: renderContactInformation, description: 'Address & emergency info' },
    { key: 'education', label: 'Education', icon: 'solar:book-broken', content: renderEducationalInformation, description: 'Degrees & academic level' },
    { key: 'nationality', label: 'Nationality', icon: 'solar:flag-broken', content: renderNationalityInformation, description: 'Passport & citizen details' },
    { key: 'salary_structure', label: 'Salary Structure', icon: 'solar:dollar-broken', content: renderSalaryStructure, description: 'Base salary & allowances' },
    { key: 'work_schedule', label: 'Work Schedule', icon: 'solar:clock-circle-broken', content: renderWorkSchedule, description: 'Active shifts & schedules' },
    // Optional Steps
    { key: 'work_experience', label: 'Experience', icon: 'solar:case-broken', content: renderWorkExperience, description: 'Previous job histories' },
    { key: 'bank', label: 'Bank Info', icon: 'solar:card-broken', content: renderBankInformation, description: 'Accounts details for payroll' },
    { key: 'medical', label: 'Medical History', icon: 'solar:medical-kit-broken', content: renderMedicalHistory, description: 'BP, allergies & illnesses' },
    { key: 'police_case', label: 'Police Case', icon: 'solar:shield-broken', content: renderPoliceCaseInformation, description: 'Background legal records' }
  ];

  const allRequiredFilled = mandatorySteps.every(step => localCompletedTabs[step] === true);

  const currentStepIndex = tabs.findIndex(t => t.key === activeTab) !== -1
    ? tabs.findIndex(t => t.key === activeTab)
    : 0;

  const tabFields = {
    basic: [
      'employee_id',
      'employee_first_name',
      'employee_middle_name',
      'employee_last_name',
      'employee_company',
      'employee_appointment_location',
      'employee_working_location',
      'employee_salary_location',
      'employee_department',
      'employee_designation',
      'employee_status',
      'employee_hiring_date',
      'employee_joining_date',
      'employee_resigned_date',
      'employee_termination_date',
      'employee_retired_date',
      'employee_inactive_date',
    ],
    personal: [
      'employee_gender',
      'employee_fathers_name',
      'employee_mothers_name',
      'employee_marital_status',
      'employee_spouse_name',
      'employee_blood_group',
      'employee_date_of_birth',
      'employee_religion',
    ],
    contact: [
      'employee_personal_contact_no',
      'employee_alternative_contact_no',
      'employee_office_contact_no',
      'employee_personal_email',
      'employee_office_email',
      'employee_present_address',
      'employee_permanent_address',
    ],
    education: [
      'employee_highest_achieved_degree',
      'employee_highest_achieving_institution_name',
    ],
    nationality: [
      'employee_nationality',
      'employee_national_id',
      'employee_passport_number',
      'employe_ssn',
    ],
    salary_structure: [
      'salary_structure',
      'salary_effective_from',
      'salary_effective_to',
      'custom_base_salary',
      'custom_hourly_rate',
      'salary_remarks',
    ],
    work_schedule: [
      'employee_workshift',
      'schedule_effective_from',
      'schedule_effective_to',
      'schedule_is_current',
    ],
    work_experience: [
      'employee_previous_organization_name',
      'employee_previous_organization_designation',
      'employee_previous_organization_joining_date',
      'employee_previous_organization_leaving_date',
    ],
    bank: [
      'bank_name',
      'branch_name',
      'account_number',
      'account_type',
      'account_holder_name',
      'bank_address',
    ],
    medical: [
      'asthma_history',
      'diabetes_history',
      'heart_disease_history',
      'epilepsy_history',
      'kidney_disease_history',
      'blood_pressure_history',
      'allergy_history',
    ],
    police_case: [
      'police_case_history',
      'police_case_description',
    ],
  };

  const handleNextStep = async () => {
    const currentTabKey = tabs[currentStepIndex]?.key;
    const fieldsToValidate = tabFields[currentTabKey] || [];

    // Trigger form field validation in react-hook-form
    const isSchemaValid = fieldsToValidate.length > 0 ? await trigger(fieldsToValidate) : true;

    // Check tab completion rules
    const currentValues = watch();
    const { errors: tabValidationErrors, completed } = validateTabCompletion(currentValues);

    const isStepMandatory = mandatorySteps.includes(currentTabKey);
    const hasValidationError = !isSchemaValid || (isStepMandatory && !completed[currentTabKey]);

    if (hasValidationError) {
      const errorMsg = tabValidationErrors[currentTabKey] || 'Please complete all required fields correctly before proceeding.';
      showToast(errorMsg, 'danger');
      return; // Remain on the current step
    }

    // Validate emergency contact numbers if any are entered
    if (currentTabKey === 'contact' && emergencyContacts.length > 0) {
      for (const ec of emergencyContacts) {
        if (ec.employee_emergency_contact_no && !isValidPhoneNumber(ec.employee_emergency_contact_no)) {
          showToast(`Emergency contact "${ec.employee_emergency_contact_name || 'Contact'}" must have a valid phone number (7-15 digits)`, 'danger');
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

    // Reset optional step values
    if (currentTabKey === 'work_experience') {
      setValue('employee_previous_organization_name', '');
      setValue('employee_previous_organization_designation', '');
      setValue('employee_previous_organization_joining_date', null);
      setValue('employee_previous_organization_leaving_date', null);
      setSelectedFiles(prev => ({
        ...prev,
        employee_previous_organization_experience_certificate: null
      }));
    } else if (currentTabKey === 'bank') {
      setValue('bank_name', '');
      setValue('branch_name', '');
      setValue('account_number', '');
      setValue('account_type', 'Salary');
      setValue('account_holder_name', '');
      setValue('bank_address', '');
    } else if (currentTabKey === 'medical') {
      setValue('asthma_history', false);
      setValue('diabetes_history', false);
      setValue('heart_disease_history', false);
      setValue('epilepsy_history', false);
      setValue('kidney_disease_history', false);
      setValue('blood_pressure_history', false);
      setValue('allergy_history', '');
    } else if (currentTabKey === 'police_case') {
      setValue('police_case_history', false);
      setValue('police_case_description', '');
    }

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
      <style>{`
        .step-fade-in {
          animation: stepFadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes stepFadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Focus transitions — blue-indigo accent matching profile page */
        .form-control, .form-select, .form-check-input, .universal-dropdown-control {
          transition: border-color 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
        }
        .form-control:focus, .form-select:focus, .form-check-input:focus, .universal-dropdown-control:focus {
          border-color: var(--bs-primary, #604ae3) !important;
          box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12) !important;
        }
        .form-control:hover:not(:disabled), .form-select:hover:not(:disabled) {
          border-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.25) !important;
        }

        /* Liquid Shimmer Progress Bar Animation */
        @keyframes shimmer-bar {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .progress-bar-shimmer {
          background: linear-gradient(-45deg, var(--bs-primary, #604ae3), #818cf8, var(--bs-primary, #604ae3), #6366f1) !important;
          background-size: 300% 300% !important;
          animation: shimmer-bar 3.5s ease infinite !important;
        }

        /* Staggered Row & Column Slide-In Animations for step switches */
        .step-fade-in .col-lg-6 > div, .step-fade-in .col-lg-12 > div, .step-fade-in .col-md-6 > div {
          animation: columnSlideIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
        }
        .step-fade-in .col-lg-6:nth-child(1) > div, .step-fade-in .col-lg-12:nth-child(1) > div { animation-delay: 0.04s; }
        .step-fade-in .col-lg-6:nth-child(2) > div, .step-fade-in .col-lg-12:nth-child(2) > div { animation-delay: 0.08s; }
        .step-fade-in .col-lg-6:nth-child(3) > div, .step-fade-in .col-lg-12:nth-child(3) > div { animation-delay: 0.12s; }
        .step-fade-in .col-lg-6:nth-child(4) > div, .step-fade-in .col-md-6:nth-child(4) > div { animation-delay: 0.16s; }
        .step-fade-in .col-lg-6:nth-child(5) > div { animation-delay: 0.2s; }
        .step-fade-in .col-lg-6:nth-child(6) > div { animation-delay: 0.24s; }
        .step-fade-in .col-lg-6:nth-child(7) > div { animation-delay: 0.28s; }
        .step-fade-in .col-lg-6:nth-child(8) > div { animation-delay: 0.32s; }

        @keyframes columnSlideIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Main wizard card — clean, structured, professional */
        .responsive-card {
          height: calc(100vh - 210px);
          min-height: 550px;
          background: #fff !important;
          border: 1px solid rgba(0, 0, 0, 0.08) !important;
          border-radius: 16px !important;
          box-shadow:
            0 1px 3px rgba(0, 0, 0, 0.03),
            0 8px 24px rgba(0, 0, 0, 0.05) !important;
          overflow: hidden;
        }
        [data-bs-theme="dark"] .responsive-card {
          background: #1e293b !important;
          border: 1px solid rgba(255, 255, 255, 0.06) !important;
          box-shadow:
            0 1px 3px rgba(0, 0, 0, 0.15),
            0 8px 32px rgba(0, 0, 0, 0.3) !important;
        }

        .responsive-row {
          height: 100%;
        }

        .responsive-content-col {
          height: 100%;
          background: #fafbfc !important;
        }
        [data-bs-theme="dark"] .responsive-content-col {
          background: rgba(15, 23, 42, 0.4) !important;
        }

        /* Footer */
        .glassy-footer {
          background: #fff !important;
          border-top: 1px solid rgba(0, 0, 0, 0.07) !important;
          box-shadow: 0 -2px 12px -6px rgba(0, 0, 0, 0.04);
        }
        [data-bs-theme="dark"] .glassy-footer {
          background: #1e293b !important;
          border-top: 1px solid rgba(255, 255, 255, 0.06) !important;
        }

        /* Form Inputs & Selects — clean, no glass */
        .form-control,
        .form-select,
        .universal-dropdown-control {
          background-color: #fff !important;
          border: 1px solid rgba(0, 0, 0, 0.12) !important;
          border-radius: 8px !important;
          color: var(--bs-body-color, #1e293b) !important;
        }

        .form-control:disabled,
        .form-select:disabled,
        .universal-dropdown-control.disabled {
          background-color: #f8fafc !important;
          opacity: 0.7;
        }

        .form-control:focus,
        .form-select:focus,
        .universal-dropdown-control:focus {
          background-color: #fff !important;
          border-color: var(--bs-primary, #604ae3) !important;
          box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12) !important;
        }

        /* Dark mode input overrides */
        [data-bs-theme="dark"] .form-control,
        [data-bs-theme="dark"] .form-select,
        [data-bs-theme="dark"] .universal-dropdown-control {
          background-color: rgba(15, 23, 42, 0.5) !important;
          border: 1px solid rgba(255, 255, 255, 0.08) !important;
        }

        [data-bs-theme="dark"] .form-control:focus,
        [data-bs-theme="dark"] .form-select:focus,
        [data-bs-theme="dark"] .universal-dropdown-control:focus {
          background-color: rgba(15, 23, 42, 0.65) !important;
          border-color: #818cf8 !important;
          box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.2) !important;
        }

        /* Content header section label */
        .onb-header-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, var(--bs-primary, #604ae3), #4f46e5);
          color: #fff;
          box-shadow: 0 4px 12px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.25);
          flex-shrink: 0;
        }

        .onb-id-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          font-size: 11px;
          font-weight: 700;
          font-family: var(--bs-font-monospace);
          text-transform: uppercase;
          letter-spacing: 0.03em;
          color: var(--bs-primary, #604ae3);
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08);
          border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.15);
          border-radius: 8px;
          line-height: 1.3;
        }
        [data-bs-theme="dark"] .onb-id-badge {
          color: #a5b4fc;
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.15);
          border-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.25);
        }

        .onb-step-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 14px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--bs-primary, #604ae3);
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.06);
          border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12);
          border-radius: 20px;
          white-space: nowrap;
        }
        [data-bs-theme="dark"] .onb-step-pill {
          color: #a5b4fc;
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12);
          border-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.2);
        }

        @media (max-width: 767.98px) {
          .responsive-card {
            height: auto !important;
            min-height: auto !important;
          }
          .responsive-card-body {
            height: auto !important;
          }
          .responsive-row {
            height: auto !important;
          }
          .responsive-content-col {
            height: auto !important;
          }
        }

        /* Custom Vertical Scrollbar */
        .onb-custom-scrollbar {
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(96, 74, 227, 0.3) transparent;
        }
        .onb-custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .onb-custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .onb-custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(96, 74, 227, 0.25);
          border-radius: 999px;
          transition: background-color 0.2s ease;
        }
        .onb-custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(96, 74, 227, 0.5);
        }
        [data-bs-theme="dark"] .onb-custom-scrollbar {
          scrollbar-color: rgba(129, 140, 248, 0.35) transparent;
        }
        [data-bs-theme="dark"] .onb-custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(129, 140, 248, 0.3);
        }
        [data-bs-theme="dark"] .onb-custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(129, 140, 248, 0.55);
        }
      `}</style>

      {/* Decorative Page Background Blur Spheres — blue-indigo tinted */}
      <div 
        className="position-absolute w-100 h-100 pointer-events-none d-none d-md-block" 
        style={{ 
          top: 0, 
          left: 0, 
          zIndex: 0, 
          opacity: 0.4
        }}
      >
        <div 
          className="position-absolute rounded-circle"
          style={{
            top: '-5%',
            right: '15%',
            width: '280px',
            height: '280px',
            background: 'radial-gradient(circle, rgba(96, 74, 227, 0.1) 0%, rgba(96, 74, 227, 0) 70%)',
            filter: 'blur(45px)'
          }}
        />
        <div 
          className="position-absolute rounded-circle"
          style={{
            bottom: '15%',
            left: '-10%',
            width: '320px',
            height: '320px',
            background: 'radial-gradient(circle, rgba(79, 70, 229, 0.1) 0%, rgba(79, 70, 229, 0) 70%)',
            filter: 'blur(50px)'
          }}
        />
      </div>

      <Card className="overflow-hidden shadow-sm border-0 responsive-card position-relative" style={{ zIndex: 1 }}>
        <CardBody className="p-0 h-100 responsive-card-body">
          <Tab.Container activeKey={activeTab}>
            <Row className="g-0 flex-wrap flex-md-nowrap responsive-row" style={{ minHeight: 0 }}>
              <OnboardingSidebar
                activeTab={activeTab}
                tabs={tabs}
                localCompletedTabs={localCompletedTabs}
                tabErrors={tabErrors}
                mandatorySteps={mandatorySteps}
                watchedFields={watchedFields}
              />

              {/* Right Column: Content Area */}
              <Col xs={12} md={8} lg={9} className="d-flex flex-column justify-content-between responsive-content-col" style={{ minHeight: 0 }}>
                {/* Fixed Header */}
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
                        <h4 className="m-0 d-flex align-items-center gap-2 flex-wrap fw-bold" style={{ fontSize: '17px', letterSpacing: '-0.01em' }}>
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

                    {/* Step Indicator Pill */}
                    <span className="onb-step-pill d-none d-sm-inline-flex">
                      <IconifyIcon icon="ri:footprint-line" style={{ fontSize: '13px' }} />
                      Step {currentStepIndex + 1} / {tabs.length}
                    </span>
                  </div>
                </div>

                {/* Scrollable Form Content */}
                <div className="flex-grow-1 overflow-auto px-4 py-2 onb-custom-scrollbar" style={{ minHeight: 0 }}>
                  {/* Active Panel Content */}
                  <Tab.Content className="pe-1">
                    {tabs.map(tab => (
                      <Tab.Pane key={tab.key} eventKey={tab.key} className="step-fade-in">
                        {tab.content()}
                      </Tab.Pane>
                    ))}
                  </Tab.Content>

                </div>

                {/* Sticky Footer Navigation Area Component */}
                <OnboardingFooter
                  currentStepIndex={currentStepIndex}
                  totalSteps={tabs.length}
                  handlePrevStep={handlePrevStep}
                  handleNextStep={handleNextStep}
                  handleSkipStep={handleSkipStep}
                  isOptionalStep={!mandatorySteps.includes(tabs[currentStepIndex]?.key)}
                  loading={loading}
                  uiPermissions={uiPermissions}
                  handleCancel={handleCancel}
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
};

export default AddEmployee;