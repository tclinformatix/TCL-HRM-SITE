// utils/profileApi.js
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const getAuthHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

export const profileAPI = {
    // Get full user profile details from common properties
    async getMyProfile() {
        try {
            const response = await fetch(`${BaseURL}/api/system_manager/common-properties/my-profile/`, {
                headers: getAuthHeaders(),
            });

            if (response.ok) {
                return await response.json();
            }
            throw new Error('Failed to fetch profile details');
        } catch (error) {
            throw error;
        }
    },

    // Alias / backward compatibility
    async getUserDetails() {
        return this.getMyProfile();
    },

    // Update profile picture
    async updateProfilePicture(file) {
        try {
            const formData = new FormData();
            formData.append('picture', file);

            const token = secureTokenManager.getToken('access_token');
            const headers = {};
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(
                `${BaseURL}/api/system_manager/common-properties/my-profile/picture/`,
                {
                    method: 'PATCH',
                    headers,
                    body: formData,
                }
            );

            if (response.ok) {
                return await response.json();
            }

            const errorData = await response.json().catch(() => ({}));
            const errorMessage =
                (Array.isArray(errorData.picture) ? errorData.picture[0] : errorData.picture) ||
                errorData.error ||
                errorData.detail ||
                errorData.message ||
                'Failed to update profile picture';
            throw new Error(errorMessage);
        } catch (error) {
            throw error;
        }
    },

    // Get department details
    async getDepartmentDetails(departmentId) {
        try {
            const response = await fetch(
                `${BaseURL}/api/business_company/company-department/${departmentId}/fetch-department/`,
                {
                    headers: getAuthHeaders(),
                }
            );

            if (response.ok) {
                return await response.json();
            }
            throw new Error('Failed to fetch department details');
        } catch (error) {
            // console.error('Error fetching department details:', error);
            throw error;
        }
    },

    // Get designation details
    async getDesignationDetails(designationId) {
        try {
            const response = await fetch(
                `${BaseURL}/api/business_company/company-designation/${designationId}/fetch-designation/`,
                {
                    headers: getAuthHeaders(),
                }
            );

            if (response.ok) {
                return await response.json();
            }
            throw new Error('Failed to fetch designation details');
        } catch (error) {
            // console.error('Error fetching designation details:', error);
            throw error;
        }
    },

    // Get location details
    async getLocationDetails(locationId) {
        try {
            const response = await fetch(
                `${BaseURL}/api/business_company/company-location/${locationId}/fetch-location/`,
                {
                    headers: getAuthHeaders(),
                }
            );

            if (response.ok) {
                return await response.json();
            }
            throw new Error('Failed to fetch location details');
        } catch (error) {
            // console.error('Error fetching location details:', error);
            throw error;
        }
    },

    // Update user profile
    async updateProfile(profileData) {
        try {
            const formData = new FormData();

            // Add text fields
            if (profileData.employee_id) {
                formData.append('employee_id', profileData.employee_id);
            }
            if (profileData.employee_first_name) {
                formData.append('employee_first_name', profileData.employee_first_name);
            }
            if (profileData.employee_middle_name) {
                formData.append('employee_middle_name', profileData.employee_middle_name);
            }
            if (profileData.employee_last_name) {
                formData.append('employee_last_name', profileData.employee_last_name);
            }

            // Add file if provided
            if (profileData.employee_profile_picture) {
                formData.append('employee_profile_picture', profileData.employee_profile_picture);
            }

            const response = await fetch(
                `${BaseURL}/api/auth/update-profile/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${secureTokenManager.getToken('access_token')}`,
                        // Don't set Content-Type for FormData - let browser set it with boundary
                    },
                    body: formData,
                }
            );

            if (response.ok) {
                return await response.json();
            }

            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update profile');
        } catch (error) {
            // console.error('Error updating profile:', error);
            throw error;
        }
    },

    // Change password
    async changePassword(currentPassword, newPassword, confirmPassword) {
        try {
            const response = await fetch(
                `${BaseURL}/api/auth/change-password/`,
                {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({
                        current_password: currentPassword,
                        new_password: newPassword,
                        confirm_new_password: confirmPassword,
                    }),
                }
            );

            if (response.ok) {
                return await response.json();
            }

            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to change password');
        } catch (error) {
            // console.error('Error changing password:', error);
            throw error;
        }
    },
};

export default profileAPI;