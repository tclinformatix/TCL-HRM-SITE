// hooks/useProfileDetails.js
import { useState, useEffect, useCallback } from 'react';
import profileAPI from '@/utils/profileApi';

export const useProfileDetails = () => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchProfile = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await profileAPI.getMyProfile();
            setProfile(data);
        } catch (err) {
            setError(err.message || 'Failed to load profile details');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    const updateProfile = useCallback(async (profileData) => {
        try {
            const updatedData = await profileAPI.updateProfile(profileData);
            await fetchProfile();
            return updatedData;
        } catch (err) {
            throw err;
        }
    }, [fetchProfile]);

    const changePassword = useCallback(async (currentPassword, newPassword, confirmPassword) => {
        try {
            const result = await profileAPI.changePassword(currentPassword, newPassword, confirmPassword);
            return result;
        } catch (err) {
            throw err;
        }
    }, []);

    return {
        profile,
        userData: profile,
        loading,
        error,
        hasError: !!error,
        refetch: fetchProfile,
        updateProfile,
        changePassword,
    };
};

export default useProfileDetails;