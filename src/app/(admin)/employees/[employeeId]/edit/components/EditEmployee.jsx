'use client';

import { useForm, Controller, getValues } from 'react-hook-form';
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import TextAreaFormInput from '@/components/from/TextAreaFormInput';
import TextFormInput from '@/components/from/TextFormInput';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    updateEmployee,
    createEmployeePersonalInfo,
    updateEmployeePersonalInfo,
    createEmployeeContactInfo,
    updateEmployeeContactInfo,
    createEmployeeEducationalInfo,
    updateEmployeeEducationalInfo,
    createEmployeeWorkExperience,
    updateEmployeeWorkExperience,
    createEmployeeNationalityInfo,
    updateEmployeeNationalityInfo,
    createEmployeeBankInfo,
    updateEmployeeBankInfo,
    createEmployeeMedicalHistory,
    updateEmployeeMedicalHistory,
    createEmployeePoliceCaseInfo,
    updateEmployeePoliceCaseInfo,
    getEmployeeEmergencyContacts,
    createEmployeeEmergencyContact,
    updateEmployeeEmergencyContact,
    deleteEmployeeEmergencyContact,
    createEmployeeSalaryStructureAssignment,
    updateEmployeeSalaryStructureAssignment,
    createEmployeeWorkSchedule,
    updateEmployeeWorkSchedule
} from '@/helpers/employeeData';
import { yupResolver } from '@hookform/resolvers/yup';
import { Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Nav, Tab, Alert, Form, Badge } from 'react-bootstrap';
import Image from 'next/image';
import * as yup from 'yup';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

// Helper functions to check if each section has required data
const checkPersonalInfoExists = (originalEmployee) => {
    const personalInfo = originalEmployee?.personal_information;
    if (!personalInfo) return false;

    // Check required fields for personal information
    const requiredFields = ['employee_gender', 'employee_fathers_name', 'employee_mothers_name', 'employee_marital_status', 'employee_blood_group', 'employee_date_of_birth'];
    return requiredFields.some(field => personalInfo[field] && personalInfo[field] !== '');
};

const checkContactInfoExists = (originalEmployee) => {
    const contactInfo = originalEmployee?.contact_information;
    if (!contactInfo) return false;

    // Check required fields for contact information
    const requiredFields = ['employee_personal_contact_no', 'employee_personal_email', 'employee_present_address', 'employee_permanent_address'];
    return requiredFields.some(field => contactInfo[field] && contactInfo[field] !== '');
};

const checkEducationalInfoExists = (originalEmployee) => {
    const educationalInfo = originalEmployee?.educational_information;
    if (!educationalInfo) return false;

    // Check required fields for educational information
    const requiredFields = ['employee_highest_achieved_degree', 'employee_highest_achieving_institution_name'];
    return requiredFields.some(field => educationalInfo[field] && educationalInfo[field] !== '');
};

const checkWorkExperienceExists = (originalEmployee) => {
    const workExp = originalEmployee?.work_experience;
    if (!workExp) return false;

    // Work experience is optional, but if it exists, check for any data
    const fields = ['Employee_Previous_Organization_Name', 'employee_previous_organization_designation', 'employee_previous_organization_joining_date', 'employee_previous_organization_leaving_date'];
    return fields.some(field => workExp[field] && workExp[field] !== '');
};

const checkNationalityInfoExists = (originalEmployee) => {
    const nationalityInfo = originalEmployee?.nationality_information;
    if (!nationalityInfo) return false;

    // Check required fields for nationality information
    const requiredFields = ['employee_nationality'];
    return requiredFields.some(field => nationalityInfo[field] && nationalityInfo[field] !== '');
};

const checkBankInfoExists = (originalEmployee) => {
    const bankInfo = originalEmployee?.bank_information;
    if (!bankInfo) return false;

    // Check required fields for bank information
    const requiredFields = ['bank_name', 'branch_name', 'account_number', 'account_type'];
    return requiredFields.some(field => bankInfo[field] && bankInfo[field] !== '');
};

const checkMedicalHistoryExists = (originalEmployee) => {
    const medicalHistory = originalEmployee?.medical_history;
    if (!medicalHistory) return false;

    // Medical history is optional, but check if any data exists
    const fields = ['asthma_history', 'diabetes_history', 'heart_disease_history', 'epilepsy_history', 'kidney_disease_history', 'blood_pressure_history', 'allergy_history'];
    return fields.some(field => medicalHistory[field] !== undefined && medicalHistory[field] !== null && medicalHistory[field] !== '');
};

const checkPoliceCaseInfoExists = (originalEmployee) => {
    const policeCaseInfo = originalEmployee?.police_case_information;
    if (!policeCaseInfo) return false;

    // Police case info is optional, but check if any data exists
    const fields = ['police_case_history', 'police_case_description'];
    return fields.some(field => policeCaseInfo[field] !== undefined && policeCaseInfo[field] !== null && policeCaseInfo[field] !== '');
};

