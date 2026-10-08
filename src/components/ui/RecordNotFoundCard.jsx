'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

/**
 * Standardized "Record Not Found" empty/error state card.
 *
 * @param {object} props
 * @param {string} [props.title] - Card header title
 * @param {string} [props.modelName='Record'] - Entity name (e.g. 'Resignation Request')
 * @param {string} [props.message] - Error or explanation text
 * @param {string} [props.backUrl] - Route to navigate back to
 * @param {string} [props.backLabel] - Label for back button
 * @param {Function} [props.onBack] - Custom back button callback
 * @param {string} [props.icon='solar:danger-triangle-broken']
 */
export default function RecordNotFoundCard({
  title,
  modelName = 'Record',
  message,
  backUrl,
  backLabel,
  onBack,
  icon = 'solar:danger-triangle-broken',
}) {
  const router = useRouter();
  const resolvedTitle = title || `${modelName} Not Found`;
  const resolvedMessage = message || `The requested ${modelName.toLowerCase()} could not be loaded or does not exist.`;
  const resolvedBackLabel = backLabel || `Back to ${modelName} List`;

  const handleBack = () => {
    if (typeof onBack === 'function') {
      onBack();
    } else if (backUrl) {
      router.push(backUrl);
    }
  };

  return (
    <div className="card my-3">
      <div className="card-body text-center py-5">
        <IconifyIcon
          icon={icon}
          className="text-warning mb-3"
          style={{ fontSize: '48px' }}
        />
        <h5>{resolvedTitle}</h5>
        <p className="text-muted">{resolvedMessage}</p>
        {(backUrl || onBack) && (
          <AppButton variant="primary" onClick={handleBack}>
            {resolvedBackLabel}
          </AppButton>
        )}
      </div>
    </div>
  );
}
