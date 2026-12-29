'use client';

import React from 'react';

/**
 * Scoped layout & focus styles for the 11-step Add Employee Onboarding wizard.
 */
export default function OnboardingWizardStyles() {
  return (
    <style>{`
      .step-fade-in {
        animation: stepFadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      @keyframes stepFadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes errorFieldPulse {
        0% { box-shadow: 0 0 0 0 rgba(var(--bs-primary-rgb, 96, 74, 227), 0.5); }
        50% { box-shadow: 0 0 0 6px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.25); }
        100% { box-shadow: 0 0 0 0 rgba(var(--bs-primary-rgb, 96, 74, 227), 0); }
      }
      .error-field-active-pulse {
        animation: errorFieldPulse 1.4s cubic-bezier(0.16, 1, 0.3, 1) !important;
        border-color: var(--bs-primary, #604ae3) !important;
      }
      .form-control, .form-select, .form-check-input, .universal-dropdown-control {
        transition: border-color 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
      }
      .form-control:focus, .form-select:focus, .form-check-input:focus, .universal-dropdown-control:focus {
        border-color: var(--bs-primary, #604ae3) !important;
        box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12) !important;
      }
      .form-control:hover:not(:disabled), .form-select:hover:not(:disabled) {
        border-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.25) !important;
      }
      @keyframes shimmer-bar {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      .progress-bar-shimmer {
        background: linear-gradient(-45deg, var(--bs-primary, #604ae3), #818cf8, var(--bs-primary, #604ae3), #6366f1) !important;
        background-size: 300% 300% !important;
        animation: shimmer-bar 3.5s ease infinite !important;
      }
      .step-fade-in .col-lg-6 > div, .step-fade-in .col-lg-12 > div, .step-fade-in .col-md-6 > div {
        animation: columnSlideIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) backwards;
      }
      @keyframes columnSlideIn {
        from { opacity: 0; transform: translateY(12px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .responsive-card {
        height: calc(100vh - 210px);
        min-height: 550px;
        background: #fff !important;
        border: 1px solid rgba(0, 0, 0, 0.08) !important;
        border-radius: 16px !important;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03), 0 8px 24px rgba(0, 0, 0, 0.05) !important;
        overflow: hidden;
      }
      [data-bs-theme="dark"] .responsive-card {
        background: #1e293b !important;
        border: 1px solid rgba(255, 255, 255, 0.06) !important;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15), 0 8px 32px rgba(0, 0, 0, 0.3) !important;
      }
      .responsive-row { height: 100%; }
      .responsive-content-col { height: 100%; background: #fafbfc !important; }
      [data-bs-theme="dark"] .responsive-content-col { background: rgba(15, 23, 42, 0.4) !important; }
      .glassy-footer {
        background: #fff !important;
        border-top: 1px solid rgba(0, 0, 0, 0.07) !important;
        box-shadow: 0 -2px 12px -6px rgba(0, 0, 0, 0.04);
      }
      [data-bs-theme="dark"] .glassy-footer {
        background: #1e293b !important;
        border-top: 1px solid rgba(255, 255, 255, 0.06) !important;
      }
      .form-control, .form-select, .universal-dropdown-control {
        background-color: #fff !important;
        border: 1px solid rgba(0, 0, 0, 0.12) !important;
        border-radius: 8px !important;
        color: var(--bs-body-color, #1e293b) !important;
      }
      .form-control:disabled, .form-select:disabled, .universal-dropdown-control.disabled {
        background-color: #f8fafc !important;
        opacity: 0.7;
      }
      [data-bs-theme="dark"] .form-control,
      [data-bs-theme="dark"] .form-select,
      [data-bs-theme="dark"] .universal-dropdown-control {
        background-color: rgba(15, 23, 42, 0.5) !important;
        border: 1px solid rgba(255, 255, 255, 0.08) !important;
      }
      .onb-header-icon {
        width: 36px; height: 36px; border-radius: 10px;
        display: flex; align-items: center; justify-content: center;
        background: linear-gradient(135deg, var(--bs-primary, #604ae3), #4f46e5);
        color: #fff; box-shadow: 0 4px 12px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.25); flex-shrink: 0;
      }
      .onb-id-badge {
        display: inline-flex; align-items: center; padding: 3px 10px;
        font-size: 11px; font-weight: 700; font-family: var(--bs-font-monospace);
        text-transform: uppercase; letter-spacing: 0.03em;
        color: var(--bs-primary, #604ae3);
        background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08);
        border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.15);
        border-radius: 8px; line-height: 1.3;
      }
      .onb-step-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 5px 14px;
        font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;
        color: var(--bs-primary, #604ae3);
        background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.06);
        border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12);
        border-radius: 20px; white-space: nowrap;
      }
      @media (max-width: 767.98px) {
        .responsive-card, .responsive-card-body, .responsive-row, .responsive-content-col {
          height: auto !important; min-height: auto !important;
        }
      }
      .onb-custom-scrollbar { overflow-y: auto; scrollbar-width: thin; scrollbar-color: rgba(96, 74, 227, 0.3) transparent; }
      .onb-custom-scrollbar::-webkit-scrollbar { width: 6px; }
      .onb-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
      .onb-custom-scrollbar::-webkit-scrollbar-thumb { background-color: rgba(96, 74, 227, 0.25); border-radius: 999px; }
    `}</style>
  );
}
