// hooks/useProfileDetails.js
import { useState, useEffect, useCallback } from 'react';
import profileAPI from '@/utils/profileApi';
import { showToast } from '@/utils/toast';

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

    useEffect(() => {
        const handleProfileUpdated = () => {
            fetchProfile();
        };
        if (typeof window !== 'undefined') {
            window.addEventListener('profile-updated', handleProfileUpdated);
            return () => {
                window.removeEventListener('profile-updated', handleProfileUpdated);
            };
        }
    }, [fetchProfile]);

    const updateProfilePicture = useCallback(async (file) => {
        try {
            const updatedData = await profileAPI.updateProfilePicture(file);
            // Calling specific toast immediately cancels the generic "Updated successfully" interceptor toast
            showToast('Profile picture updated successfully', 'success');
            if (updatedData && typeof updatedData === 'object') {
                setProfile(prev => {
                    if (!prev) return updatedData;
                    return {
                        ...prev,
                        ...updatedData,
                        picture: updatedData.picture || prev.picture,
                    };
                });
            }
            await fetchProfile();
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('profile-updated', { detail: updatedData }));
            }
            return updatedData;
        } catch (err) {
            throw err;
        }
    }, [fetchProfile]);

    const updateProfile = useCallback(async (profileData) => {
        try {
            const updatedData = await profileAPI.updateProfile(profileData);
            await fetchProfile();
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('profile-updated', { detail: updatedData }));
            }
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
        updateProfilePicture,
        changePassword,
    };
};

export default useProfileDetails;