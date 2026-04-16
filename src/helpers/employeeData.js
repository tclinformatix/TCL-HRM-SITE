// helpers/employeeData.js

import BaseURL from "@/components/BaseURL";
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

// Helper function to get authorization headers
const getAuthHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

/**
 * Fetch all employees from the API
 * @returns {Promise<Array>} Array of employee data
 */
export const getAllEmployees = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        // console.error('Error fetching employees:', error);
        return [];
    }
};

/**
 * Fetch single employee by ID
 * @param {string} employeeId - Employee ID
 * @returns {Promise<Object>} Employee data
 */
export const getEmployeeById = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/${employeeId}/fetch-employee/`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        // console.error('Error fetching employee:', error);
        throw error;
    }
};

/**
 * Fetch detailed employee information including all related data
 * @param {string} employeeId - Employee ID
 * @returns {Promise<Object>} Detailed employee data
 */
export const getEmployeeDetailById = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/${employeeId}/fetch-employee-detail/`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        // console.error('Error fetching employee details:', error);
        throw error;
    }
};

/**
 * Get employee current work schedule
 * @param {string} employeeId - Employee ID
 * @returns {Promise<Object|null>} Work schedule data or null if not found
 */
export const getEmployeeWorkSchedule = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/current/`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            if (response.status === 404) {
                return null; // No schedule found
            }
            throw new Error(`Failed to fetch work schedule: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        // console.error('Error fetching work schedule:', error);
        throw error;
    }
};

/**
 * Create new employee with file upload support
 * @param {Object} employeeData - Employee data to create
 * @param {File} photoFile - Employee photo file (optional)
 * @returns {Promise<Object>} Created employee data
 */
export const createEmployee = async (employeeData, photoFile = null) => {
    try {
        const formData = new FormData();

        // Append all employee data
        Object.keys(employeeData).forEach(key => {
            if (employeeData[key] !== null && employeeData[key] !== '' && employeeData[key] !== undefined) {
                formData.append(key, employeeData[key]);
            }
        });

        // Append photo if provided
        if (photoFile) {
            formData.append('employee_photo', photoFile);
        }

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/create/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create employee');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        // console.error('Error creating employee:', error);
        throw error;
    }
};

/**
 * Update employee with file upload support
 * @param {string} employeeId - Employee ID
 * @param {Object} employeeData - Updated employee data
 * @param {File} photoFile - Employee photo file (optional)
 * @returns {Promise<Object>} Updated employee data
 */
export const updateEmployee = async (employeeId, employeeData, photoFile = null) => {
    try {
        const formData = new FormData();

        // Append all employee data
        Object.keys(employeeData).forEach(key => {
            if (employeeData[key] !== null && employeeData[key] !== undefined) {
                formData.append(key, employeeData[key]);
            }
        });

        // Append photo if provided
        if (photoFile) {
            formData.append('employee_photo', photoFile);
            // console.log('Photo file added to FormData:', photoFile.name, photoFile.size);
        }

        // Debug FormData contents
        // console.log('FormData entries:');
        for (let [key, value] of formData.entries()) {
            // console.log(key, value);
        }

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                // DO NOT set Content-Type for FormData - let browser set it automatically
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update employee');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        // console.error('Error updating employee:', error);
        throw error;
    }
};

/**
 * Delete employee
 * @param {string} employeeId - Employee ID
 * @returns {Promise<boolean>} Success status
 */
export const deleteEmployee = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return true;
    } catch (error) {
        // console.error('Error deleting employee:', error);
        throw error;
    }
};

// ============== PERSONAL INFORMATION ==============
export const createEmployeePersonalInfo = async (personalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-personal-info/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(personalData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create personal info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating personal info:', error);
        throw error;
    }
};

export const updateEmployeePersonalInfo = async (employeeId, personalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-personal-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(personalData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update personal info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating personal info:', error);
        throw error;
    }
};

// ============== CONTACT INFORMATION ==============
export const createEmployeeContactInfo = async (contactData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-contact-info/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(contactData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create contact info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating contact info:', error);
        throw error;
    }
};

