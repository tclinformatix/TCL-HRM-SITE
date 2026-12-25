// utils/profileApi.js
import { http } from '@/utils/httpClient';

export const profileAPI = {
    // Get full user profile details from common properties
    async getMyProfile() {
        return http.get('/api/system_manager/common-properties/my-profile/');
    },

    // Alias / backward compatibility
    async getUserDetails() {
        return this.getMyProfile();
    },

    // Update profile picture
    async updateProfilePicture(file) {
        const formData = new FormData();
        formData.append('picture', file);

        try {
            return await http.patch('/api/system_manager/common-properties/my-profile/picture/', formData);
        } catch (err) {
            try {
                const parsed = JSON.parse(err.message);
                const msg =
                    (Array.isArray(parsed.picture) ? parsed.picture[0] : parsed.picture) ||
                    parsed.error ||
                    parsed.detail ||
                    parsed.message;
                if (msg) throw new Error(msg);
            } catch (parseErr) {
                if (parseErr !== err && parseErr instanceof Error && !/JSON/i.test(parseErr.message)) {
                    throw parseErr;
                }
            }
            throw err;
        }
    },

    // Get department details
    async getDepartmentDetails(departmentId) {
        return http.get(`/api/business_company/company-department/${departmentId}/fetch-department/`);
    },

    // Get designation details
    async getDesignationDetails(designationId) {
        return http.get(`/api/business_company/company-designation/${designationId}/fetch-designation/`);
    },

    // Get location details
    async getLocationDetails(locationId) {
        return http.get(`/api/business_company/company-location/${locationId}/fetch-location/`);
    },

    // Update user profile
    async updateProfile(profileData) {
        const formData = new FormData();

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
        if (profileData.employee_profile_picture) {
            formData.append('employee_profile_picture', profileData.employee_profile_picture);
        }

        return http.post('/api/auth/update-profile/', formData);
    },

    // Change password
    async changePassword(currentPassword, newPassword, confirmPassword) {
        return http.post('/api/auth/change-password/', {
            current_password: currentPassword,
            new_password: newPassword,
            confirm_new_password: confirmPassword,
        });
    },
};

export default profileAPI;
