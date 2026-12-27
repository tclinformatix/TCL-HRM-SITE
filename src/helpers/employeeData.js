// helpers/employeeData.js

import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = BaseURL

/**
 * Update employee with file upload support
 * @param {string} employeeId - Employee ID
 * @param {Object} employeeData - Updated employee data
 * @param {File} photoFile - Employee photo file (optional)
 * @returns {Promise<Object>} Updated employee data
 */
export const updateEmployee = async (employeeId, employeeData, photoFile = null) => {
  try {
    const token = secureTokenManager.getToken('access_token')
    let response

    if (photoFile) {
      const formData = new FormData()
      Object.keys(employeeData).forEach((key) => {
        if (employeeData[key] !== null && employeeData[key] !== undefined) {
          formData.append(key, employeeData[key])
        }
      })
      formData.append('employee_photo', photoFile)

      response = await fetch(`${API_BASE_URL}/api/employee/employee/${employeeId}/update/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })
    } else {
      response = await fetch(`${API_BASE_URL}/api/employee/employee/${employeeId}/update/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(employeeData),
      })
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || errorData.detail || errorData.message || 'Failed to update employee')
    }

    const data = await response.json()
    return data
  } catch (error) {
    // console.error('Error updating employee:', error);
    throw error
  }
}