export const updateEmployeeContactInfo = async (employeeId, contactData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-contact-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(contactData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update contact info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating contact info:', error);
        throw error;
    }
};

// ============== EDUCATIONAL INFORMATION ==============
export const createEmployeeEducationalInfo = async (educationalData, certificateFiles = {}) => {
    try {
        const formData = new FormData();

        // Append all educational data
        Object.keys(educationalData).forEach(key => {
            if (educationalData[key] !== null && educationalData[key] !== '' && educationalData[key] !== undefined) {
                formData.append(key, educationalData[key]);
            }
        });

        // Append certificate files
        Object.keys(certificateFiles).forEach(key => {
            if (certificateFiles[key]) {
                formData.append(key, certificateFiles[key]);
            }
        });

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-educational-info/create/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create educational info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating educational info:', error);
        throw error;
    }
};

export const updateEmployeeEducationalInfo = async (employeeId, educationalData, certificateFiles = {}) => {
    try {
        const formData = new FormData();

        // Append all educational data
        Object.keys(educationalData).forEach(key => {
            if (educationalData[key] !== null && educationalData[key] !== '' && educationalData[key] !== undefined) {
                formData.append(key, educationalData[key]);
            }
        });

        // Append certificate files
        Object.keys(certificateFiles).forEach(key => {
            if (certificateFiles[key]) {
                formData.append(key, certificateFiles[key]);
            }
        });

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-educational-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update educational info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating educational info:', error);
        throw error;
    }
};

// ============== WORK EXPERIENCE ==============
export const createEmployeeWorkExperience = async (workExperienceData, certificateFile = null) => {
    try {
        const formData = new FormData();

        // Append all work experience data
        Object.keys(workExperienceData).forEach(key => {
            if (workExperienceData[key] !== null && workExperienceData[key] !== '' && workExperienceData[key] !== undefined) {
                formData.append(key, workExperienceData[key]);
            }
        });

        // Append experience certificate if provided
        if (certificateFile) {
            formData.append('employee_previous_organization_experience_certificate', certificateFile);
        }

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-work-experience/create/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create work experience');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating work experience:', error);
        throw error;
    }
};

export const updateEmployeeWorkExperience = async (employeeId, workExperienceData, certificateFile = null) => {
    try {
        const formData = new FormData();

        // Append all work experience data
        Object.keys(workExperienceData).forEach(key => {
            if (workExperienceData[key] !== null && workExperienceData[key] !== '' && workExperienceData[key] !== undefined) {
                formData.append(key, workExperienceData[key]);
            }
        });

        // Append experience certificate if provided
        if (certificateFile) {
            formData.append('employee_previous_organization_experience_certificate', certificateFile);
        }

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-work-experience/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update work experience');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating work experience:', error);
        throw error;
    }
};

// ============== NATIONALITY INFORMATION ==============
export const createEmployeeNationalityInfo = async (nationalityData, documentFiles = {}) => {
    try {
        const formData = new FormData();

        // Append all nationality data
        Object.keys(nationalityData).forEach(key => {
            if (nationalityData[key] !== null && nationalityData[key] !== '' && nationalityData[key] !== undefined) {
                formData.append(key, nationalityData[key]);
            }
        });

        // Append document files
        Object.keys(documentFiles).forEach(key => {
            if (documentFiles[key]) {
                formData.append(key, documentFiles[key]);
            }
        });

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-nationality-info/create/`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create nationality info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating nationality info:', error);
        throw error;
    }
};

export const updateEmployeeNationalityInfo = async (employeeId, nationalityData, documentFiles = {}) => {
    try {
        const formData = new FormData();

        // Append all nationality data
        Object.keys(nationalityData).forEach(key => {
            if (nationalityData[key] !== null && nationalityData[key] !== '' && nationalityData[key] !== undefined) {
                formData.append(key, nationalityData[key]);
            }
        });

        // Append document files
        Object.keys(documentFiles).forEach(key => {
            if (documentFiles[key]) {
                formData.append(key, documentFiles[key]);
            }
        });

        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-nationality-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update nationality info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating nationality info:', error);
        throw error;
    }
};

// ============== BANK INFORMATION ==============
export const createEmployeeBankInfo = async (bankData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-bank-info/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(bankData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create bank info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating bank info:', error);
        throw error;
    }
};

export const updateEmployeeBankInfo = async (employeeId, bankData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-bank-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(bankData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update bank info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating bank info:', error);
        throw error;
    }
};

// ============== MEDICAL HISTORY ==============
export const createEmployeeMedicalHistory = async (medicalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-medical-history/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(medicalData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create medical history');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating medical history:', error);
        throw error;
    }
};

export const updateEmployeeMedicalHistory = async (employeeId, medicalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-medical-history/${employeeId}/update/`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(medicalData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update medical history');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating medical history:', error);
        throw error;
    }
};