// Searchable Dropdown Component
const SearchableDropdown = ({
    options = [],
    value,
    onChange,
    placeholder = "Select option",
    isInvalid = false,
    disabled = false,
    labelKey = 'label',
    valueKey = 'value',
    displayFormat = null, // Custom function to format display text
    searchKeys = ['label'], // Keys to search in
    emptyMessage = "No options available"
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedOption, setSelectedOption] = useState(null);

    useEffect(() => {
        const option = value ? options.find(opt => opt[valueKey]?.toString() === value?.toString()) : null;
        if (option?.[valueKey] !== selectedOption?.[valueKey] ) {
            setSelectedOption(option);
        }
    }, [value, options, valueKey]);

    const filteredOptions = useMemo(() => {
        if (!searchTerm) return options;
        return options.filter(option =>
            searchKeys.some(key =>
                option[key]?.toString().toLowerCase().includes(searchTerm.toLowerCase())
            )
        );
    }, [options, searchTerm, searchKeys]);

    const handleSelect = (option) => {
        setSelectedOption(option);
        onChange(option[valueKey]);
        setIsOpen(false);
        setSearchTerm('');
    };

    const handleClear = (e) => {
        e.stopPropagation();
        setSelectedOption(null);
        onChange('');
        setSearchTerm('');
    };

    const getDisplayText = () => {
        if (!selectedOption) return placeholder;
        if (displayFormat) return displayFormat(selectedOption);
        return selectedOption[labelKey];
    };

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                style={{ cursor: disabled ? 'not-allowed' : 'pointer', minHeight: '38px' }}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={selectedOption ? 'text-dark' : 'text-muted'}>
                    {getDisplayText()}
                </span>
                <div className="d-flex align-items-center gap-1">
                    {selectedOption && !disabled && (
                        <IconifyIcon
                            icon="solar:close-circle-broken"
                            className="text-muted"
                            style={{ cursor: 'pointer' }}
                            onClick={handleClear}
                        />
                    )}
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>
            </div>

            {isOpen && !disabled && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '350px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2 sticky-top bg-white" style={{ top: 0 }}>
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={`Search ${placeholder.toLowerCase()}...`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>

                    {filteredOptions.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            <IconifyIcon icon="solar:magnifer-broken" className="fs-20 mb-2" />
                            <div>{searchTerm ? 'No matches found' : emptyMessage}</div>
                        </div>
                    ) : (
                        filteredOptions.map(option => (
                            <button
                                key={option[valueKey]}
                                type="button"
                                className={`dropdown-item ${selectedOption?.[valueKey] === option[valueKey] ? 'active' : ''}`}
                                onClick={() => handleSelect(option)}
                            >
                                {displayFormat ? displayFormat(option) : option[labelKey]}
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

const EditEmployee = ({
    originalEmployee,
    setFormData,
    setPhotoPreview,
    setCompletedTabs,
    companies = [],
    departments = [],
    designations = [],
    locations = [],
    allSalaryStructures = [],
    workShifts = [],
    currentWorkSchedule = null,
    currentSalaryAssignment = null,
    uiPermissions = { canView: false, canUpdate: false, canDelete: false, isReadOnly: true }
}) => {
    const [activeTab, setActiveTab] = useState('basic');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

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
    const [filteredSalaryStructures, setFilteredSalaryStructures] = useState([]);
    const [filteredWorkShifts, setFilteredWorkShifts] = useState([]);

    const [emergencyContacts, setEmergencyContacts] = useState([]);
    const [originalEmergencyContacts, setOriginalEmergencyContacts] = useState([]);
    const [emergencyContactsLoading, setEmergencyContactsLoading] = useState(false);

    const [initialDataLoaded, setInitialDataLoaded] = useState(false);

    // API Configuration
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const employeeSchema = yup.object({
        // Basic Information 
        employee_id: yup.string(),
        employee_first_name: yup.string(),
        employee_middle_name: yup.string(),
        employee_last_name: yup.string(),
        employee_company: yup.string(),
        employee_department: yup.string(),
        employee_designation: yup.string(),
        employee_appointment_location: yup.string(),
        employee_working_location: yup.string(),
        employee_salary_location: yup.string(),
        employee_status: yup.string(),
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
        employee_gender: yup.string(),
        employee_religion: yup.string(),
        employee_fathers_name: yup.string(),
        employee_mothers_name: yup.string(),
        employee_marital_status: yup.string(),
        employee_spouse_name: yup.string(),
        employee_blood_group: yup.string(),
        employee_date_of_birth: yup.date().nullable().transform((value, originalValue) => {
            return originalValue === '' ? null : value;
        }),

        // Contact Information
        employee_personal_contact_no: yup.string(),
        employee_alternative_contact_no: yup.string(),
        employee_office_contact_no: yup.string(),
        employee_personal_email: yup.string().email('Invalid email'),
        employee_office_email: yup.string().email('Invalid email'),
        employee_present_address: yup.string(),
        employee_permanent_address: yup.string(),

        // Educational Information
        employee_highest_achieved_degree: yup.string(),
        employee_highest_achieving_institution_name: yup.string(),

        // Work Experience
        employee_previous_organization_name: yup.string(),
        employee_previous_organization_designation: yup.string(),
        employee_previous_organization_joining_date: yup.date().nullable().transform((value, originalValue) => {
            return originalValue === '' ? null : value;
        }),
        employee_previous_organization_leaving_date: yup.date().nullable().transform((value, originalValue) => {
            return originalValue === '' ? null : value;
        }),

        // Nationality Information
        employee_nationality: yup.string(),
        employee_national_id: yup.string(),
        employee_passport_number: yup.string(),
        employe_ssn: yup.string(),

        // Bank Information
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
        salary_structure: yup.string(),
        salary_effective_from: yup.date().nullable().transform((value, originalValue) => {
            return originalValue === '' ? null : value;
        }),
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
        employee_workshift: yup.string(),
        schedule_effective_from: yup.date().nullable().transform((value, originalValue) => {
            return originalValue === '' ? null : value;
        }),
        schedule_effective_to: yup.date().nullable().transform((value, originalValue) => {
            return originalValue === '' ? null : value;
        }),
        schedule_is_current: yup.boolean(),
    });

    const tabRequiredFields = {
        basic: ['employee_id', 'employee_first_name', 'employee_last_name', 'employee_company', 'employee_status'],
        personal: ['employee_gender', 'employee_religion', 'employee_fathers_name', 'employee_mothers_name', 'employee_marital_status', 'employee_blood_group','employee_date_of_birth'],
        contact: ['employee_personal_contact_no', 'employee_present_address', 'employee_permanent_address','employee_personal_email'],
        education: ['employee_highest_achieved_degree', 'employee_highest_achieving_institution_name'],
        work_experience: [],
        nationality: ['employee_nationality'],
        bank: [],
        medical: [],
        police_case: [],
        salary_structure: ['salary_structure', 'salary_effective_from'],
        work_schedule: ['employee_workshift', 'schedule_effective_from']
    };

    const {
        handleSubmit,
        control,
        formState: { errors },
        watch,
        setValue,
        trigger,
        reset,
        getValues,
    } = useForm({
        resolver: yupResolver(employeeSchema),
        defaultValues: {
            employee_status: 'Active',
            employee_gender: 'male',
            employee_religion: 'Islam',
            employee_marital_status: 'Single',
            employee_blood_group: 'A+',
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

    const showErrorMessage = (message)=>{
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
        setError(message);
        setTimeout(()=> setError(''), 3000);
    }

    const addEmergencyContact = () => {
        if (uiPermissions.isReadOnly) {
            showErrorMessage('You do not have permission to add emergency contacts');
            return;
        }

        const newContact = {
            id: Date.now(), // Temporary ID for frontend
            employee_emergency_contact_name: '',
            employee_emergency_contact_relationship: 'Others',
            employee_emergency_contact_no: '',
            employee_emergency_contact_address: '',
            isNew: true // Flag to identify new contacts
        };
        setEmergencyContacts(prev => [...prev, newContact]);
    };

    const removeEmergencyContact = (contactId) => {
        if (uiPermissions.isReadOnly) {
            showErrorMessage('You do not have permission to remove emergency contacts');
            return;
        }

        setEmergencyContacts(prev => Array.isArray(prev) ? prev.filter(contact => contact.id !== contactId) : []);
    };

    const updateEmergencyContact = (contactId, field, value) => {
        if (uiPermissions.isReadOnly) {
            showErrorMessage('You do not have permission to modify emergency contacts');
            return;
        }

        setEmergencyContacts(prev =>
            Array.isArray(prev) ? prev.map(contact =>
                contact.id === contactId
                    ? { ...contact, [field]: value }
                    : contact
            ) : []
        );
    };

    const selectedCompany = watch('employee_company');
    const selectedWorkingLocation = watch('employee_working_location');
    const selectedDepartment = watch('employee_department');
    const employeeStatus = watch('employee_status');
    const watchedEmployeeId = watch('employee_id');  // ✅ only field basic tab actually validates


    // const formValues = watch();
    // const validationResults = useMemo(() => {
    //     return validateTabCompletion(formValues);
    // }, [formValues, validateTabCompletion]);

    useEffect(() => {
        if (originalEmployee) {
            const formData = {
                // Basic Information
                employee_id: originalEmployee.employee_id || '',
                employee_first_name: originalEmployee.employee_first_name || '',
                employee_middle_name: originalEmployee.employee_middle_name || '',
                employee_last_name: originalEmployee.employee_last_name || '',
                employee_company: originalEmployee.employee_company ? originalEmployee.employee_company.toString() : '',
                employee_department: originalEmployee.employee_department ? originalEmployee.employee_department.toString() : '',
                employee_designation: originalEmployee.employee_designation ? originalEmployee.employee_designation.toString() : '',
                employee_appointment_location: originalEmployee.employee_appointment_location ? originalEmployee.employee_appointment_location.toString() : '',
                employee_working_location: originalEmployee.employee_working_location ? originalEmployee.employee_working_location.toString() : '',
                employee_salary_location: originalEmployee.employee_salary_location ? originalEmployee.employee_salary_location.toString() : '',
                employee_status: originalEmployee.employee_status || 'Active',
                employee_hiring_date: originalEmployee.employee_hiring_date || '',
                employee_joining_date: originalEmployee.employee_joining_date || '',
                employee_termination_date: originalEmployee.employee_termination_date || '',
                employee_resigned_date: originalEmployee.employee_resigned_date || '',
                employee_retired_date: originalEmployee.employee_retired_date || '',

                // Personal Information
                employee_gender: originalEmployee.personal_information?.employee_gender || 'male',
                employee_religion: originalEmployee.personal_information?.employee_religion || 'Islam',
                employee_fathers_name: originalEmployee.personal_information?.employee_fathers_name || '',
                employee_mothers_name: originalEmployee.personal_information?.employee_mothers_name || '',
                employee_marital_status: originalEmployee.personal_information?.employee_marital_status || 'Single',
                employee_spouse_name: originalEmployee.personal_information?.employee_spouse_name || '',
                employee_blood_group: originalEmployee.personal_information?.employee_blood_group || 'A+',
                employee_date_of_birth: originalEmployee.personal_information?.employee_date_of_birth || '',

                // Contact Information
                employee_personal_contact_no: originalEmployee.contact_information?.employee_personal_contact_no || '',
                employee_alternative_contact_no: originalEmployee.contact_information?.employee_alternative_contact_no || '',
                employee_office_contact_no: originalEmployee.contact_information?.employee_office_contact_no || '',
                employee_personal_email: originalEmployee.contact_information?.employee_personal_email || '',
                employee_office_email: originalEmployee.contact_information?.employee_office_email || '',
                employee_present_address: originalEmployee.contact_information?.employee_present_address || '',
                employee_permanent_address: originalEmployee.contact_information?.employee_permanent_address || '',

                // Educational Information
                employee_highest_achieved_degree: originalEmployee.educational_information?.employee_highest_achieved_degree || 'Bachelor',
                employee_highest_achieving_institution_name: originalEmployee.educational_information?.employee_highest_achieving_institution_name || '',

                // Work Experience
                employee_previous_organization_name: originalEmployee.work_experience?.Employee_Previous_Organization_Name || '',
                employee_previous_organization_designation: originalEmployee.work_experience?.employee_previous_organization_designation || '',
                employee_previous_organization_joining_date: originalEmployee.work_experience?.employee_previous_organization_joining_date || '',
                employee_previous_organization_leaving_date: originalEmployee.work_experience?.employee_previous_organization_leaving_date || '',

                // Nationality Information
                employee_nationality: originalEmployee.nationality_information?.employee_nationality || 'Bangladeshi',
                employee_national_id: originalEmployee.nationality_information?.employee_national_id || '',
                employee_passport_number: originalEmployee.nationality_information?.employee_passport_number || '',
                employe_ssn: originalEmployee.nationality_information?.employe_ssn || '',

                // Bank Information
                bank_name: originalEmployee.bank_information?.bank_name || '',
                branch_name: originalEmployee.bank_information?.branch_name || '',
                account_number: originalEmployee.bank_information?.account_number || '',
                account_type: originalEmployee.bank_information?.account_type || 'Salary',
                account_holder_name: originalEmployee.bank_information?.account_holder_name || '',
                bank_address: originalEmployee.bank_information?.bank_address || '',

                // Medical History
                asthma_history: originalEmployee.medical_history?.asthma_history || false,
                diabetes_history: originalEmployee.medical_history?.diabetes_history || false,
                heart_disease_history: originalEmployee.medical_history?.heart_disease_history || false,
                epilepsy_history: originalEmployee.medical_history?.epilepsy_history || false,
                kidney_disease_history: originalEmployee.medical_history?.kidney_disease_history || false,
                blood_pressure_history: originalEmployee.medical_history?.blood_pressure_history || false,
                allergy_history: originalEmployee.medical_history?.allergy_history || '',

                // Police Case Information
                police_case_history: originalEmployee.police_case_information?.police_case_history || false,
                police_case_description: originalEmployee.police_case_information?.police_case_description || '',

                // Salary Structure Information
                salary_structure: currentSalaryAssignment?.salary_structure?.id ?
                    currentSalaryAssignment.salary_structure.id.toString() : '',
                salary_effective_from: currentSalaryAssignment?.effective_from || '',
                salary_effective_to: currentSalaryAssignment?.effective_to || '',
                custom_base_salary: currentSalaryAssignment?.custom_base_salary || '',
                custom_hourly_rate: currentSalaryAssignment?.custom_hourly_rate || '',
                salary_remarks: currentSalaryAssignment?.remarks || '',

                // Work Schedule Information
                employee_workshift: (() => {
                    // ✅ FIX: workshift is stored as direct ID, not as object with id property
                    if (currentWorkSchedule?.workshift) {
                        return currentWorkSchedule.workshift.toString();
                    }
                    if (originalEmployee?.work_schedule?.workshift) {
                        return originalEmployee.work_schedule.workshift.toString();
                    }
                    // Also check if workshift is stored as object (fallback)
                    if (currentWorkSchedule?.workshift?.id) {
                        return currentWorkSchedule.workshift.id.toString();
                    }
                    if (originalEmployee?.work_schedule?.workshift?.id) {
                        return originalEmployee.work_schedule.workshift.id.toString();
                    }
                    return '';
                })(),

                schedule_effective_from: (() => {
                    if (currentWorkSchedule?.effective_from) {
                        return currentWorkSchedule.effective_from;
                    }
                    if (originalEmployee?.work_schedule?.effective_from) {
                        return originalEmployee.work_schedule.effective_from;
                    }
                    return '';
                })(),

                schedule_effective_to: (() => {
                    if (currentWorkSchedule?.effective_to) {
                        return currentWorkSchedule.effective_to;
                    }
                    if (originalEmployee?.work_schedule?.effective_to) {
                        return originalEmployee.work_schedule.effective_to;
                    }
                    return '';
                })(),

                schedule_is_current: (() => {
                    if (currentWorkSchedule?.is_current !== undefined) {
                        return currentWorkSchedule.is_current;
                    }
                    if (originalEmployee?.work_schedule?.is_current !== undefined) {
                        return originalEmployee.work_schedule.is_current;
                    }
                    return true;
                })(),
            };

            reset(formData);

            // Set initial filtered data after form reset
            setTimeout(() => {
                // Filter and set locations based on company
                if (formData.employee_company && locations.length > 0) {
                    const filtered = locations.filter(location =>
                        location.company && location.company.toString() === formData.employee_company
                    );
                    setFilteredLocations(filtered);
                }

                // Filter and set departments based on company
                if (formData.employee_company && departments.length > 0) {
                    let filtered = departments.filter(department =>
                        department.company && department.company.toString() === formData.employee_company
                    );
                    if (formData.employee_working_location) {
                        filtered = filtered.filter(department =>
                            department.location && department.location.toString() === formData.employee_working_location
                        );
                    }
                    setFilteredDepartments(filtered);
                }

                // Filter and set designations based on company and department
                if (formData.employee_company && designations.length > 0) {
                    let filtered = designations.filter(designation =>
                        designation.company && designation.company.toString() === formData.employee_company
                    );

                    if (formData.employee_department) {
                        filtered = filtered.filter(designation =>
                            designation.department && designation.department.toString() === formData.employee_department
                        );
                    }
                    setFilteredDesignations(filtered);
                }

                setInitialDataLoaded(true);
            }, 100);
        }
    }, [originalEmployee, currentSalaryAssignment, currentWorkSchedule, reset, locations, departments, designations]);

    // Company selection handler - filters locations and resets dependent fields
    useEffect(() => {
        if (!originalEmployee || !initialDataLoaded) return;

        // Get the original company value to compare
        const originalCompany = originalEmployee.employee_company ? originalEmployee.employee_company.toString() : '';

        // Check if company has actually changed from original
        const companyChanged = selectedCompany !== originalCompany;

        // Handle clearing company (when selectedCompany is empty/null)
        if (!selectedCompany) {
            // Clear all filtered lists
            setFilteredLocations([]);
            setFilteredDepartments([]);
            setFilteredDesignations([]);
            setFilteredSalaryStructures([]);
            setFilteredWorkShifts([]);

            // Clear all dependent fields only if company was previously set
            if (originalEmployee.employee_company) {
                setValue('employee_appointment_location', '');
                setValue('employee_working_location', '');
                setValue('employee_salary_location', '');
                setValue('employee_department', '');
                setValue('employee_designation', '');
            }
            return;
        }

        // Filter locations based on selected company
        if (locations.length > 0) {
            const filtered = locations.filter(location =>
                location.company && location.company.toString() === selectedCompany.toString()
            );
            setFilteredLocations(filtered);
        } else {
            setFilteredLocations([]);
        }

        // Filter salary structures based on selected company
        if (allSalaryStructures.length > 0) {
            const filteredStructures = allSalaryStructures.filter(structure =>
                structure.company && structure.company.toString() === selectedCompany.toString()
            );
            setFilteredSalaryStructures(filteredStructures);
        } else {
            setFilteredSalaryStructures(allSalaryStructures);
        }

        // Filter work shifts based on selected company
        if (workShifts.length > 0) {
            const filteredShifts = workShifts.filter(shift =>
                shift.company && Array.isArray(shift.company) &&
                shift.company.some(companyId => companyId.toString() === selectedCompany.toString())
            );
            setFilteredWorkShifts(filteredShifts);
        } else {
            setFilteredWorkShifts(workShifts);
        }

        // Reset dependent fields when company changes (not on initial load)
        if (companyChanged && originalEmployee.employee_company) {
            setValue('employee_appointment_location', '');
            setValue('employee_working_location', '');
            setValue('employee_salary_location', '');
            setValue('employee_department', '');
            setValue('employee_designation', '');

            // Also clear filtered departments and designations
            setFilteredDepartments([]);
            setFilteredDesignations([]);
        }
    }, [selectedCompany, locations, allSalaryStructures, workShifts, setValue, originalEmployee, initialDataLoaded]);

    // Working location selection handler - filters departments
    useEffect(() => {
        if (!originalEmployee || !initialDataLoaded) return;

        // Get the original working location value to compare
        const originalWorkingLocation = originalEmployee.employee_working_location ? originalEmployee.employee_working_location.toString() : '';

        // Check if working location has actually changed from original
        const workingLocationChanged = selectedWorkingLocation !== originalWorkingLocation;

        // Handle clearing working location
        if (!selectedWorkingLocation) {
            // Clear filtered departments and designations
            setFilteredDepartments([]);
            setFilteredDesignations([]);

            // Clear dependent fields
            if (originalEmployee.employee_working_location) {
                setValue('employee_department', '');
                setValue('employee_designation', '');
            }
            return;
        }

        // Filter departments based on BOTH company AND working location
        if (departments.length > 0 && selectedCompany) {
            const filtered = departments.filter(department =>
                department.company && department.company.toString() === selectedCompany.toString() &&
                department.location && department.location.toString() === selectedWorkingLocation.toString()
            );
            setFilteredDepartments(filtered);
        } else {
            setFilteredDepartments([]);
        }

        // Reset dependent fields if working location actually changed from original
        if (workingLocationChanged && originalEmployee.employee_working_location) {
            setValue('employee_department', '');
            setValue('employee_designation', '');
            setFilteredDesignations([]);
        }
    }, [selectedWorkingLocation, departments, selectedCompany, setValue, originalEmployee, initialDataLoaded]);

    useEffect(() => {
        if (currentWorkSchedule && originalEmployee) {
            const workShiftId = currentWorkSchedule?.workshift || currentWorkSchedule?.workshift?.id;

            if (workShiftId) {
                // ✅ FIX: Get current form values to avoid unnecessary setValue calls
                const currentFormWorkshift = watch('employee_workshift');
                const currentFormEffectiveFrom = watch('schedule_effective_from');
                const currentFormEffectiveTo = watch('schedule_effective_to');
                const currentFormIsCurrent = watch('schedule_is_current');

                // ✅ FIX: Only call setValue if the values are actually different
                if (currentFormWorkshift !== workShiftId.toString()) {
                    //console.log('Setting work shift from currentWorkSchedule:', workShiftId);
                    setValue('employee_workshift', workShiftId.toString());
                }

                if (currentFormEffectiveFrom !== (currentWorkSchedule.effective_from || '')) {
                    setValue('schedule_effective_from', currentWorkSchedule.effective_from || '');
                }

                if (currentFormEffectiveTo !== (currentWorkSchedule.effective_to || '')) {
                    setValue('schedule_effective_to', currentWorkSchedule.effective_to || '');
                }

                const targetIsCurrent = currentWorkSchedule.is_current !== undefined ? currentWorkSchedule.is_current : true;
                if (currentFormIsCurrent !== targetIsCurrent) {
                    setValue('schedule_is_current', targetIsCurrent);
                }
            }
        }
    }, [currentWorkSchedule, originalEmployee, setValue, watch]);

    useEffect(() => {
        const fetchEmergencyContacts = async () => {
            if (originalEmployee?.employee_id) {
                try {
                    setEmergencyContactsLoading(true);
                    const contacts = await getEmployeeEmergencyContacts(originalEmployee.employee_id);
                    setEmergencyContacts(Array.isArray(contacts) ? contacts : []);
                    setOriginalEmergencyContacts(Array.isArray(contacts) ? contacts : []);
                } catch (error) {
                    console.error('Error fetching emergency contacts:', error);
                    setEmergencyContacts([]);
                    setOriginalEmergencyContacts([]);
                } finally {
                    setEmergencyContactsLoading(false);
                }
            }
        };

        if (originalEmployee) {
            fetchEmergencyContacts();
        }
    }, [originalEmployee]);

    // Department selection handler - filters designations
    useEffect(() => {
        if (!originalEmployee || !initialDataLoaded) return;

        // Get the original department value to compare
        const originalDepartment = originalEmployee.employee_department ? originalEmployee.employee_department.toString() : '';

        // Check if department has actually changed from original
        const departmentChanged = selectedDepartment !== originalDepartment;

        // Handle clearing department
        if (!selectedDepartment) {
            // Clear filtered designations
            setFilteredDesignations([]);

            // Clear designation field
            if (originalEmployee.employee_department) {
                setValue('employee_designation', '');
            }
            return;
        }

        // Filter designations based on department
        if (designations.length > 0) {
            const filtered = designations.filter(designation =>
                designation.department && designation.department.toString() === selectedDepartment.toString()
            );
            setFilteredDesignations(filtered);
        } else {
            setFilteredDesignations([]);
        }

        // Reset designation if department actually changed from original
        if (departmentChanged && originalEmployee.employee_department) {
            setValue('employee_designation', '');
        }
    }, [selectedDepartment, designations, setValue, originalEmployee, initialDataLoaded]);

    useEffect(() => {
        if (workShifts.length > 0) {
            // If we have a selected company, filter by it
            if (selectedCompany) {
                const filtered = workShifts.filter(shift =>
                    shift.company && Array.isArray(shift.company) &&
                    shift.company.some(companyId => companyId.toString() === selectedCompany.toString())
                );
                setFilteredWorkShifts(filtered);
            } else {
                setFilteredWorkShifts(workShifts);
            }
        }
    }, [workShifts, selectedCompany]);

    // Update parent components with validation results - use useEffect with proper dependencies
    // Block A — stable refs for prop callbacks (prevents prop function instability from causing loops)
    const setFormDataRef = useRef(setFormData);
    const setCompletedTabsRef = useRef(setCompletedTabs);
    useEffect(() => { setFormDataRef.current = setFormData; });      // always in sync, no deps needed
    useEffect(() => { setCompletedTabsRef.current = setCompletedTabs; });

    // Block B — validation sync, guarded by JSON comparison to prevent unnecessary state updates
    const prevCompletedRef = useRef(null);
    const prevErrorsRef   = useRef(null);

    useEffect(() => {
        // Only employee_id is actually checked in validateTabCompletion — be explicit
        const completed = {
            basic:           !!watchedEmployeeId,
            personal:        true,
            contact:         true,
            education:       true,
            work_experience: true,
            nationality:     true,
            medical:         true,
            police_case:     true,
            bank:            true,
            salary_structure: true,
            work_schedule:   true,
        };
        const errors = {};

        const completedStr = JSON.stringify(completed);
        const errorsStr    = JSON.stringify(errors);

        // Guard: only call setState when values actually changed
        if (completedStr !== JSON.stringify(prevCompletedRef.current)) {
            prevCompletedRef.current = completed;
            setLocalCompletedTabs(completed);
            if (setCompletedTabsRef.current) {
                setCompletedTabsRef.current(completed);
            }
        }

        if (errorsStr !== JSON.stringify(prevErrorsRef.current)) {
            prevErrorsRef.current = errors;
            setTabErrors(errors);
        }
    }, [watchedEmployeeId]);   // ✅ only reruns when employee_id actually changes

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const tabFromUrl = urlParams.get('tab');
        if (tabFromUrl && ['basic', 'personal', 'contact', 'education', 'work_experience', 'nationality', 'medical', 'police_case', 'bank', 'salary_structure', 'work_schedule'].includes(tabFromUrl)) {
            setActiveTab(tabFromUrl);
        }
    }, []);

    // File handling functions
    const handlePhotoChange = useCallback((e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                showErrorMessage('Photo file size must be less than 5MB');
                return;
            }

            // console.log('Photo selected:', file.name, file.size, file.type); // Debug log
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
    }, [setPhotoPreview]);

    const handleFileChange = useCallback((fieldName, file) => {
        if (file && file.size > 10 * 1024 * 1024) { // 10MB limit for documents
            showErrorMessage(`${fieldName} file size must be less than 10MB`);
            return;
        }

        setSelectedFiles(prev => ({
            ...prev,
            [fieldName]: file
        }));
    }, []);

    const handleViewFile = (fileUrl, fileName) => {
        if (fileUrl) {
            window.open(fileUrl, '_blank');
        }
    };

    // Helper function to get file name from URL
    const getFileNameFromUrl = (url) => {
        try {
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            return pathname.split('/').pop();
        } catch {
            return 'document';
        }
    };

    const onSubmit = async (data) => {
        try {
            setLoading(true);
            setSuccess('');

            const employeeId = originalEmployee.employee_id;

            // Validate only the current tab's required fields
            const currentTabRequiredFields = tabRequiredFields[activeTab] || [];
            const missingFields = currentTabRequiredFields.filter(field => {
                const value = data[field];
                return !value || value === '';
            });

            if (missingFields.length > 0) {
                // Trigger validation for missing fields to show red borders
                await trigger(missingFields);
                showErrorMessage(`Please fill all required fields in this tab: ${missingFields.map(f => f.replace(/_/g, ' ')).join(', ')}`);
                setLoading(false);
                return;
            }

            const formatDate = (dateString) => {
                if (!dateString || dateString === '' || dateString === 'Invalid Date') return null;
                if (typeof dateString === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
                    return dateString;
                }
                const date = new Date(dateString);
                if (isNaN(date.getTime())) return null;
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            const hasVaildDate = () => {
                //console.log(formatDate(data.employee_resigned_date));
                switch (data.employee_status) {
                    case 'Resigned': 
                        if(formatDate(data.employee_resigned_date) === null){
                            showErrorMessage('Resigned Date mendatory for Resigned Employee');
                            return false;
                        }
                        return true;
                    case 'Terminated': 
                        if(formatDate(data.employee_termination_date) === null){
                            showErrorMessage('Terminated Date mendatory for Terminated Employee');
                            return false;
                        }
                        return true;
                    case 'Retired': 
                        if(formatDate(data.employee_retired_date) === null){
                            showErrorMessage('Retired Date mendatory for Retired Employee');
                            return false;
                        }
                        return true;
                    default: return true;
                }
            }

            // Helper functions to check if section data has changed
            const hasBasicInfoChanged = () => {
                return data.employee_first_name !== originalEmployee.employee_first_name ||
                    data.employee_middle_name !== (originalEmployee.employee_middle_name || '') ||
                    data.employee_last_name !== originalEmployee.employee_last_name ||
                    data.employee_company !== (originalEmployee.employee_company?.toString() || '') ||
                    data.employee_department !== (originalEmployee.employee_department?.toString() || '') ||
                    data.employee_designation !== (originalEmployee.employee_designation?.toString() || '') ||
                    data.employee_appointment_location !== (originalEmployee.employee_appointment_location?.toString() || '') ||
                    data.employee_working_location !== (originalEmployee.employee_working_location?.toString() || '') ||
                    data.employee_salary_location !== (originalEmployee.employee_salary_location?.toString() || '') ||
                    data.employee_status !== originalEmployee.employee_status ||
                    formatDate(data.employee_hiring_date) !== (originalEmployee.employee_hiring_date || null) ||
                    formatDate(data.employee_joining_date) !== (originalEmployee.employee_joining_date || null) ||
                    formatDate(data.employee_termination_date) !== (originalEmployee.employee_termination_date || null) ||
                    formatDate(data.employee_resigned_date) !== (originalEmployee.employee_resigned_date || null) ||
                    formatDate(data.employee_retired_date) !== (originalEmployee.employee_retired_date || null) ||
                    selectedPhoto !== null;
            };

            const hasPersonalInfoChanged = () => {
                const pi = originalEmployee.personal_information || {};
                return data.employee_gender !== (pi.employee_gender || 'male') ||
                    data.employee_religion !== (pi.employee_religion || 'Islam') ||
                    data.employee_fathers_name !== (pi.employee_fathers_name || '') ||
                    data.employee_mothers_name !== (pi.employee_mothers_name || '') ||
                    data.employee_marital_status !== (pi.employee_marital_status || 'Single') ||
                    data.employee_spouse_name !== (pi.employee_spouse_name || '') ||
                    data.employee_blood_group !== (pi.employee_blood_group || 'A+') ||
                    formatDate(data.employee_date_of_birth) !== (pi.employee_date_of_birth || '');
            };

            const hasContactInfoChanged = () => {
                const ci = originalEmployee.contact_information || {};
                return data.employee_personal_contact_no !== (ci.employee_personal_contact_no || '') ||
                    data.employee_alternative_contact_no !== (ci.employee_alternative_contact_no || '') ||
                    data.employee_office_contact_no !== (ci.employee_office_contact_no || '') ||
                    data.employee_personal_email !== (ci.employee_personal_email || '') ||
                    data.employee_office_email !== (ci.employee_office_email || '') ||
                    data.employee_present_address !== (ci.employee_present_address || '') ||
                    data.employee_permanent_address !== (ci.employee_permanent_address || '');
            };

            const hasEducationalInfoChanged = () => {
                const ei = originalEmployee.educational_information || {};
                return data.employee_highest_achieved_degree !== (ei.employee_highest_achieved_degree || 'Bachelor') ||
                    data.employee_highest_achieving_institution_name !== (ei.employee_highest_achieving_institution_name || '') ||
                    selectedFiles.employee_psc_certificate !== null ||
                    selectedFiles.employee_jsc_certificate !== null ||
                    selectedFiles.employee_ssc_certificate !== null ||
                    selectedFiles.employee_hsc_certificate !== null ||
                    selectedFiles.employee_diploma_certificate !== null ||
                    selectedFiles.employee_bachelor_certificate !== null ||
                    selectedFiles.employee_master_certificate !== null ||
                    selectedFiles.employee_phd_certificate !== null;
            };

            const hasWorkExperienceChanged = () => {
                const we = originalEmployee.work_experience || {};
                return data.employee_previous_organization_name !== (we.Employee_Previous_Organization_Name || '') ||
                    data.employee_previous_organization_designation !== (we.employee_previous_organization_designation || '') ||
                    formatDate(data.employee_previous_organization_joining_date) !== (we.employee_previous_organization_joining_date || '') ||
                    formatDate(data.employee_previous_organization_leaving_date) !== (we.employee_previous_organization_leaving_date || '') ||
                    selectedFiles.employee_previous_organization_experience_certificate !== null;
            };

            const hasNationalityInfoChanged = () => {
                const ni = originalEmployee.nationality_information || {};
                return data.employee_nationality !== (ni.employee_nationality || 'Bangladeshi') ||
                    data.employee_national_id !== (ni.employee_national_id || '') ||
                    data.employee_passport_number !== (ni.employee_passport_number || '') ||
                    data.employe_ssn !== (ni.employe_ssn || '') ||
                    selectedFiles.employee_national_id_scanned_copy !== null ||
                    selectedFiles.employee_passport_scanned_copy !== null ||
                    selectedFiles.employee_other_nationality_document !== null;
            };

            const hasBankInfoChanged = () => {
                const bi = originalEmployee.bank_information || {};
                return data.bank_name !== (bi.bank_name || '') ||
                    data.branch_name !== (bi.branch_name || '') ||
                    data.account_number !== (bi.account_number || '') ||
                    data.account_type !== (bi.account_type || 'Salary') ||
                    data.account_holder_name !== (bi.account_holder_name || '') ||
                    data.bank_address !== (bi.bank_address || '');
            };

            const hasMedicalHistoryChanged = () => {
                const mh = originalEmployee.medical_history || {};
                return data.asthma_history !== (mh.asthma_history || false) ||
                    data.diabetes_history !== (mh.diabetes_history || false) ||
                    data.heart_disease_history !== (mh.heart_disease_history || false) ||
                    data.epilepsy_history !== (mh.epilepsy_history || false) ||
                    data.kidney_disease_history !== (mh.kidney_disease_history || false) ||
                    data.blood_pressure_history !== (mh.blood_pressure_history || false) ||
                    data.allergy_history !== (mh.allergy_history || '');
            };

            const hasPoliceCaseInfoChanged = () => {
                const pc = originalEmployee.police_case_information || {};
                return data.police_case_history !== (pc.police_case_history || false) ||
                    data.police_case_description !== (pc.police_case_description || '');
            };

            const hasSalaryStructureChanged = () => {
                const currentStructureId = currentSalaryAssignment?.salary_structure?.id?.toString() || '';
                return data.salary_structure !== currentStructureId ||
                    formatDate(data.salary_effective_from) !== (currentSalaryAssignment?.effective_from || '') ||
                    formatDate(data.salary_effective_to) !== (currentSalaryAssignment?.effective_to || '') ||
                    data.custom_base_salary !== (currentSalaryAssignment?.custom_base_salary || '') ||
                    data.custom_hourly_rate !== (currentSalaryAssignment?.custom_hourly_rate || '') ||
                    data.salary_remarks !== (currentSalaryAssignment?.remarks || '');
            };

            const hasWorkScheduleChanged = () => {
                const currentShiftId = currentWorkSchedule?.workshift?.toString() || currentWorkSchedule?.workshift?.id?.toString() || '';
                return data.employee_workshift !== currentShiftId ||
                    formatDate(data.schedule_effective_from) !== (currentWorkSchedule?.effective_from || '') ||
                    formatDate(data.schedule_effective_to) !== (currentWorkSchedule?.effective_to || '') ||
                    data.schedule_is_current !== (currentWorkSchedule?.is_current ?? true);
            };

            const hasEmergencyContactsChanged = () => {
                const safeEmergencyContacts = Array.isArray(emergencyContacts) ? emergencyContacts : [];
                const safeOriginalEmergencyContacts = Array.isArray(originalEmergencyContacts) ? originalEmergencyContacts : [];
                
                if (safeEmergencyContacts.length !== safeOriginalEmergencyContacts.length) return true;
                
                return safeEmergencyContacts.some(contact => {
                    if (contact.isNew) return true;
                    const original = safeOriginalEmergencyContacts.find(o => o.id === contact.id);
                    if (!original) return true;
                    return contact.employee_emergency_contact_name !== original.employee_emergency_contact_name ||
                        contact.employee_emergency_contact_relationship !== original.employee_emergency_contact_relationship ||
                        contact.employee_emergency_contact_no !== original.employee_emergency_contact_no ||
                        contact.employee_emergency_contact_address !== original.employee_emergency_contact_address;
                });
            };

            let updatePerformed = false;
            if (setFormDataRef.current) {
                setFormDataRef.current(data);   // ✅ sync to parent only on actual submit, not every render
            }

            // Only update the current active tab
            switch (activeTab) {
                case 'basic':
                    if( !hasVaildDate() ){
                        setLoading(false);
                        return;
                    }
                    if (hasBasicInfoChanged()) {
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
                        await updateEmployee(employeeId, basicData, selectedPhoto);
                        updatePerformed = true;
                    }
                    break;

                case 'personal':
                    if (hasPersonalInfoChanged()) {
                        const personalData = {
                            employee_id: employeeId,
                            employee_gender: data.employee_gender,
                            employee_religion: data.employee_religion || 'Islam',
                            employee_fathers_name: data.employee_fathers_name,
                            employee_mothers_name: data.employee_mothers_name,
                            employee_marital_status: data.employee_marital_status,
                            employee_spouse_name: data.employee_spouse_name || '',
                            employee_blood_group: data.employee_blood_group,
                            employee_date_of_birth: formatDate(data.employee_date_of_birth),
                        };

                        if (checkPersonalInfoExists(originalEmployee)) {
                            await updateEmployeePersonalInfo(employeeId, personalData);
                        } else {
                            await createEmployeePersonalInfo(personalData);
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'contact':
                    if (hasContactInfoChanged() || hasEmergencyContactsChanged()) {
                        if (hasContactInfoChanged()) {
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

                            if (checkContactInfoExists(originalEmployee)) {
                                await updateEmployeeContactInfo(employeeId, contactData);
                            } else {
                                await createEmployeeContactInfo(contactData);
                            }
                        }

                        // Handle emergency contacts
                        if (hasEmergencyContactsChanged()) {
                            const safeEmergencyContacts = Array.isArray(emergencyContacts) ? emergencyContacts : [];
                            const safeOriginalEmergencyContacts = Array.isArray(originalEmergencyContacts) ? originalEmergencyContacts : [];

                            const currentContactIds = safeEmergencyContacts.map(contact => contact.id);
                            
                            const contactsToDelete = safeOriginalEmergencyContacts.filter(
                                originalContact => !currentContactIds.includes(originalContact.id)
                            );

                            const contactsToCreate = safeEmergencyContacts.filter(
                                contact => contact.isNew && contact.employee_emergency_contact_name && contact.employee_emergency_contact_no
                            );

                            const contactsToUpdate = safeEmergencyContacts.filter(contact => {
                                if (contact.isNew) return false;
                                const originalContact = safeOriginalEmergencyContacts.find(orig => orig.id === contact.id);
                                if (!originalContact) return false;
                                return (
                                    originalContact.employee_emergency_contact_name !== contact.employee_emergency_contact_name ||
                                    originalContact.employee_emergency_contact_relationship !== contact.employee_emergency_contact_relationship ||
                                    originalContact.employee_emergency_contact_no !== contact.employee_emergency_contact_no ||
                                    originalContact.employee_emergency_contact_address !== contact.employee_emergency_contact_address
                                );
                            });

                            for (const contact of contactsToDelete) {
                                await deleteEmployeeEmergencyContact(contact.id);
                            }

                            for (const contact of contactsToCreate) {
                                const emergencyContactData = {
                                    employee_emergency_contact_name: contact.employee_emergency_contact_name,
                                    employee_emergency_contact_relationship: contact.employee_emergency_contact_relationship,
                                    employee_emergency_contact_no: contact.employee_emergency_contact_no,
                                    employee_emergency_contact_address: contact.employee_emergency_contact_address || ''
                                };
                                await createEmployeeEmergencyContact(employeeId, emergencyContactData);
                            }

                            for (const contact of contactsToUpdate) {
                                const emergencyContactData = {
                                    employee_emergency_contact_name: contact.employee_emergency_contact_name,
                                    employee_emergency_contact_relationship: contact.employee_emergency_contact_relationship,
                                    employee_emergency_contact_no: contact.employee_emergency_contact_no,
                                    employee_emergency_contact_address: contact.employee_emergency_contact_address || ''
                                };
                                await updateEmployeeEmergencyContact(contact.id, emergencyContactData);
                            }
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'education':
                    if (hasEducationalInfoChanged()) {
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

                        if (checkEducationalInfoExists(originalEmployee)) {
                            await updateEmployeeEducationalInfo(employeeId, educationalData, educationalFiles);
                        } else {
                            await createEmployeeEducationalInfo(educationalData, educationalFiles);
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'work_experience':
                    if (hasWorkExperienceChanged()) {
                        const workExperienceData = {
                            employee_id: employeeId,
                            employee_previous_organization_name: data.employee_previous_organization_name,
                            employee_previous_organization_designation: data.employee_previous_organization_designation || '',
                            employee_previous_organization_joining_date: formatDate(data.employee_previous_organization_joining_date),
                            employee_previous_organization_leaving_date: formatDate(data.employee_previous_organization_leaving_date),
                        };

                        if (checkWorkExperienceExists(originalEmployee)) {
                            await updateEmployeeWorkExperience(
                                employeeId,
                                workExperienceData,
                                selectedFiles.employee_previous_organization_experience_certificate
                            );
                        } else {
                            await createEmployeeWorkExperience(
                                workExperienceData,
                                selectedFiles.employee_previous_organization_experience_certificate
                            );
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'nationality':
                    if (hasNationalityInfoChanged()) {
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

                        if (checkNationalityInfoExists(originalEmployee)) {
                            await updateEmployeeNationalityInfo(employeeId, nationalityData, nationalityFiles);
                        } else {
                            await createEmployeeNationalityInfo(nationalityData, nationalityFiles);
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'bank':
                    if (hasBankInfoChanged()) {
                        const bankData = {
                            employee_id: employeeId,
                            bank_name: data.bank_name,
                            branch_name: data.branch_name,
                            account_number: data.account_number,
                            account_type: data.account_type,
                            account_holder_name: data.account_holder_name || `${data.employee_first_name} ${data.employee_middle_name} ${data.employee_last_name}`,
                            bank_address: data.bank_address || '',
                        };

                        if (checkBankInfoExists(originalEmployee)) {
                            await updateEmployeeBankInfo(employeeId, bankData);
                        } else {
                            await createEmployeeBankInfo(bankData);
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'medical':
                    if (hasMedicalHistoryChanged()) {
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

                        if (checkMedicalHistoryExists(originalEmployee)) {
                            await updateEmployeeMedicalHistory(employeeId, medicalData);
                        } else {
                            await createEmployeeMedicalHistory(medicalData);
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'police_case':
                    if (hasPoliceCaseInfoChanged()) {
                        const policeCaseData = {
                            employee_id: employeeId,
                            police_case_history: data.police_case_history || false,
                            police_case_description: data.police_case_description || '',
                        };

                        if (checkPoliceCaseInfoExists(originalEmployee)) {
                            await updateEmployeePoliceCaseInfo(employeeId, policeCaseData);
                        } else {
                            await createEmployeePoliceCaseInfo(policeCaseData);
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'salary_structure':
                    if (hasSalaryStructureChanged() && data.salary_structure && data.salary_effective_from) {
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

                        if (currentSalaryAssignment?.id) {
                            await updateEmployeeSalaryStructureAssignment(currentSalaryAssignment.id, salaryStructureData);
                        } else {
                            await createEmployeeSalaryStructureAssignment(salaryStructureData);
                        }
                        updatePerformed = true;
                    }
                    break;

                case 'work_schedule':
                    if (hasWorkScheduleChanged() && data.employee_workshift && data.schedule_effective_from) {
                        const isCurrentValue = data.schedule_is_current === true ? true : false;

                        const workScheduleData = {
                            employee: employeeId,
                            workshift: parseInt(data.employee_workshift),
                            effective_from: formatDate(data.schedule_effective_from),
                            effective_to: formatDate(data.schedule_effective_to) || null,
                            is_current: isCurrentValue
                        };

                        if (currentWorkSchedule?.id) {
                            const updateResponse = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/update/`, {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${API_TOKEN}`,
                                },
                                body: JSON.stringify(workScheduleData),
                            });

                            if (!updateResponse.ok) {
                                const errorData = await updateResponse.json();
                                throw new Error(errorData.error || errorData.detail || 'Failed to update work schedule');
                            }
                        } else {
                            const createResponse = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/create/`, {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${API_TOKEN}`,
                                },
                                body: JSON.stringify(workScheduleData),
                            });

                            if (!createResponse.ok) {
                                const errorData = await createResponse.json();
                                throw new Error(errorData.error || errorData.detail || 'Failed to create work schedule');
                            }
                        }
                        updatePerformed = true;
                    }
                    break;
            }

            if (updatePerformed) {
                setSuccess('Employee updated successfully!');
                setTimeout(() => {
                    // Reload the same page with the current tab
                    window.location.href = `/employees/${employeeId}/edit?tab=${activeTab}`;
                }, 1500);
            } else {
                showErrorMessage('No changes detected in the current tab.');
            }

        } catch (error) {
            showErrorMessage(error.message || 'Failed to update employee. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        window.location.href = `/employees/${originalEmployee.employee_id}`;
    };

    // Render functions for each tab (keeping the existing render functions - they are quite long, so I'll keep them as is)
    const renderBasicInformation = () => (
        <Row>
            <Col lg={6}>
                <div className="mb-3">
                    <TextFormInput
                        control={control}
                        name="employee_id"
                        placeholder="EMP001"
                        label="Employee ID *"
                        error={errors.employee_id?.message}
                        disabled={true}
                    />
                </div>
            </Col>
            <Col lg={6}>
                <div className="mb-3">
                    <label htmlFor="employee_status" className="form-label">Employment Status *</label>
                    <Controller
                        name="employee_status"
                        control={control}
                        render={({ field }) => (
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_status"
                                onChange={(e) => {
                                    field.onChange(e);

                                    // reset all three dates
                                    setValue("employee_resigned_date", null);
                                    setValue("employee_termination_date", null);
                                    setValue("employee_retired_date", null);
                                }}
                            >
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                                <option value="On Leave">On Leave</option>
                                <option value="Resigned">Resigned</option>
                                <option value="Terminated">Terminated</option>
                                <option value="Retired">Retired</option>
                            </Form.Select>
                        )}
                    />
                </div>
            </Col>

            {/* Name Fields */}
            <Col lg={4}>
                <div className="mb-3">
                    <TextFormInput
                        control={control}
                        name="employee_first_name"
                        placeholder="John"
                        label="First Name *"
                        error={errors.employee_first_name?.message}
                    />
                </div>
            </Col>
            <Col lg={4}>
                <div className="mb-3">
                    <TextFormInput
                        control={control}
                        name="employee_middle_name"
                        placeholder="Michael"
                        label="Middle Name"
                    />
                </div>
            </Col>
            <Col lg={4}>
                <div className="mb-3">
                    <TextFormInput
                        control={control}
                        name="employee_last_name"
                        placeholder="Smith"
                        label="Last Name *"
                        error={errors.employee_last_name?.message}
                    />
                </div>
            </Col>

            {/* Company, Department, Designation */}
            <Col lg={12}>
                <div className="mb-3">
                    <Alert variant="info" className="py-2">
                        <small>
                            <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                            <strong>Selection Flow:</strong> Company → Location → Department → Designation
                        </small>
                    </Alert>
                </div>
            </Col>

            <Col lg={6}>
                <div className="mb-3">
                    <label htmlFor="employee_company" className="form-label">Company *</label>
                    <Controller
                        name="employee_company"
                        control={control}
                        render={({ field }) => (
                            <SearchableDropdown
                                options={companies.map(company => ({
                                    value: company.id,
                                    label: company.name,
                                    id: company.id,
                                    name: company.name
                                }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Select Company"
                                isInvalid={!!errors.employee_company}
                                labelKey="name"
                                valueKey="id"
                                searchKeys={['name', 'id']}
                                emptyMessage="No companies available"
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
                            <SearchableDropdown
                                options={filteredLocations.map(location => ({
                                    value: location.id,
                                    label: location.name,
                                    id: location.id,
                                    name: location.name,
                                    type: location.location_type
                                }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Select Appointment Location"
                                disabled={!selectedCompany}
                                labelKey="name"
                                valueKey="id"
                                displayFormat={(option) => `${option.name} - ${option.type}`}
                                searchKeys={['name', 'type']}
                                emptyMessage={selectedCompany ? "No locations available for this company" : "Please select a company first"}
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
                            <SearchableDropdown
                                options={filteredLocations.map(location => ({
                                    value: location.id,
                                    label: location.name,
                                    id: location.id,
                                    name: location.name,
                                    type: location.location_type
                                }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Select Working Location"
                                disabled={!selectedCompany}
                                labelKey="name"
                                valueKey="id"
                                displayFormat={(option) => `${option.name} - ${option.type}`}
                                searchKeys={['name', 'type']}
                                emptyMessage={selectedCompany ? "No locations available for this company" : "Please select a company first"}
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
                    <label htmlFor="employee_salary_location" className="form-label">Salary Location (Optional)</label>
                    <Controller
                        name="employee_salary_location"
                        control={control}
                        render={({ field }) => (
                            <SearchableDropdown
                                options={filteredLocations.map(location => ({
                                    value: location.id,
                                    label: location.name,
                                    id: location.id,
                                    name: location.name,
                                    type: location.location_type
                                }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Select Salary Location"
                                disabled={!selectedCompany}
                                labelKey="name"
                                valueKey="id"
                                displayFormat={(option) => `${option.name} - ${option.type}`}
                                searchKeys={['name', 'type']}
                                emptyMessage={selectedCompany ? "No locations available for this company" : "Please select a company first"}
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
                            <SearchableDropdown
                                options={filteredDepartments.map(department => ({
                                    value: department.id,
                                    label: department.name,
                                    id: department.id,
                                    name: department.name
                                }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Select Department"
                                disabled={!selectedCompany || !selectedWorkingLocation}
                                labelKey="name"
                                valueKey="id"
                                searchKeys={['name']}
                                emptyMessage={
                                    !selectedCompany ? "Please select a company first" :
                                        !selectedWorkingLocation ? "Please select a working location first" :
                                            "No departments available for this location"
                                }
                            />
                        )}
                    />
                    {!selectedCompany && (
                        <Form.Text className="text-muted">Please select a company first</Form.Text>
                    )}
                    {selectedCompany && !selectedWorkingLocation && (
                        <Form.Text className="text-muted">Please select a working location first</Form.Text>
                    )}
                    {selectedCompany && selectedWorkingLocation && filteredDepartments.length === 0 && (
                        <Form.Text className="text-warning">No departments available for this location</Form.Text>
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
                            <SearchableDropdown
                                options={filteredDesignations.map(designation => ({
                                    value: designation.id,
                                    label: designation.title,
                                    id: designation.id,
                                    title: designation.title
                                }))}
                                value={field.value}
                                onChange={field.onChange}
                                placeholder="Select Designation"
                                disabled={!selectedCompany || !selectedDepartment}
                                labelKey="title"
                                valueKey="id"
                                searchKeys={['title']}
                                emptyMessage={
                                    !selectedCompany ? "Please select a company first" :
                                        selectedDepartment ? "No designations available for selected department" :
                                            "Select a department to see designations"
                                }
                            />
                        )}
                    />
                    {!selectedCompany && (
                        <Form.Text className="text-muted">Please select a company first</Form.Text>
                    )}
                    {selectedCompany && filteredDesignations.length === 0 && (
                        <Form.Text className="text-muted">
                            {selectedDepartment ? 'No designations available for selected department' : 'Select a department to see designations'}
                        </Form.Text>
                    )}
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
                            label="Retirement Date"
                        />
                    </div>
                </Col>
            )}

            {/* Photo Upload */}
            <Col lg={12}>
                <div className="mb-3">
                    <label htmlFor="employee_photo" className="form-label">Employee Photo</label>
                    <Form.Control
                        type="file"
                        id="employee_photo"
                        accept="image/*"
                        onChange={handlePhotoChange}
                    />
                    <Form.Text className="text-muted">
                        Upload new employee photo to replace current one (Max 5MB, JPG/PNG)
                    </Form.Text>
                </div>
                {(localPhotoPreview || originalEmployee?.employee_photo) && (
                    <div className="mb-3">
                        <label className="form-label">Photo Preview</label>
                        <div className="d-flex justify-content-center">
                            <Image
                                src={localPhotoPreview || originalEmployee.employee_photo}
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
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_gender"
                            >
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                                <option value="prefer_not_to_say">Prefer Not to Say</option>
                            </Form.Select>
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
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_religion"
                            >
                                <option value="Islam">Islam</option>
                                <option value="Hinduism">Hinduism</option>
                                <option value="Christian">Christian</option>
                                <option value="Buddhism">Buddhism</option>
                            </Form.Select>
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
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_marital_status"
                            >
                                <option value="Single">Single</option>
                                <option value="Married">Married</option>
                                <option value="Divorced">Divorced</option>
                                <option value="Widowed">Widowed</option>
                                <option value="Widower">Widower</option>
                            </Form.Select>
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
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_blood_group"
                            >
                                <option value="A+">A+</option>
                                <option value="A-">A-</option>
                                <option value="B+">B+</option>
                                <option value="B-">B-</option>
                                <option value="AB+">AB+</option>
                                <option value="AB-">AB-</option>
                                <option value="O+">O+</option>
                                <option value="O-">O-</option>
                            </Form.Select>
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
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={addEmergencyContact}
                            >
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Add Contact
                            </Button>
                        )}
                    </div>

                    {emergencyContactsLoading ? (
                        <div className="text-center py-3">
                            <div className="spinner-border spinner-border-sm me-2" />
                            Loading emergency contacts...
                        </div>
                    ) : (!Array.isArray(emergencyContacts) || emergencyContacts.length === 0) ? (
                        // ✅ FIX: Add Array.isArray check
                        <Alert variant="info" className="py-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            No emergency contacts added yet. Click &quot;Add Contact&quot; to add emergency contact information.
                        </Alert>
                    ) : (
                        // ✅ FIX: Add safety check before mapping
                        Array.isArray(emergencyContacts) && emergencyContacts.map((contact, index) => (
                            <Card key={contact.id} className="mb-3 border">
                                <CardBody>
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h6 className="mb-0">
                                            Emergency Contact {index + 1}
                                            {contact.isNew && <Badge bg="success" className="ms-2 fs-11">New</Badge>}
                                        </h6>
                                        {!uiPermissions.isReadOnly && (
                                            <Button
                                                variant="outline-danger"
                                                size="sm"
                                                onClick={() => removeEmergencyContact(contact.id)}
                                            >
                                                <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                            </Button>
                                        )}
                                    </div>

                                    <Row>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label">Contact Name *</label>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Emergency contact name"
                                                    value={contact.employee_emergency_contact_name || ''}
                                                    onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_name', e.target.value)}
                                                    disabled={uiPermissions.isReadOnly}
                                                />
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label">Relationship *</label>
                                                <Form.Select
                                                    value={contact.employee_emergency_contact_relationship || 'Others'}
                                                    onChange={(e) => updateEmergencyContact(contact.id, 'employee_emergency_contact_relationship', e.target.value)}
                                                    disabled={uiPermissions.isReadOnly}
                                                >
                                                    <option value="Father">Father</option>
                                                    <option value="Mother">Mother</option>
                                                    <option value="Brother">Brother</option>
                                                    <option value="Sister">Sister</option>
                                                    <option value="Spouse">Spouse</option>
                                                    <option value="Friend">Friend</option>
                                                    <option value="Others">Others</option>
                                                </Form.Select>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="mb-3">
                                                <label className="form-label">Contact Number *</label>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="+1234567890"
                                                    value={contact.employee_emergency_contact_no || ''}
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
                                                    value={contact.employee_emergency_contact_address || ''}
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
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_highest_achieved_degree"
                            >
                                <option value="PSC">PSC</option>
                                <option value="JSC">JSC</option>
                                <option value="SSC">SSC</option>
                                <option value="HSC">HSC</option>
                                <option value="Diploma">Diploma</option>
                                <option value="Bachelor">Bachelor</option>
                                <option value="Master">Master</option>
                                <option value="PhD">PhD</option>
                            </Form.Select>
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
                    />
                </div>
            </Col>

            {/* Educational Certificates Upload */}
            <Col lg={12}>
                <h5 className="mb-3 mt-4">Educational Certificates</h5>
                <Alert variant="info" className="py-2">
                    <small>
                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                        Upload new certificates to replace existing ones. Leave blank to keep current certificates.
                    </small>
                </Alert>
            </Col>

            {/* PSC Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">PSC Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_psc_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_psc_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_psc_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_psc_certificate, 'PSC Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* JSC Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">JSC Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_jsc_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_jsc_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_jsc_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_jsc_certificate, 'JSC Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* SSC Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">SSC Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_ssc_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_ssc_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_ssc_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_ssc_certificate, 'SSC Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* HSC Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">HSC Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_hsc_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_hsc_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_hsc_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_hsc_certificate, 'HSC Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* Diploma Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">Diploma Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_diploma_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_diploma_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_diploma_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_diploma_certificate, 'Diploma Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* Bachelor Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">Bachelor Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_bachelor_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_bachelor_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_bachelor_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_bachelor_certificate, 'Bachelor Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* Master Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">Master Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_master_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_master_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_master_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_master_certificate, 'Master Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* PhD Certificate */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">PhD Certificate</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_phd_certificate', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.educational_information?.employee_phd_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.educational_information.employee_phd_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.educational_information.employee_phd_certificate, 'PhD Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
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
                    />
                    <Form.Text className="text-muted">PDF, DOC, or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.work_experience?.employee_previous_organization_experience_certificate && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.work_experience.employee_previous_organization_experience_certificate)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.work_experience.employee_previous_organization_experience_certificate, 'Experience Certificate')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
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
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_nationality"
                            >
                                <option value="Bangladeshi">Bangladeshi</option>
                                <option value="Indian">Indian</option>
                                <option value="Emirati">Emirati</option>
                                <option value="Nepali">Nepali</option>
                                <option value="Bhutanese">Bhutanese</option>
                                <option value="Sri Lankan">Sri Lankan</option>
                                <option value="Pakistani">Pakistani</option>
                                <option value="Afghani">Afghani</option>
                                <option value="Other">Other</option>
                            </Form.Select>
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
                    />
                </div>
            </Col>

            {/* Identity Documents Upload */}
            <Col lg={12}>
                <h5 className="mb-3 mt-4">Identity Documents</h5>
                <Alert variant="info" className="py-2">
                    <small>
                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                        Upload new documents to replace existing ones. Leave blank to keep current documents.
                    </small>
                </Alert>
            </Col>

            {/* National ID */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">National ID Scanned Copy</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_national_id_scanned_copy', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.nationality_information?.employee_national_id_scanned_copy && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.nationality_information.employee_national_id_scanned_copy)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.nationality_information.employee_national_id_scanned_copy, 'National ID Copy')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* Passport */}
            <Col lg={6}>
                <div className="mb-3">
                    <label className="form-label">Passport Scanned Copy</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_passport_scanned_copy', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">PDF or Image files (Max 10MB)</Form.Text>
                    {originalEmployee?.nationality_information?.employee_passport_scanned_copy && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.nationality_information.employee_passport_scanned_copy)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.nationality_information.employee_passport_scanned_copy, 'Passport Copy')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
                </div>
            </Col>

            {/* Other Documents */}
            <Col lg={12}>
                <div className="mb-3">
                    <label className="form-label">Other Nationality Document</label>
                    <Form.Control
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange('employee_other_nationality_document', e.target.files[0])}
                    />
                    <Form.Text className="text-muted">Any other nationality-related document (Max 10MB)</Form.Text>
                    {originalEmployee?.nationality_information?.employee_other_nationality_document && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                            <Form.Text className="text-success d-block">
                                Current: {getFileNameFromUrl(originalEmployee.nationality_information.employee_other_nationality_document)}
                            </Form.Text>
                            <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleViewFile(originalEmployee.nationality_information.employee_other_nationality_document, 'Other Document')}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                View
                            </Button>
                        </div>
                    )}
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
                    />
                </div>
            </Col>
        </Row>
    );

    const renderBankInformation = () => (
        <Row>
            <Col lg={6}>
                <div className="mb-3">
                    <TextFormInput
                        control={control}
                        name="bank_name"
                        placeholder="Bank Name"
                        label="Bank Name"
                        error={errors.bank_name?.message}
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
                        error={errors.branch_name?.message}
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
                        error={errors.account_number?.message}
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
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="account_type"
                            >
                                <option value="Savings">Savings</option>
                                <option value="Salary">Salary</option>
                                <option value="Current">Current</option>
                                <option value="Joint">Joint</option>
                                <option value="Business">Business</option>
                                <option value="Corporate">Corporate</option>
                                <option value="NRI">NRI</option>
                                <option value="Student">Student</option>
                                <option value="Zero Balance">Zero Balance</option>
                                <option value="Fixed Deposit">Fixed Deposit</option>
                                <option value="Recurring Deposit">Recurring Deposit</option>
                            </Form.Select>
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
            {currentSalaryAssignment && (
                <Col lg={12}>
                    <div className="mb-3">
                        <Alert variant="info" className="py-3">
                            <div className="d-flex justify-content-between align-items-start">
                                <div>
                                    <h6 className="mb-2">
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                        Current Salary Assignment
                                    </h6>
                                    <p className="mb-1">
                                        <strong>Structure:</strong> {currentSalaryAssignment.structure_name}
                                    </p>
                                    <p className="mb-1">
                                        <strong>Company:</strong> {currentSalaryAssignment.company_name}
                                    </p>
                                    <p className="mb-1">
                                        <strong>Base Salary:</strong> {currentSalaryAssignment.base_salary ?
                                            new Intl.NumberFormat('en-US', {
                                                style: 'currency',
                                                currency: 'BDT'
                                            }).format(currentSalaryAssignment.base_salary) : 'N/A'}
                                    </p>
                                    <p className="mb-1">
                                        <strong>Effective From:</strong> {currentSalaryAssignment.effective_from ?
                                            new Date(currentSalaryAssignment.effective_from).toLocaleDateString() : 'N/A'}
                                    </p>
                                    {currentSalaryAssignment.effective_to && (
                                        <p className="mb-1">
                                            <strong>Effective To:</strong> {new Date(currentSalaryAssignment.effective_to).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                                <Badge bg={currentSalaryAssignment.is_active ? "success" : "secondary"}>
                                    {currentSalaryAssignment.is_active ? "Active" : "Inactive"}
                                </Badge>
                            </div>
                        </Alert>
                    </div>
                </Col>
            )}

            <Col lg={12}>
                <div className="mb-3">
                    <label htmlFor="salary_structure" className="form-label">Salary Structure *</label>
                    <Controller
                        name="salary_structure"
                        control={control}
                        render={({ field }) => (
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="salary_structure"
                                disabled={uiPermissions.isReadOnly}
                            >
                                <option value="">Select Salary Structure</option>
                                {filteredSalaryStructures.map(structure => (
                                    <option key={structure.id} value={structure.id}>
                                        {structure.structure_name} - {structure.company_name}
                                        {structure.base_salary ? ` (Base: ${new Intl.NumberFormat('en-US', {
                                            style: 'currency',
                                            currency: 'BDT'
                                        }).format(structure.base_salary)})` : ''}
                                    </option>
                                ))}
                            </Form.Select>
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

    const renderWorkSchedule = () => (
        <Row>
            {currentWorkSchedule && (
                <Col lg={12}>
                    <div className="mb-3">
                        <Alert variant="info" className="py-3">
                            <div className="d-flex justify-content-between align-items-start">
                                <div>
                                    <h6 className="mb-2">
                                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                        Current Work Schedule
                                    </h6>
                                    <p className="mb-1">
                                        <strong>Shift:</strong> {currentWorkSchedule.workshift_name}
                                    </p>
                                    <p className="mb-1">
                                        <strong>Effective From:</strong> {currentWorkSchedule.effective_from ?
                                            new Date(currentWorkSchedule.effective_from).toLocaleDateString() : 'N/A'}
                                    </p>
                                    {currentWorkSchedule.effective_to && (
                                        <p className="mb-1">
                                            <strong>Effective To:</strong> {new Date(currentWorkSchedule.effective_to).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                                <Badge bg={currentWorkSchedule.is_current ? "success" : "secondary"}>
                                    {currentWorkSchedule.is_current ? "Active" : "Inactive"}
                                </Badge>
                            </div>
                        </Alert>
                    </div>
                </Col>
            )}

            <Col lg={12}>
                <div className="mb-3">
                    <label htmlFor="employee_workshift" className="form-label">Work Shift *</label>
                    <Controller
                        name="employee_workshift"
                        control={control}
                        render={({ field }) => (
                            <Form.Select
                                {...field}
                                className="form-control"
                                id="employee_workshift"
                                disabled={uiPermissions.isReadOnly}
                            >
                                <option value="">Select Work Shift</option>
                                {/* ✅ UPDATED: Use filteredWorkShifts instead of workShifts */}
                                {filteredWorkShifts.map(shift => (
                                    <option key={shift.id} value={shift.id}>
                                        {shift.name} ({shift.start_time} - {shift.end_time})
                                        {shift.flexible_hours && ' - Flexible Hours'}
                                        {shift.is_night_shift && ' - Night Shift'}
                                    </option>
                                ))}
                            </Form.Select>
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

    return (
        <form onSubmit={(e) => {
            e.preventDefault();
            // const data = formValues;
            // onSubmit(data);
            onSubmit(getValues());
        }}>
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

            <Card>
                <CardHeader>
                    <CardTitle as={'h4'}>Edit Employee Information</CardTitle>
                </CardHeader>
                <CardBody>
                    <Tab.Container activeKey={activeTab} onSelect={setActiveTab}>
                        <Nav variant="pills" className="flex-row mb-4">
                            {tabs.map(tab => (
                                <Nav.Item key={tab.key}>
                                    <Nav.Link
                                        eventKey={tab.key}
                                        className={`d-flex align-items-center gap-2 me-2 mb-2 ${tabErrors[tab.key] ? 'border border-danger' :
                                            localCompletedTabs[tab.key] ? 'border border-success' : ''
                                            }`}
                                    >
                                        <IconifyIcon icon={tab.icon} />
                                        {tab.label}
                                        {tabErrors[tab.key] && (
                                            <IconifyIcon icon="solar:danger-circle-broken" className="text-danger ms-1" />
                                        )}
                                        {localCompletedTabs[tab.key] && !tabErrors[tab.key] && (
                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success ms-1" />
                                        )}
                                    </Nav.Link>
                                </Nav.Item>
                            ))}
                        </Nav>

                        <Tab.Content>
                            {tabs.map(tab => (
                                <Tab.Pane key={tab.key} eventKey={tab.key}>
                                    {tab.content()}
                                </Tab.Pane>
                            ))}
                        </Tab.Content>

                        {/* Tab Error Messages */}
                        {Object.keys(tabErrors).length > 0 && (
                            <Alert variant="warning" className="mt-3">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                <strong>Incomplete Information:</strong>
                                <ul className="mb-0 mt-2">
                                    {Object.entries(tabErrors).map(([tabKey, errorMessage]) => (
                                        <li key={tabKey}>
                                            <strong>{tabs.find(t => t.key === tabKey)?.label}:</strong> {errorMessage}
                                        </li>
                                    ))}
                                </ul>
                            </Alert>
                        )}
                    </Tab.Container>
                </CardBody>
            </Card>

            <div className="mb-3 rounded">
                <Row className="justify-content-end g-2">
                    <Col lg={2}>
                        <Button
                            variant="outline-primary"
                            type="submit"
                            className="w-100"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                    Update {tabs.find(t => t.key === activeTab)?.label || 'Employee'}
                                </>
                            )}
                        </Button>
                    </Col>
                    <Col lg={2}>
                        <Button
                            variant="danger"
                            className="w-100"
                            type="button"
                            onClick={handleCancel}
                            disabled={loading}
                        >
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                            Cancel
                        </Button>
                    </Col>
                </Row>
            </div>
        </form>
    );
};

export default EditEmployee;