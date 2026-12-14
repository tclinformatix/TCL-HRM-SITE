// hooks/useProfileDetails.js
import { useState, useEffect, useCallback, useRef } from 'react';
import profileAPI from '@/utils/profileApi';
import { showToast } from '@/utils/toast';

let activeDispatchSource = null;

export const useProfileDetails = () => {
    const instanceIdRef = useRef(Symbol('useProfileDetails'));
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchProfile = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await profileAPI.getMyProfile();
            setProfile(data);
            return true;
        } catch (err) {
            setError(err.message || 'Failed to load profile details');
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    useEffect(() => {
        const handleProfileUpdated = () => {
            if (activeDispatchSource === instanceIdRef.current) return;
            fetchProfile();
        };
        if (typeof window !== 'undefined') {
            window.addEventListener('profile-updated', handleProfileUpdated);
            return () => {
                window.removeEventListener('profile-updated', handleProfileUpdated);
            };
        }
    }, [fetchProfile]);

    const broadcastProfileUpdated = useCallback((updatedData, { skipSelf = true } = {}) => {
        if (typeof window === 'undefined') return;
        activeDispatchSource = skipSelf ? instanceIdRef.current : null;
        try {
            window.dispatchEvent(new CustomEvent('profile-updated', { detail: updatedData }));
        } finally {
            activeDispatchSource = null;
        }
    }, []);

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
            const refreshed = await fetchProfile();
            broadcastProfileUpdated(updatedData, { skipSelf: refreshed });
            return updatedData;
        } catch (err) {
            throw err;
        }
    }, [fetchProfile, broadcastProfileUpdated]);

    const updateProfile = useCallback(async (profileData) => {
        try {
            const updatedData = await profileAPI.updateProfile(profileData);
            const refreshed = await fetchProfile();
            broadcastProfileUpdated(updatedData, { skipSelf: refreshed });
            return updatedData;
        } catch (err) {
            throw err;
        }
    }, [fetchProfile, broadcastProfileUpdated]);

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