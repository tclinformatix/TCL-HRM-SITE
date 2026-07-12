import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import InfoAlert from '@/components/ui/InfoAlert';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { toggleEmployeeId } from '@/utils/employeeToggle';
import { useMemo, useState, useEffect } from 'react';

const EditLayerModal = ({
  show,
  onHide,
  layer,
  selectedCompany,
  formData,
  onChange,
  fetchEmployees,
  initialSignatories = [],
  loadingDetail,
  submitting,
  onSubmit,
}) => {
  const { name, layer_number, employee_ids } = formData;

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState([]);

  useEffect(() => {
    if (show) {
      setSelectedEmployees(initialSignatories);
      setSearchTerm('');
      setSearchResults([]);
    }
  }, [show, initialSignatories]);

  useEffect(() => {
    let active = true;
    if (!show || !selectedCompany) return;

    setLoadingSearch(true);
    const delayDebounceFn = setTimeout(() => {
      fetchEmployees(searchTerm, 1)
        .then((res) => {
          if (active) {
            setSearchResults(res?.results || []);
          }
        })
        .catch((err) => {
          console.error(err);
        })
        .finally(() => {
          if (active) setLoadingSearch(false);
        });
    }, searchTerm ? 300 : 0);

    return () => {
      active = false;
      clearTimeout(delayDebounceFn);
    };
  }, [searchTerm, show, selectedCompany, fetchEmployees]);

  const formattedEmployees = useMemo(() => {
    const combined = [...selectedEmployees];
    searchResults.forEach((emp) => {
      const empId = String(emp.id || emp.employee_id);
      if (!combined.some((m) => String(m.id || m.employee_id) === empId)) {
        combined.push(emp);
      }
    });

    return combined.map((emp) => ({
      id: String(emp.id || emp.employee_id),
      name: emp.employee_full_name,
      subtitle: emp.employee_id || '',
    }));
  }, [searchResults, selectedEmployees]);

  const toggleEmployee = (empId) => {
    const isSelected = employee_ids.includes(String(empId));
    let updatedEmployees = [...selectedEmployees];
    if (isSelected) {
      updatedEmployees = updatedEmployees.filter((emp) => String(emp.id || emp.employee_id) !== String(empId));
    } else {
      const empObj = searchResults.find((emp) => String(emp.id || emp.employee_id) === String(empId)) ||
                     initialSignatories.find((emp) => String(emp.id || emp.employee_id) === String(empId));
      if (empObj) {
        updatedEmployees.push(empObj);
      }
    }
    setSelectedEmployees(updatedEmployees);
    const updated = toggleEmployeeId(empId, employee_ids);
    onChange({ employee_ids: updated });
  };

  const handleSelectAll = (ids, select) => {
    const stringIds = ids.map(String);
    const currentStringIds = employee_ids.map(String);
    let updatedEmployees = [...selectedEmployees];
    let newSelection = [];

    if (select) {
      newSelection = Array.from(new Set([...currentStringIds, ...stringIds]));
      stringIds.forEach((id) => {
        if (!updatedEmployees.some((emp) => String(emp.id || emp.employee_id) === String(id))) {
          const empObj = searchResults.find((emp) => String(emp.id || emp.employee_id) === String(id)) ||
                         initialSignatories.find((emp) => String(emp.id || emp.employee_id) === String(id));
          if (empObj) {
            updatedEmployees.push(empObj);
          }
        }
      });
    } else {
      newSelection = currentStringIds.filter((id) => !stringIds.includes(id));
      updatedEmployees = updatedEmployees.filter((emp) => !stringIds.includes(String(emp.id || emp.employee_id)));
    }

    setSelectedEmployees(updatedEmployees);
    onChange({ employee_ids: newSelection });
  };

  const isValid = !loadingDetail && name?.trim() && layer_number && employee_ids.length > 0;

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
          Edit Signatory Layer
          {loadingDetail && <Spinner animation="border" size="sm" className="ms-2 text-muted" />}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form>
          {/* Context: read-only */}
          <Row className="mb-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Project</Form.Label>
                <Form.Control value={layer?.project_name || layer?.project_code || ''} disabled readOnly />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Current Layer #</Form.Label>
                <Form.Control value={layer ? `Layer ${layer.layer_number}` : ''} disabled readOnly />
              </Form.Group>
            </Col>
          </Row>

          <Row className="mb-3">
            <Col md={8}>
              <Form.Group>
                <Form.Label>
                  Layer Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={name || ''}
                  onChange={(e) => onChange({ name: e.target.value })}
                  placeholder="e.g. Project Lead Approval"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  New Layer Number <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  value={layer_number || ''}
                  onChange={(e) => onChange({ layer_number: e.target.value })}
                  placeholder="e.g. 1"
                  disabled
                />
                <Form.Text className="text-muted">Layer 1 approves first.</Form.Text>
              </Form.Group>
            </Col>
          </Row>

          {/* Searchable Checkbox List for Signatories */}
          {loadingDetail || (loadingSearch && searchResults.length === 0) ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2 text-muted">Loading employees…</p>
            </div>
          ) : (
            <SearchableCheckboxList
              label="Signatories"
              required
              items={formattedEmployees}
              selectedIds={employee_ids.map(String)}
              onToggle={toggleEmployee}
              onSelectAll={handleSelectAll}
              onSearchChange={setSearchTerm}
              placeholder="Search by name or ID…"
              disabled={submitting}
              maxHeight="240px"
            />
          )}

          <InfoAlert variant="warning" icon="solar:danger-triangle-broken" className="mt-3 mb-0">
            <small>Changes to signatories may affect pending approval workflows.</small>
          </InfoAlert>
        </Form>
      </Modal.Body>

      <Modal.Footer>
        <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
          <IconifyIcon icon="solar:close-circle-broken" />
          Cancel
        </AppButton>
        <AppButton variant="primary" onClick={onSubmit} disabled={submitting || !isValid}>
          {submitting ? (
            <>
              <Spinner animation="border" size="sm" />
              Updating…
            </>
          ) : (
            <>
              <IconifyIcon icon="solar:diskette-broken" />
              Update Layer
            </>
          )}
        </AppButton>
      </Modal.Footer>
    </Modal>
  );
};

export default EditLayerModal;
