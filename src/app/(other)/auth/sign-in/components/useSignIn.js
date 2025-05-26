'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNotificationContext } from '@/context/useNotificationContext';
import { apiEndpoints, authUtils } from '@/utils/api';

const useSignIn = () => {
  const [loading, setLoading] = useState(false);
  const { push } = useRouter();
  const { showNotification } = useNotificationContext();
  const [redirectTo, setRedirectTo] = useState('/dashboards/analytics');

  // Get redirectTo parameter from URL
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const redirectParam = urlParams.get('redirectTo');
      if (redirectParam) {
        setRedirectTo(decodeURIComponent(redirectParam));
      }
    }
  }, []);

  const loginFormSchema = yup.object({
    identifier: yup
      .string()
      .required('Please enter your Employee ID or Email')
      .min(1, 'Employee ID or Email is required'),
    password: yup
      .string()
      .required('Please enter your password')
      .min(1, 'Password is required')
  });

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors }
  } = useForm({
    resolver: yupResolver(loginFormSchema),
    defaultValues: {
      identifier: '',
      password: ''
    }
  });

  const login = handleSubmit(async (values) => {
    setLoading(true);

    try {
      const response = await fetch(apiEndpoints.auth.login, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          identifier: values.identifier,
          password: values.password
        }),
      });

      const result = await response.json();

      if (response.ok) {
        // Successful login (200)
        // Store JWT tokens
        localStorage.setItem('access_token', result.access);
        localStorage.setItem('refresh_token', result.refresh);

        // Clear any pending verification
        localStorage.removeItem('pending_user_id');

        // Show success notification
        showNotification({
          message: 'Successfully logged in. Redirecting....',
          variant: 'success'
        });

        // Redirect to dashboard or intended page
        setTimeout(() => {
          push(redirectTo);
        }, 1000);

      } else if (response.status === 401) {
        // Handle different 401 scenarios
        if (result.error === 'Email not verified') {
          // User needs email verification
          localStorage.setItem('pending_user_id', result.user_id);

          showNotification({
            message: result.message || 'Please verify your email. A new verification code has been sent.',
            variant: 'warning'
          });

          // Redirect to email verification page
          setTimeout(() => {
            push('/auth/verify-email');
          }, 2000);

        } else if (result.error === 'Invalid credentials') {
          // Invalid password
          setError('password', {
            type: 'server',
            message: 'Invalid password'
          });

          showNotification({
            message: 'Invalid credentials. Please check your password.',
            variant: 'danger'
          });

        } else {
          // Other 401 errors
          showNotification({
            message: result.error || 'Authentication failed',
            variant: 'danger'
          });
        }

      } else if (response.status === 404) {
        // User not found
        const isEmailIdentifier = values.identifier.includes('@');
        const errorMessage = isEmailIdentifier
          ? 'No account found with this email address'
          : 'No account found with this Employee ID';

        setError('identifier', {
          type: 'server',
          message: errorMessage
        });

        showNotification({
          message: result.error || errorMessage,
          variant: 'danger'
        });

      } else {
        // Other error responses
        showNotification({
          message: result.error || 'An unexpected error occurred',
          variant: 'danger'
        });
      }

    } catch (error) {
      console.error('Login error:', error);
      showNotification({
        message: 'Network error. Please check your connection and try again.',
        variant: 'danger'
      });
    } finally {
      setLoading(false);
    }
  });

  return {
    loading,
    login,
    control,
    errors
  };
};

export default useSignIn;