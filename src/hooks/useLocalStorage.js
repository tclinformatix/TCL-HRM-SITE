'use client';

import { useCallback, useEffect, useState } from 'react';

const setCookie = (name, value, days = 365) => {
  if (typeof document === 'undefined') return;
  let expires = "";
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    expires = "; expires=" + date.toUTCString();
  }
  document.cookie = name + "=" + encodeURIComponent(value) + expires + "; path=/; SameSite=Lax";
};

const getCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
  }
  return null;
};

export default function useLocalStorage(key, initialValue, override = false) {
  const [storedValue, setStoredValue] = useState(() => {
    if (override) return initialValue;
    try {
      let item = null;
      if (typeof window !== 'undefined' && key) {
        item = window.localStorage.getItem(key);
        if (!item) {
          // Fallback to cookie
          const cookieItem = getCookie(key);
          if (cookieItem) {
            item = cookieItem;
            // Restore to localStorage
            window.localStorage.setItem(key, item);
          }
        }
      }
      if (!item) {
        if (typeof window !== 'undefined' && key) {
          const serializedValue = JSON.stringify(initialValue);
          window.localStorage.setItem(key, serializedValue);
          setCookie(key, serializedValue, 365);
        }
        return initialValue;
      }
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      // console.error(error);
      return initialValue;
    }
  });

  const getStoredItem = useCallback(() => {
    if (key && typeof window !== 'undefined') {
      const item = window.localStorage.getItem(key);
      if (item) {
        setStoredValue(JSON.parse(item));
      }
    }
  }, [key]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', getStoredItem, false);
      return () => window.removeEventListener('storage', getStoredItem);
    }
  }, [getStoredItem]);

  const setValue = value => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (key && typeof window !== 'undefined') {
        const serializedValue = JSON.stringify(valueToStore);
        window.localStorage.setItem(key, serializedValue);
        setCookie(key, serializedValue, 365);
      }
    } catch (error) {
      // console.error(error);
    }
  };
  return [storedValue, setValue];
}