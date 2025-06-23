'use client';

import { useEffect, useState } from 'react';
import { initializeMenuAPI } from '@/utils/menuApiService';

const MenuAPIInitializer = ({ children, onError = null }) => {
    const [initialized, setInitialized] = useState(false);
    const [error, setError] = useState(null);
    const [retryCount, setRetryCount] = useState(0);

    const initialize = async () => {
        try {
            console.log('🚀 Initializing menu API...');
            const success = await initializeMenuAPI();

            if (success) {
                console.log('✅ Menu API Status: Ready');
                setInitialized(true);
                setError(null);
            } else {
                throw new Error('Menu API initialization returned false');
            }
        } catch (error) {
            console.error('❌ Menu API initialization failed:', error);
            setError(error.message);

            if (onError) {
                onError(error);
            }

            // Auto-retry up to 3 times
            if (retryCount < 3) {
                console.log('🔄 Retrying menu API initialization...');
                setTimeout(() => {
                    setRetryCount(prev => prev + 1);
                }, 1000 * (retryCount + 1)); // Exponential backoff
            }
        }
    };

    useEffect(() => {
        initialize();
    }, [retryCount]);

    if (error && retryCount >= 3) {
        console.warn('⚠️ Menu API initialization failed after 3 attempts, proceeding anyway...');
        // Proceed with rendering even if initialization fails
        return children;
    }

    if (!initialized && !error) {
        return null; // or a loading component if you prefer
    }

    return children;
};

export default MenuAPIInitializer;