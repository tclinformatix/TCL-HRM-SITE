// hooks/useProfileDetails.js
import { useState, useEffect, useCallback } from 'react';
import profileAPI from '@/utils/profileApi';
import { useUnifiedUserSimple } from '@/hooks/useUnifiedUserSimple';

export const useProfileDetails = () => {
    const { data: userData, loading: userLoading, error: userError } = useUnifiedUserSimple();

    const [departmentDetails, setDepartmentDetails] = useState(null);
    const [designationDetails, setDesignationDetails] = useState(null);
    const [appointmentLocationDetails, setAppointmentLocationDetails] = useState(null);
    const [workingLocationDetails, setWorkingLocationDetails] = useState(null);

    const [departmentLoading, setDepartmentLoading] = useState(false);
    const [designationLoading, setDesignationLoading] = useState(false);
    const [appointmentLocationLoading, setAppointmentLocationLoading] = useState(false);
    const [workingLocationLoading, setWorkingLocationLoading] = useState(false);

    const [departmentError, setDepartmentError] = useState(null);
    const [designationError, setDesignationError] = useState(null);
    const [appointmentLocationError, setAppointmentLocationError] = useState(null);
    const [workingLocationError, setWorkingLocationError] = useState(null);

    // Fetch department details
    const fetchDepartmentDetails = useCallback(async (departmentId) => {
        if (!departmentId) return;

        setDepartmentLoading(true);
        setDepartmentError(null);

        try {
            const details = await profileAPI.getDepartmentDetails(departmentId);
            setDepartmentDetails(details);
        } catch (error) {
            setDepartmentError(error.message);
        } finally {
            setDepartmentLoading(false);
        }
    }, []);

    // Fetch designation details
    const fetchDesignationDetails = useCallback(async (designationId) => {
        if (!designationId) return;

        setDesignationLoading(true);
        setDesignationError(null);

        try {
            const details = await profileAPI.getDesignationDetails(designationId);
            setDesignationDetails(details);
        } catch (error) {
            setDesignationError(error.message);
        } finally {
            setDesignationLoading(false);
        }
    }, []);

    // Fetch appointment location details
    const fetchAppointmentLocationDetails = useCallback(async (locationId) => {
        if (!locationId) return;

        setAppointmentLocationLoading(true);
        setAppointmentLocationError(null);

        try {
            const details = await profileAPI.getLocationDetails(locationId);
            setAppointmentLocationDetails(details);
        } catch (error) {
            setAppointmentLocationError(error.message);
        } finally {
            setAppointmentLocationLoading(false);
        }
    }, []);

    // Fetch working location details
    const fetchWorkingLocationDetails = useCallback(async (locationId) => {
        if (!locationId) return;

        setWorkingLocationLoading(true);
        setWorkingLocationError(null);

        try {
            const details = await profileAPI.getLocationDetails(locationId);
            setWorkingLocationDetails(details);
        } catch (error) {
            setWorkingLocationError(error.message);
        } finally {
            setWorkingLocationLoading(false);
        }
    }, []);

    // Effect to fetch details when user data is available
    useEffect(() => {
        if (userData && !userLoading) {
            // Fetch department details
            if (userData.employee_department) {
                fetchDepartmentDetails(userData.employee_department);
            }

            // Fetch designation details
            if (userData.employee_designation && userData.employee_designation.id) {
                fetchDesignationDetails(userData.employee_designation.id);
            }

            // Fetch appointment location details
            if (userData.employee_appointment_location) {
                fetchAppointmentLocationDetails(userData.employee_appointment_location);
            }

            // Fetch working location details
            if (userData.employee_working_location) {
                fetchWorkingLocationDetails(userData.employee_working_location);
            }
        }
    }, [userData, userLoading, fetchDepartmentDetails, fetchDesignationDetails, fetchAppointmentLocationDetails, fetchWorkingLocationDetails]);

    // Update profile function
    const updateProfile = useCallback(async (profileData) => {
        try {
            const updatedData = await profileAPI.updateProfile(profileData);
            // Trigger a refresh of user data
            return updatedData;
        } catch (error) {
            throw error;
        }
    }, []);

    // Change password function
    const changePassword = useCallback(async (currentPassword, newPassword, confirmPassword) => {
        try {
            const result = await profileAPI.changePassword(currentPassword, newPassword, confirmPassword);
            return result;
        } catch (error) {
            throw error;
        }
    }, []);

    const loading = userLoading || departmentLoading || designationLoading ||
        appointmentLocationLoading || workingLocationLoading;

    const hasError = userError || departmentError || designationError ||
        appointmentLocationError || workingLocationError;

    return {
        // User data
        userData,
        userLoading,
        userError,

        // Department
        departmentDetails,
        departmentLoading,
        departmentError,

        // Designation
        designationDetails,
        designationLoading,
        designationError,

        // Locations
        appointmentLocationDetails,
        appointmentLocationLoading,
        appointmentLocationError,

        workingLocationDetails,
        workingLocationLoading,
        workingLocationError,

        // Overall status
        loading,
        hasError,

        // Actions
        updateProfile,
        changePassword,

        // Refresh functions
        refetchDepartment: () => userData?.employee_department && fetchDepartmentDetails(userData.employee_department),
        refetchDesignation: () => userData?.employee_designation?.id && fetchDesignationDetails(userData.employee_designation.id),
        refetchAppointmentLocation: () => userData?.employee_appointment_location && fetchAppointmentLocationDetails(userData.employee_appointment_location),
        refetchWorkingLocation: () => userData?.employee_working_location && fetchWorkingLocationDetails(userData.employee_working_location),
    };
};