// ============== POLICE CASE INFORMATION ==============
export const createEmployeePoliceCaseInfo = async (policeCaseData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-police-case-info/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(policeCaseData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create police case info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error creating police case info:', error);
        throw error;
    }
};

export const updateEmployeePoliceCaseInfo = async (employeeId, policeCaseData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-police-case-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(policeCaseData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update police case info');
        }

        return await response.json();
    } catch (error) {
        // console.error('Error updating police case info:', error);
        throw error;
    }
};

// ============== SALARY STRUCTURE MANAGEMENT ==============

/**
 * Fetch current salary structure assignment for an employee
 * @param {string} employeeId - Employee ID
 * @returns {Promise<Object|null>} Current salary structure assignment or null if not found
 */
export const getEmployeeCurrentSalaryStructure = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/fetch-current-assignment/?employee_id=${employeeId}`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            if (response.status === 404) {
                return null; // No salary structure assigned
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching employee salary structure:', error);
        return null;
    }
};

/**
 * Fetch all salary structure assignments for an employee (history)
 * @param {string} employeeId - Employee ID
 * @returns {Promise<Array>} Array of salary structure assignments
 */
export const getEmployeeSalaryStructureHistory = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/assignment-history/?employee_id=${employeeId}`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.assignments || [];
    } catch (error) {
        console.error('Error fetching salary structure history:', error);
        return [];
    }
};

/**
 * Create new salary structure assignment for an employee
 * @param {Object} assignmentData - Salary structure assignment data
 * @returns {Promise<Object>} Created assignment data
 */
export const createEmployeeSalaryStructureAssignment = async (assignmentData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(assignmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create salary structure assignment');
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating salary structure assignment:', error);
        throw error;
    }
};

/**
 * Update existing salary structure assignment
 * @param {number} assignmentId - Assignment ID
 * @param {Object} assignmentData - Updated assignment data
 * @returns {Promise<Object>} Updated assignment data
 */
export const updateEmployeeSalaryStructureAssignment = async (assignmentId, assignmentData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/${assignmentId}/update/`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(assignmentData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update salary structure assignment');
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating salary structure assignment:', error);
        throw error;
    }
};

/**
 * Delete salary structure assignment
 * @param {number} assignmentId - Assignment ID to delete
 * @returns {Promise<boolean>} Success status
 */
export const deleteEmployeeSalaryStructureAssignment = async (assignmentId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/${assignmentId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Failed to delete salary structure assignment. Status: ${response.status}`);
        }

        return true;
    } catch (error) {
        console.error('Error deleting salary structure assignment:', error);
        throw error;
    }
};

/**
 * Deactivate salary structure assignment
 * @param {number} assignmentId - Assignment ID to deactivate
 * @param {string} effectiveTo - End date for the assignment (YYYY-MM-DD)
 * @returns {Promise<Object>} Updated assignment data
 */
export const deactivateEmployeeSalaryStructureAssignment = async (assignmentId, effectiveTo) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/${assignmentId}/deactivate/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ effective_to: effectiveTo }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to deactivate salary structure assignment');
        }

        return await response.json();
    } catch (error) {
        console.error('Error deactivating salary structure assignment:', error);
        throw error;
    }
};

