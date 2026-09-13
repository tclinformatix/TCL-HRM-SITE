import { createContext, useContext, useState, useEffect } from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from './StatusBadge';
import BackButton from '@/components/ui/BackButton';

export const ConfigPanelContext = createContext({ setHeaderActions: () => {} });

export const StepHeaderActions = ({ children }) => {
    const { setHeaderActions } = useContext(ConfigPanelContext) || {};
    useEffect(() => {
        setHeaderActions?.(children);
        return () => setHeaderActions?.(null);
    }, [children, setHeaderActions]);
    return null;
};

/**
 * Standard wrapper for an individual step's working area.
 * Provides the back-to-overview affordance, a titled header and a card body.
 */
const ConfigPanel = ({ step, state, onBack, children }) => {
    const [headerActions, setHeaderActions] = useState(null);

    return (
        <ConfigPanelContext.Provider value={{ setHeaderActions }}>
            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                <div className="d-flex align-items-center gap-2">
                    {onBack && (
                        <BackButton
                            onClick={onBack}
                            text="Back to setup"
                            variant="soft-secondary"
                            pill
                            size="sm"
                        />
                    )}
                    <span
                        className="d-inline-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                            width: 38,
                            height: 38,
                            borderRadius: '50%',
                            background: 'var(--bs-primary-bg-subtle)',
                            color: 'var(--bs-primary)',
                        }}
                    >
                        <IconifyIcon icon={step.icon} className="fs-4" />
                    </span>
                    <div>
                        <div className="d-flex align-items-center gap-2">
                            <h5 className="mb-0 fw-semibold text-body">{step.title}</h5>
                            {state && <StatusBadge status={state.status} />}
                        </div>
                        <small className="text-muted">{step.description}</small>
                    </div>
                </div>
                {headerActions && (
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                        {headerActions}
                    </div>
                )}
            </div>

            {children}
        </ConfigPanelContext.Provider>
    );
};

export default ConfigPanel;