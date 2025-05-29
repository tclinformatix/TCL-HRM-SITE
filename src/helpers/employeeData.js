// helpers/employeeData.js

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
const token = localStorage.getItem('access_token') || '';

/**
 * Fetch all employees from the API
 * @returns {Promise<Array>} Array of employee data
 */
export const getAllEmployees = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                // Add authentication headers if needed
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching employees:', error);
        // Return empty array or mock data for development
        return getMockEmployeeData();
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
            headers: {
                'Content-Type': 'application/json',
                // Add authentication headers if needed
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching employee:', error);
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
            headers: {
                'Content-Type': 'application/json',
                // Add authentication headers if needed
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching employee details:', error);
        // Return mock detailed data for development
        return getMockEmployeeDetailData(employeeId);
    }
};

/**
 * Create new employee
 * @param {Object} employeeData - Employee data to create
 * @returns {Promise<Object>} Created employee data
 */
export const createEmployee = async (employeeData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // Add authentication headers if needed
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(employeeData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error creating employee:', error);
        throw error;
    }
};

/**
 * Update employee
 * @param {string} employeeId - Employee ID
 * @param {Object} employeeData - Updated employee data
 * @returns {Promise<Object>} Updated employee data
 */
export const updateEmployee = async (employeeId, employeeData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employees/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                // Add authentication headers if needed
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(employeeData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error updating employee:', error);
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
            headers: {
                'Content-Type': 'application/json',
                // Add authentication headers if needed
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return true;
    } catch (error) {
        console.error('Error deleting employee:', error);
        throw error;
    }
};

// Add these functions to your existing employeeData.js file:

// ============== PERSONAL INFORMATION ==============
export const createEmployeePersonalInfo = async (personalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-personal-info/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(personalData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating personal info:', error);
        throw error;
    }
};

export const updateEmployeePersonalInfo = async (employeeId, personalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-personal-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(personalData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating personal info:', error);
        throw error;
    }
};

// ============== CONTACT INFORMATION ==============
export const createEmployeeContactInfo = async (contactData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-contact-info/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(contactData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating contact info:', error);
        throw error;
    }
};

export const updateEmployeeContactInfo = async (employeeId, contactData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-contact-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(contactData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating contact info:', error);
        throw error;
    }
};

// ============== EDUCATIONAL INFORMATION ==============
export const createEmployeeEducationalInfo = async (educationalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-educational-info/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(educationalData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating educational info:', error);
        throw error;
    }
};

export const updateEmployeeEducationalInfo = async (employeeId, educationalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-educational-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(educationalData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating educational info:', error);
        throw error;
    }
};

// ============== NATIONALITY INFORMATION ==============
export const createEmployeeNationalityInfo = async (nationalityData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-nationality-info/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(nationalityData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating nationality info:', error);
        throw error;
    }
};

export const updateEmployeeNationalityInfo = async (employeeId, nationalityData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-nationality-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(nationalityData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating nationality info:', error);
        throw error;
    }
};

// ============== BANK INFORMATION ==============
export const createEmployeeBankInfo = async (bankData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-bank-info/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(bankData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating bank info:', error);
        throw error;
    }
};

export const updateEmployeeBankInfo = async (employeeId, bankData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-bank-info/${employeeId}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(bankData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating bank info:', error);
        throw error;
    }
};

// ============== MEDICAL HISTORY ==============
export const createEmployeeMedicalHistory = async (medicalData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-medical-history/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(medicalData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating medical history:', error);
        throw error;
    }
};

// ============== POLICE CASE INFORMATION ==============
export const createEmployeePoliceCaseInfo = async (policeCaseData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee-police-case-info/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(policeCaseData),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating police case info:', error);
        throw error;
    }
};

/**
 * Mock employee data for development/testing
 * @returns {Array} Mock employee data
 */