/**
 * Get related data for salary structure assignment (employees and structures)
 * @param {string} companyId - Optional company ID to filter data
 * @returns {Promise<Object>} Object containing employees and salary structures
 */
export const getSalaryStructureRelatedData = async (companyId = null) => {
    try {
        const queryParams = companyId ? `?company_id=${companyId}` : '';
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/employee-salary-structures/related-data/${queryParams}`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching salary structure related data:', error);
        return { employees: [], salary_structures: [] };
    }
};


/**
 * Create employee work schedule
 * @param {string} employeeId - Employee ID
 * @param {Object} scheduleData - Work schedule data
 * @returns {Promise<Object>} Created schedule data
 */
export const createEmployeeWorkSchedule = async (employeeId, scheduleData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/create/`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(scheduleData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to create work schedule');
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating work schedule:', error);
        throw error;
    }
};

/**
 * Update employee work schedule
 * @param {string} employeeId - Employee ID
 * @param {Object} scheduleData - Updated schedule data
 * @returns {Promise<Object>} Updated schedule data
 */
export const updateEmployeeWorkSchedule = async (employeeId, scheduleData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/update/`, {
            method: 'PATCH',
            headers: getAuthHeaders(),
            body: JSON.stringify(scheduleData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update work schedule');
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating work schedule:', error);
        throw error;
    }
};

/**
 * Get employee current work schedule
 * @param {string} employeeId - Employee ID
 * @returns {Promise<Object|null>} Current schedule data or null if not found
 */
export const getEmployeeCurrentWorkSchedule = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/current/`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            if (response.status === 404) {
                return null; // No schedule found
            }
            throw new Error(`Failed to fetch current work schedule: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching current work schedule:', error);
        return null;
    }
};

/**
 * Delete employee work schedule
 * @param {string} employeeId - Employee ID
 * @returns {Promise<boolean>} Success status
 */
export const deleteEmployeeWorkSchedule = async (employeeId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-work-schedule/${employeeId}/delete/`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `Failed to delete work schedule. Status: ${response.status}`);
        }

        return true;
    } catch (error) {
        console.error('Error deleting work schedule:', error);
        throw error;
    }
};

/**
 * Fetch all work shifts for dropdown
 * @returns {Promise<Array>} Array of work shift data
 */
export const getAllWorkShifts = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/workshifts/get-workshifts/`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error('Error fetching work shifts:', error);
        return [];
    }
};


// Emergency Contact API Functions
export const getEmployeeEmergencyContacts = async (employeeId) => {
    try {
        const API_TOKEN = secureTokenManager.getToken('access_token') || '';

        const response = await fetch(`${API_BASE_URL}/api/employee/employee-emergency-contacts/fetch-all/?employee_id=${employeeId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            if (response.status === 404) {
                return []; // Return empty array if no emergency contacts found
            }
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch emergency contacts');
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching emergency contacts:', error);
        throw error;
    }
};

