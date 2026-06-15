import { useState, useEffect } from 'react';
import { Modal, Button, Form, Table, Spinner, Alert, InputGroup } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { costCenterApi } from '../../utils/costCenterApi';
import { toArray } from '../../shared/normalize';

/**
 * Inline manager for Cost Center / Project types. Kept inside the cost-center
 * step so a user can add a type without leaving the screen, then pick it in the
 * cost-center form.
 */
const CostCenterTypeModal = ({ show, companyId, canEdit, onHide, onChanged, showAlert }) => {
    const [types, setTypes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState('');
    const [editing, setEditing] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const load = async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            const res = await costCenterApi.types.getAll(companyId);
            setTypes(toArray(res?.data ?? res?.results ?? res));
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (show) { setName(''); setEditing(null); setError(''); load(); }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [show, companyId]);

    const save = async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        try {
            setBusy(true); setError('');
            if (editing) {
                await costCenterApi.types.update(editing.id, { type_name: name.trim() }, companyId);
            } else {
                await costCenterApi.types.create({ type_name: name.trim() }, companyId);
            }
            setName(''); setEditing(null);
            await load();
            onChanged?.();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const remove = async (t) => {
        try {
            setBusy(true); setError('');
            await costCenterApi.types.delete(t.id, companyId);
            await load();
            onChanged?.();
            showAlert?.('Type deleted', 'success');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:tag-broken" className="me-2" />
                    Cost Center Types
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {error && <Alert variant="danger" className="mb-3">{error}</Alert>}
                {canEdit && (
                    <Form onSubmit={save} className="mb-3">
                        <InputGroup>
                            <Form.Control
                                placeholder="Type name (e.g., Department, Project)"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                            <Button type="submit" variant="primary" disabled={busy || !name.trim()}>
                                {busy ? <Spinner animation="border" size="sm" /> : (editing ? 'Update' : 'Add')}
                            </Button>
                            {editing && (
                                <Button variant="secondary" onClick={() => { setEditing(null); setName(''); }}>Cancel</Button>
                            )}
                        </InputGroup>
                    </Form>
                )}
                {loading ? (
                    <div className="text-center py-4"><Spinner animation="border" variant="primary" /></div>
                ) : types.length === 0 ? (
                    <p className="text-muted text-center py-3 mb-0">No types yet.</p>
                ) : (
                    <Table className="align-middle mb-0" size="sm">
                        <tbody>
                            {types.map((t) => (
                                <tr key={t.id}>
                                    <td>{t.type_name}</td>
                                    {canEdit && (
                                        <td className="text-end" style={{ width: 90 }}>
                                            <Button variant="soft-primary" size="sm" className="me-1"
                                                onClick={() => { setEditing(t); setName(t.type_name); }}>
                                                <IconifyIcon icon="solar:pen-2-broken" />
                                            </Button>
                                            <Button variant="soft-danger" size="sm" disabled={busy}
                                                onClick={() => remove(t)}>
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                            </Button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>Close</Button>
            </Modal.Footer>
        </Modal>
    );
};

export default CostCenterTypeModal;
