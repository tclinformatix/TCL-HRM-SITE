import { useState, useEffect } from 'react';
import { Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { procurementConfigApi } from '../../utils/moduleGLApi';

const AccountOption = ({ a }) => (
    <option value={a.id}>{a.code ? `${a.code} — ` : ''}{a.name}</option>
);

const ProcurementConfigForm = ({ uiPermissions, showAlert, accounts = [], journals = [], onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [config, setConfig] = useState(null);
    const [form, setForm] = useState({
 default_ap_account_id: '',
default_grn_journal_id: '' 
});

    const load = async () => {
        try {
            setLoading(true);
            const res = await procurementConfigApi.get();
            const cfg = res?.data || null;
            setConfig(cfg);
            setForm({
                default_ap_account_id: cfg?.default_ap_account || '',
                default_grn_journal_id: cfg?.default_grn_journal || '',
            });
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const save = async (e) => {
        e.preventDefault();
        if (!form.default_ap_account_id) { setError('AP / GR-IR clearing account is required.'); return; }
        try {
            setSaving(true); setError('');
            await procurementConfigApi.setup({
                default_ap_account_id: form.default_ap_account_id,
                default_grn_journal_id: form.default_grn_journal_id || null,
            });
            showAlert('Procurement GL config saved', 'success');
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

    return (
        <Form onSubmit={save} className="p-4">
            <Alert variant="info" className="d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
                <div>Maps GRN &amp; vendor-bill postings. This config is scoped to your logged-in company.</div>
            </Alert>
            <Row>
                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>GR-IR Clearing / AP Account <span className="text-danger">*</span></Form.Label>
                        <Form.Select
                            value={form.default_ap_account_id}
                            onChange={(e) => setForm((p) => ({
 ...p,
default_ap_account_id: e.target.value 
}))}
                            disabled={readOnly}
                        >
                            <option value="">-- Select account --</option>
                            {accounts.map((a) => <AccountOption key={a.id} a={a} />)}
                        </Form.Select>
                        <Form.Text className="text-muted">Liability control account credited on GRN approval.</Form.Text>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="mb-3">
                        <Form.Label>GRN Journal</Form.Label>
                        <Form.Select
                            value={form.default_grn_journal_id}
                            onChange={(e) => setForm((p) => ({
 ...p,
default_grn_journal_id: e.target.value 
}))}
                            disabled={readOnly}
                        >
                            <option value="">-- Select journal --</option>
                            {journals.map((j) => <option key={j.id} value={j.id}>{j.name}{j.category ? ` (${j.category})` : ''}</option>)}
                        </Form.Select>
                        <Form.Text className="text-muted">Purchase-category journal for GRN entries.</Form.Text>
                    </Form.Group>
                </Col>
            </Row>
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

export default ProcurementConfigForm;