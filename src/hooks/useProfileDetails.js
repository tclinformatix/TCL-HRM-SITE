// hooks/useProfileDetails.js
import { useState, useEffect, useCallback, useMemo } from 'react';
import profileAPI from '@/utils/profileApi';
import { useBranding } from '@/context/BrandingContext';

export const useProfileDetails = () => {
    const { user: brandingUser, loading: brandingLoading, error: brandingError } = useBranding();
    
    const [detailedUserData, setDetailedUserData] = useState(null);
    const [detailedUserLoading, setDetailedUserLoading] = useState(false);
    const [detailedUserError, setDetailedUserError] = useState(null);

    // Map branding user to the format expected by this hook, 
    // Merge Branding (Shell) data with Detailed (Lazy) data
    const userData = useMemo(() => {
        if (!detailedUserData && !brandingUser) return null;

        // Capitalize gender if present
        const rawGender = detailedUserData?.employee_gender || '';
        const formattedGender = rawGender ? rawGender.charAt(0).toUpperCase() + rawGender.slice(1) : '';

        return {
            // Base: all detailed user data
            ...detailedUserData,
            // Formatted fields
            employee_gender: formattedGender,
            // Priority Mapping: Detailed > Branding
            employee_id: detailedUserData?.employee_id || brandingUser?.employee_id || '',
            employee_full_name: detailedUserData?.employee_full_name || brandingUser?.full_name || '',
            employee_photo: detailedUserData?.employee_photo || brandingUser?.profile_photo_url || '',
            // Company branding info (from shell context)
            employee_company_details: brandingUser?.company || null,
            
            // Existing mappings for legacy compatibility
            employee_department: detailedUserData?.employee_department || brandingUser?.department_id,
            employee_designation: typeof detailedUserData?.employee_designation === 'object' 
                ? detailedUserData.employee_designation 
                : {
 id: detailedUserData?.designation_id || brandingUser?.designation_id,
title: detailedUserData?.designation || brandingUser?.designation 
},
            employee_appointment_location: detailedUserData?.employee_appointment_location || brandingUser?.appointment_location_id,
            employee_working_location: detailedUserData?.employee_working_location || brandingUser?.working_location_id,
        };
    }, [detailedUserData, brandingUser]);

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

    // Fetch full user details (only on this hook's mount)
    useEffect(() => {
        const fetchFullDetails = async () => {
            setDetailedUserLoading(true);
            try {
                const responseData = await profileAPI.getUserDetails();
                // Extract from the new 'user_information' wrapper
                const data = responseData?.user_information || responseData;
                setDetailedUserData(data);
            } catch (err) {
                setDetailedUserError(err.message);
            } finally {
                setDetailedUserLoading(false);
            }
        };

        fetchFullDetails();
    }, []);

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

    // Effect to fetch sub-details when user data is available
    useEffect(() => {
        // Use branding data to trigger sub-fetches immediately if available,
        // or wait for detailedUserData
        const activeUser = detailedUserData || brandingUser;
        if (activeUser) {
            const deptId = activeUser.department_id || activeUser.employee_department;
            const desgId = activeUser.designation_id || activeUser.employee_designation?.id;
            const apptLocId = activeUser.appointment_location_id || activeUser.employee_appointment_location;
            const workLocId = activeUser.working_location_id || activeUser.employee_working_location;

            if (deptId) fetchDepartmentDetails(deptId);
            if (desgId) fetchDesignationDetails(desgId);
            if (apptLocId) fetchAppointmentLocationDetails(apptLocId);
            if (workLocId) fetchWorkingLocationDetails(workLocId);
        }
    }, [brandingUser, detailedUserData, fetchDepartmentDetails, fetchDesignationDetails, fetchAppointmentLocationDetails, fetchWorkingLocationDetails]);

    // Update profile function
    const updateProfile = useCallback(async (profileData) => {
        try {
            const updatedData = await profileAPI.updateProfile(profileData);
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

    const loading = brandingLoading || detailedUserLoading || departmentLoading || designationLoading ||
        appointmentLocationLoading || workingLocationLoading;

    const userLoading = brandingLoading || detailedUserLoading;
    const userError = brandingError || detailedUserError;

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
        refetchDepartment: () => (userData?.department_id || userData?.employee_department) && fetchDepartmentDetails(userData.department_id || userData.employee_department),
        refetchDesignation: () => (userData?.designation_id || userData?.employee_designation?.id) && fetchDesignationDetails(userData.designation_id || userData.employee_designation.id),
        refetchAppointmentLocation: () => (userData?.appointment_location_id || userData?.employee_appointment_location) && fetchAppointmentLocationDetails(userData.appointment_location_id || userData.employee_appointment_location),
        refetchWorkingLocation: () => (userData?.working_location_id || userData?.employee_working_location) && fetchWorkingLocationDetails(userData.working_location_id || userData.employee_working_location),
    };
};