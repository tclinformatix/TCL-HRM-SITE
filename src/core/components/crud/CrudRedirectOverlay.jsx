'use client';

import React from 'react';
import PropTypes from 'prop-types';
import { Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * CrudRedirectOverlay
 *
 * Fullscreen glassmorphism overlay displayed during client-side route transitions
 * (e.g. redirecting from create modal to dedicated details view, or navigating to details).
 * Prevents duplicate clicks, provides visual continuity, and informs the user.
 *
 * @param {object} props
 * @param {boolean} props.show - Whether overlay is visible
 * @param {string} [props.title] - Heading text
 * @param {string} [props.message] - Explanatory message
 * @param {string} [props.modelName] - Fallback model name
 */
export default function CrudRedirectOverlay({
  show = false,
  title,
  message,
  modelName = 'Record',
}) {
  if (!show) return null;

  const resolvedTitle = title || `Opening ${modelName} Details`;
  const resolvedMessage =
    message || 'Record created successfully. Loading details view...';

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 9999,
      }}
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className="card border-0 shadow-lg p-4 text-center d-flex flex-column align-items-center bg-body"
        style={{ minWidth: '300px', maxWidth: '380px', borderRadius: '1rem' }}
      >
        <div className="position-relative d-flex align-items-center justify-content-center mb-3">
          <Spinner
            animation="border"
            variant="primary"
            style={{ width: '3rem', height: '3rem' }}
          />
          <IconifyIcon
            icon="solar:arrow-right-broken"
            className="position-absolute text-primary fs-18"
          />
        </div>
        <h6 className="fw-semibold text-dark mb-1">{resolvedTitle}</h6>
        <p className="text-muted fs-12 mb-0">{resolvedMessage}</p>
      </div>
    </div>
  );
}

CrudRedirectOverlay.propTypes = {
  show: PropTypes.bool,
  title: PropTypes.string,
  message: PropTypes.string,
  modelName: PropTypes.string,
};
