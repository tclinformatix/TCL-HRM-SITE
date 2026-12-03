'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Form } from 'react-bootstrap';
import { useFormContext, Controller } from 'react-hook-form';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { getCityOptions } from '@/utils/geoData';

/**
 * Shared RHF City field supporting country-dependent curated dropdown choices
 * with a seamless manual entry toggle fallback.
 */
export default function RHFCityField({
  name = 'city',
  countryFieldName = 'country',
  label = 'City',
  required = false,
  resetOnCountryChange = true,
  hideLabelAction = false,
}) {
  const {
    control,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();

  const country = watch(countryFieldName);
  const currentCity = watch(name);
  const [manualMode, setManualMode] = useState(false);

  const cityOptions = useMemo(() => {
    if (!country) return [];
    const opts = getCityOptions(country);
    if (currentCity && !opts.some((o) => o.value.toLowerCase() === String(currentCity).toLowerCase())) {
      return [{ value: currentCity, label: currentCity }, ...opts];
    }
    return opts;
  }, [country, currentCity]);

  useEffect(() => {
    if (resetOnCountryChange) {
      setManualMode(false);
    }
  }, [country, resetOnCountryChange]);

  const fieldError = errors?.[name]?.message;
  const useDropdown = cityOptions.length > 0 && !manualMode;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) =>
        useDropdown ? (
          <div className="position-relative">
            <UniversalSearchableDropdown
              label={label}
              options={cityOptions}
              value={field.value || ''}
              onChange={(e) => field.onChange(e?.target?.value ?? e ?? '')}
              placeholder="Select or Search City"
              isClearable={true}
              required={required}
              isInvalid={Boolean(fieldError)}
            />
            {!hideLabelAction && (
              <button
                type="button"
                className="btn btn-link p-0 position-absolute end-0 top-0 text-muted fs-11 text-decoration-none"
                style={{ zIndex: 2 }}
                onClick={() => setManualMode(true)}
              >
                Type manually
              </button>
            )}
            {fieldError && <div className="text-danger fs-11 mt-1">{fieldError}</div>}
          </div>
        ) : (
          <Form.Group>
            <div className="d-flex justify-content-between align-items-center mb-1">
              <Form.Label className="fs-12 fw-semibold text-body-emphasis mb-0">
                {label}
                {required && <span className="text-danger ms-0.5">*</span>}
              </Form.Label>
              {!hideLabelAction && cityOptions.length > 0 && (
                <button
                  type="button"
                  className="btn btn-link p-0 text-primary fs-11 text-decoration-none"
                  onClick={() => {
                    if (field.value && !cityOptions.some((o) => o.value === field.value)) {
                      setValue(name, field.value);
                    }
                    setManualMode(false);
                  }}
                >
                  Select from list
                </button>
              )}
            </div>
            <Form.Control
              type="text"
              value={field.value || ''}
              onChange={(e) => field.onChange(e.target.value)}
              onBlur={field.onBlur}
              placeholder={country ? 'e.g. Dhaka, London' : 'Select country first or type city'}
              isInvalid={Boolean(fieldError)}
            />
            {fieldError && (
              <Form.Control.Feedback type="invalid">{fieldError}</Form.Control.Feedback>
            )}
          </Form.Group>
        )
      }
    />
  );
}
