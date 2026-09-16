import { useState, useEffect, useMemo } from 'react';
import { Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AccountPicker from '@/components/form/AccountPicker';
import CostCenterPicker from '@/components/form/CostCenterPicker';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { treasuryConfigApi, TREASURY_FIELD_GROUPS } from '../../utils/moduleGLApi';

const ALL_FIELDS = TREASURY_FIELD_GROUPS.flatMap((g) => g.fields.map(([k]) => k));

const TreasuryConfigForm = ({ uiPermissions, showAlert, companyId, journals = [], onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [config, setConfig] = useState(null);
    const [form, setForm] = useState({});

    const journalOptions = useMemo(
        () => journals.map((j) => ({ value: String(j.id), label: `${j.name}${j.category ? ` (${j.category})` : ''}` })),
        [journals],
    );

    const load = async () => {
        try {
            setLoading(true); setError('');
            let cfg = null;
            try {
                cfg = await treasuryConfigApi.get(companyId);
            } catch (e) {
                if (!/no treasury config/i.test(e.message)) throw e; // 404 = not configured yet
            }
            setConfig(cfg);
            const next = {};
            ALL_FIELDS.forEach((k) => { next[k] = cfg?.[k] || ''; });
            setForm(next);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, [companyId]);

    const change = (k, v) => setForm((p) => ({ ...p, [k]: v }));

    const save = async (e) => {
        e.preventDefault();
        try {
            setSaving(true); setError('');
            const payload = { company: companyId };
            ALL_FIELDS.forEach((k) => { payload[k] = form[k] || null; });
            if (config?.id) {
                await treasuryConfigApi.update(config.id, payload);
            } else {
                await treasuryConfigApi.create(payload);
            }
            showAlert('Treasury GL config saved', 'success');
            await load();
            onChanged?.();
        } catch (e) {
            setError(e.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;
    }

    const readOnly = !uiPermissions.canUpdate && !uiPermissions.canCreate;
    const labelFor = (key) => config?.field_labels?.[key] || null;

    return (
        <Form onSubmit={save} className="p-4">
            <Alert variant="info" className="d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
                <div>Default accounts &amp; journals for bank/treasury auto-postings. All fields are optional fallbacks.</div>
            </Alert>

            {TREASURY_FIELD_GROUPS.map((group) => (
                <div key={group.title} className="mb-3">
                    <h6 className="fw-semibold text-uppercase text-muted mb-2" style={{ fontSize: '.72rem', letterSpacing: '.04em' }}>
                        {group.title}
                    </h6>
                    <Row>
                        {group.fields.map(([key, label]) => (
                            <Col md={4} key={key}>
                                <Form.Group className="mb-3">
                                    <Form.Label className="small">{label}</Form.Label>
                                    {group.type === 'journal' ? (
                                        <UniversalSearchableDropdown
                                            name={key}
                                            options={journalOptions}
                                            value={form[key] ? String(form[key]) : ''}
                                            onChange={(e) => change(key, e.target.value)}
                                            placeholder="— none —"
                                            showIcon={false}
                                            disabled={readOnly}
                                        />
                                    ) : group.type === 'cost_center' ? (
                                        <CostCenterPicker
                                            companyId={companyId}
                                            value={form[key]}
                                            onChange={(id) => change(key, id)}
                                            initialName={labelFor(key)?.name}
                                            placeholder="— none —"
                                            disabled={readOnly}
                                        />
                                    ) : (
                                        <AccountPicker
                                            companyId={companyId}
                                            value={form[key]}
                                            onChange={(id) => change(key, id)}
                                            initialCode={labelFor(key)?.code}
                                            initialName={labelFor(key)?.name}
                                            placeholder="— none —"
                                            disabled={readOnly}
                                        />
                                    )}
                                </Form.Group>
                            </Col>
                        ))}
                    </Row>
                </div>
            ))}

            {error && <Alert variant="danger">{error}</Alert>}
            {!readOnly && (
                <Button type="submit" variant="primary" disabled={saving}>
                    {saving ? <><Spinner animation="border" size="sm" className="" />Saving…</>
                        : <><IconifyIcon icon="solar:check-circle-broken" className="" />{config ? 'Update' : 'Save'} Configuration</>}
                </Button>
            )}
        </Form>
    );
};

export default TreasuryConfigForm;
