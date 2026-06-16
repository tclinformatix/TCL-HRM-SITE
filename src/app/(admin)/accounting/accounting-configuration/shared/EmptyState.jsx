import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Consistent empty / call-to-action placeholder used by every data step.
 */
const EmptyState = ({
    icon = 'solar:inbox-broken',
    title = 'No records',
    subtitle = '',
    actionLabel,
    onAction,
}) => (
    <div className="text-center py-5">
        <IconifyIcon icon={icon} className="fs-48 text-muted mb-3" />
        <h5 className="text-muted">{title}</h5>
        {subtitle && <p className="text-muted mb-3">{subtitle}</p>}
        {actionLabel && onAction && (
            <AppButton variant="primary" onClick={onAction}>
                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                {actionLabel}
            </AppButton>
        )}
    </div>
);

export default EmptyState;