// const getMockEmployeeData = () => {
//     return [
//         {
//             employee_id: "EMP001",
//             employee_full_name: "John Michael Smith",
//             employee_first_name: "John",
//             employee_middle_name: "Michael",
//             employee_last_name: "Smith",
//             employee_company_name: "TechCorp Solutions",
//             employee_department_name: "Software Development",
//             employee_designation_name: "Senior Developer",
//             employee_status: "Active",
//             employee_photo: "/images/employees/emp001.jpg",
//             employee_hiring_date: "2023-01-15",
//             employee_joining_date: "2023-02-01",
//             contact_information: {
//                 employee_personal_contact_no: "+1234567890",
//                 employee_personal_email: "john.smith@email.com"
//             }
//         },
//         {
//             employee_id: "EMP002",
//             employee_full_name: "Sarah Johnson",
//             employee_first_name: "Sarah",
//             employee_last_name: "Johnson",
//             employee_company_name: "TechCorp Solutions",
//             employee_department_name: "Human Resources",
//             employee_designation_name: "HR Manager",
//             employee_status: "Active",
//             employee_photo: null,
//             employee_hiring_date: "2022-08-10",
//             employee_joining_date: "2022-09-01",
//             contact_information: {
//                 employee_personal_contact_no: "+1234567891",
//                 employee_personal_email: "sarah.johnson@email.com"
//             }
//         },
//         {
//             employee_id: "EMP003",
//             employee_full_name: "David Brown",
//             employee_first_name: "David",
//             employee_last_name: "Brown",
//             employee_company_name: "TechCorp Solutions",
//             employee_department_name: "Marketing",
//             employee_designation_name: "Marketing Executive",
//             employee_status: "On Leave",
//             employee_photo: "/images/employees/emp003.jpg",
//             employee_hiring_date: "2023-03-20",
//             employee_joining_date: "2023-04-01",
//             contact_information: {
//                 employee_personal_contact_no: "+1234567892",
//                 employee_personal_email: "david.brown@email.com"
//             }
//         },
//         {
//             employee_id: "EMP004",
//             employee_full_name: "Lisa Anderson",
//             employee_first_name: "Lisa",
//             employee_last_name: "Anderson",
//             employee_company_name: "TechCorp Solutions",
//             employee_department_name: "Finance",
//             employee_designation_name: "Financial Analyst",
//             employee_status: "Inactive",
//             employee_photo: null,
//             employee_hiring_date: "2021-11-05",
//             employee_joining_date: "2021-12-01",
//             contact_information: {
//                 employee_personal_contact_no: "+1234567893",
//                 employee_personal_email: "lisa.anderson@email.com"
//             }
//         }
//     ];
// };

// /**
//  * Mock detailed employee data for development/testing
//  * @param {string} employeeId - Employee ID
//  * @returns {Object} Mock detailed employee data
//  */
// const getMockEmployeeDetailData = (employeeId) => {
//     return {
//         // Basic Information
//         employee_id: employeeId || "EMP001",
//         employee_full_name: "John Michael Smith",
//         employee_first_name: "John",
//         employee_middle_name: "Michael",
//         employee_last_name: "Smith",
//         employee_company_name: "TechCorp Solutions",
//         employee_department_name: "Software Development",
//         employee_designation_name: "Senior Developer",
//         employee_status: "Active",
//         employee_photo: "/images/employees/emp001.jpg",
//         employee_hiring_date: "2023-01-15",
//         employee_joining_date: "2023-02-01",
//         employee_termination_date: null,

//         // Personal Information
//         personal_information: {
//             employee_gender: "male",
//             employee_fathers_name: "Robert Smith",
//             employee_mothers_name: "Mary Smith",
//             employee_marital_status: "Married",
//             employee_spouse_name: "Jane Smith",
//             employee_blood_group: "A+",
//             employee_date_of_birth: "1990-05-15"
//         },

//         // Contact Information
//         contact_information: {
//             employee_personal_contact_no: "+1234567890",
//             employee_alternative_contact_no: "+1234567891",
//             employee_office_contact_no: "+1234567892",
//             employee_personal_email: "john.smith@email.com",
//             employee_office_email: "john.smith@techcorp.com",
//             employee_present_address: "123 Main Street, Downtown, City, State 12345",
//             employee_permanent_address: "456 Oak Avenue, Hometown, State 67890"
//         },

//         // Educational Information
//         educational_information: {
//             employee_highest_achieved_degree: "Bachelor",
//             employee_highest_achieving_institution_name: "State University",
//             employee_ssc_certificate: "/documents/ssc_cert.pdf",
//             employee_hsc_certificate: "/documents/hsc_cert.pdf",
//             employee_bachelor_certificate: "/documents/bachelor_cert.pdf",
//             employee_master_certificate: null,
//             employee_phd_certificate: null
//         },

//         // Work Experience
//         work_experience: {
//             Employee_Previous_Organization_Name: "Previous Tech Company",
//             employee_previous_organization_designation: "Junior Developer",
//             employee_previous_organization_joining_date: "2021-06-01",
//             employee_previous_organization_leaving_date: "2022-12-31",
//             employee_previous_organization_experience_certificate: "/documents/experience_cert.pdf"
//         },

//         // Nationality Information
//         nationality_information: {
//             employee_nationality: "American",
//             employee_national_id: "123456789",
//             employee_national_id_scanned_copy: "/documents/national_id.pdf",
//             employee_passport_number: "A12345678",
//             employee_passport_scanned_copy: "/documents/passport.pdf",
//             employe_ssn: "123-45-6789",
//             employee_other_nationality_document: null
//         },

//         // Medical History
//         medical_history: {
//             asthma_history: false,
//             diabetes_history: false,
//             heart_disease_history: false,
//             epilepsy_history: false,
//             kidney_disease_history: false,
//             blood_pressure_history: false,
//             allergy_history: "No known allergies"
//         },

//         // Police Case Information
//         police_case_information: {
//             police_case_history: false,
//             police_case_description: null
//         },

//         // Bank Information
//         bank_information: {
//             bank_name: "First National Bank",
//             branch_name: "Downtown Branch",
//             bank_address: "789 Bank Street, Financial District, City, State 12345",
//             account_holder_name: "John Michael Smith",
//             account_number: "1234567890123456",
//             account_type: "Salary"
//         }
//     };
// };