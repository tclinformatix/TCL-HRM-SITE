import { Form } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const CALCULATION_METHODS = [
    { value: 'simple', label: 'Flat Rate (Simple Interest)' },
    { value: 'compound', label: 'Reducing Balance (EMI)' },
];

/** Both methods read `interest_rate` as an annual percentage; they differ in how it accrues. */
const METHOD_HELP = {
    simple: 'Interest is charged on the original amount for the full tenure and split evenly across installments.',
    compound: 'Each installment charges interest only on the balance still outstanding.',
};

export const ResultTile = ({ label, value, variant = 'dark' }) => (
    <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
        <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase d-block" style={{ letterSpacing: '0.05em' }}>
            {label}
        </span>
        <h4 className={`mb-0 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    </div>
);

export const EmptyState = ({ icon, title, message }) => (
    <div className="text-center py-5">
        <IconifyIcon icon={icon} className="fs-1 text-muted mb-2 d-block" />
        <h5 className="text-muted fs-15">{title}</h5>
        <p className="text-muted fs-13 mb-0">{message}</p>
    </div>
);

export const NumberField = ({ name, label, value, error, onChange, required = true, ...extra }) => (
    <Form.Group className="mb-3">
        <Form.Label>{label} {required && <span className="text-danger">*</span>}</Form.Label>
        <Form.Control
            type="number"
            name={name}
            value={value}
            onChange={onChange}
            isInvalid={!!error}
            {...extra}
        />
        <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>
    </Form.Group>
);

export const MethodField = ({ value, onChange }) => (
    <Form.Group className="mb-3">
        <Form.Label>Calculation Method</Form.Label>
        <Form.Select name="calculation_method" value={value} onChange={onChange}>
            {CALCULATION_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </Form.Select>
        <Form.Text className="text-muted fs-12">{METHOD_HELP[value]}</Form.Text>
    </Form.Group>
);

export const FieldError = ({ error }) =>
    error ? <div className="invalid-feedback d-block">{error}</div> : null;

export const ActionRow = ({ onCalculate, onClear, label, icon, loading, canCalculate }) => (
    <div className="d-flex gap-2">
        <AppButton variant="primary" onClick={onCalculate} loading={loading} disabled={loading || !canCalculate} icon={icon}>
            {label}
        </AppButton>
        <AppButton variant="light" onClick={onClear} disabled={loading} icon="solar:restart-broken">
            Clear
        </AppButton>
    </div>
);