export const createEmployeeEmergencyContact = async (employeeId, emergencyContactData) => {
    try {
        const API_TOKEN = secureTokenManager.getToken('access_token') || '';

        // Merge employee_id into the request body
        const requestBody = {
            ...emergencyContactData,
            employee_id: employeeId,
        };

        const response = await fetch(`${API_BASE_URL}/api/employee/employee-emergency-contacts/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create emergency contact');
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating emergency contact:', error);
        throw error;
    }
};


export const updateEmployeeEmergencyContact = async (contactId, emergencyContactData) => {
    try {
        const API_TOKEN = secureTokenManager.getToken('access_token') || '';

        const response = await fetch(`${API_BASE_URL}/api/employee/employee-emergency-contacts/${contactId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(emergencyContactData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update emergency contact');
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating emergency contact:', error);
        throw error;
    }
};

export const deleteEmployeeEmergencyContact = async (contactId) => {
    try {
        const API_TOKEN = secureTokenManager.getToken('access_token') || '';

        const response = await fetch(`${API_BASE_URL}/api/employee/employee-emergency-contacts/${contactId}/delete/`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete emergency contact');
        }

        return true;
    } catch (error) {
        console.error('Error deleting emergency contact:', error);
        throw error;
    }
};
/**
 * Fetch employees with server-side pagination
 * @param {Object} options - Query options
 * @param {string|number|null} options.companyId - Company ID for filtering
 * @param {number} options.page - Page number (1-based)
 * @param {number} options.pageSize - Number of rows per page
 * @returns {Promise<{results: Array, count: number, next: string|null, previous: string|null}>}
 */
export const getPaginatedEmployees = async ({ companyId = null, page = 1, pageSize = 5 } = {}) => {
    try {
        const normalizeResponse = (payload) => {
            if (Array.isArray(payload)) {
                return {
                    results: payload,
                    count: payload.length,
                    next: null,
                    previous: null,
                };
            }

            const candidates = [
                payload?.results,
                payload?.employees,
                payload?.items,
                payload?.data,
                payload?.data?.results,
                payload?.data?.employees,
                payload?.data?.items,
            ];

            const results = candidates.find(Array.isArray) || [];

            const derivedCount =
                payload?.count ??
                payload?.total ??
                payload?.total_count ??
                payload?.data?.count ??
                payload?.data?.total ??
                payload?.data?.total_count ??
                payload?.pagination?.count ??
                payload?.pagination?.total ??
                results.length;

            return {
                results,
                count: typeof derivedCount === 'number' ? derivedCount : Number(derivedCount) || 0,
                next: payload?.next || payload?.pagination?.next || payload?.data?.next || null,
                previous: payload?.previous || payload?.pagination?.previous || payload?.data?.previous || null,
            };
        };

        const pageSizeParamKeys = ['page_size', 'limit', 'per_page', 'pageSize', 'size'];

        const buildQueryParams = (companyKey, pageSizeKey) => {
            const qp = new URLSearchParams();
            if (companyId !== null && companyId !== undefined && companyId !== '') {
                qp.append(companyKey, companyId.toString());
            }
            qp.append('page', page.toString());
            qp.append(pageSizeKey, pageSize.toString());
            return qp;
        };

        const endpoints = [];
        for (const sizeKey of pageSizeParamKeys) {
            const queryParamsPrimary = buildQueryParams('company_id', sizeKey);
            const queryParamsSecondary = buildQueryParams('company_uuid', sizeKey);

            endpoints.push(`${API_BASE_URL}/api/employee/employees/fetch-all-employees?${queryParamsPrimary.toString()}`);
            endpoints.push(`${API_BASE_URL}/api/employee/employees/fetch-all-employees?${queryParamsSecondary.toString()}`);
        }

        let lastError = null;
        let fallbackData = null;

        for (const endpoint of endpoints) {
            try {
                const response = await fetch(endpoint, {
                    method: 'GET',
                    headers: getAuthHeaders(),
                    credentials: 'include',
                });

                if (!response.ok) {
                    lastError = new Error(`HTTP error! status: ${response.status}`);
                    continue;
                }

                const data = await response.json();
                const normalizedData = normalizeResponse(data);
                const boundedData = normalizedData.results.length > pageSize
                    ? {
                        ...normalizedData,
                        results: normalizedData.results.slice(0, pageSize),
                    }
                    : normalizedData;

                if (normalizedData.results.length <= pageSize) {
                    return normalizedData;
                }

                if (!fallbackData) {
                    fallbackData = boundedData;
                }
            } catch (requestError) {
                lastError = requestError;
            }
        }

        if (fallbackData) {
            return fallbackData;
        }

        throw lastError || new Error('Failed to fetch paginated employees');
    } catch (error) {
        console.error('Error fetching paginated employees:', error);
        return {
            results: [],
            count: 0,
            next: null,
            previous: null,
        };
    }
};
