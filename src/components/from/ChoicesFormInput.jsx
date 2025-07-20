'use client';

import Choices from 'choices.js';
import { useEffect, useRef, useCallback } from 'react';

const ChoicesFormInput = ({
  children,
  multiple,
  className,
  onChange,
  allowInput,
  options,
  ...props
}) => {
  const choicesRef = useRef(null);

  // Memoize onChange to prevent unnecessary re-renders
  const handleChange = useCallback((value) => {
    if (onChange) {
      onChange(value);
    }
  }, [onChange]);

  useEffect(() => {
    if (choicesRef.current) {
      const choices = new Choices(choicesRef.current, {
        ...options,
        placeholder: true,
        allowHTML: true,
        shouldSort: false
      });

      choices.passedElement.element.addEventListener('change', e => {
        if (!(e.target instanceof HTMLSelectElement)) return;
        handleChange(e.target.value);
      });

      // Cleanup function
      return () => {
        if (choices) {
          choices.destroy();
        }
      };
    }
  }, [options, handleChange]); // Include dependencies

  return allowInput ?
    <input ref={choicesRef} multiple={multiple} className={className} {...props} /> :
    <select ref={choicesRef} multiple={multiple} className={className} {...props}>
      {children}
    </select>;
};

export default ChoicesFormInput;