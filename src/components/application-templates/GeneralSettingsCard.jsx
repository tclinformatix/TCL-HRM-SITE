'use client'

import { useEffect, useState } from 'react'
import { Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import applicationTemplateApi from '@/utils/applicationTemplateApi'

/**
 * GeneralSettingsCard — the document rules for one module, for one company.
 *
 * Deliberately says nothing about approvals. Who signs a loan or an advance is
 * owned by the signatory engine and configured there; this page having its own
 * approval switches would give a company two places claiming to control the
 * same chain. (It briefly did: `LoanSettings` carried two booleans named after
 * the engine's flags that nothing read. They were dropped in migration 0097.)
 *
 * An unconfigured company gets the model defaults back from the read endpoint,
 * so the card never has a meaningless empty state — what it shows is what the
 * system is already doing.
 */

const SHARED_FIELDS = [
  {
    key: 'enforce_default_template',
    label: 'Enforce the default application template',
    help: 'On, every download uses the default template. Off, whoever downloads may pick any active template.',
    icon: 'solar:document-add-broken',
  },
]

const GeneralSettingsCard = ({ moduleConfig, companyId, settings, canUpdate, onSaved }) => {
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)

  // Module-specific switches come from the config rather than from a branch on
  // the module string, so Salary Advance is untouched by anything Loan adds.
  const fields = [...SHARED_FIELDS, ...(moduleConfig.extraFields || [])]

  useEffect(() => {
    if (!settings) return
    setForm(fields.reduce((acc, field) => ({ ...acc, [field.key]: Boolean(settings[field.key]) }), {}))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, moduleConfig.module])

  const dirty = settings && fields.some((field) => Boolean(settings[field.key]) !== Boolean(form[field.key]))

  const save = async () => {
    setSaving(true)
    try {
      const saved = await applicationTemplateApi.saveSettings(
        moduleConfig.module, settings, { company: companyId, ...form })
      showToast(`${moduleConfig.noun} settings saved.`, 'success')
      onSaved?.(saved)
    } catch (err) {
      showToast(err.message || 'Failed to save the settings.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardBody className="p-3">
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <h6 className="fw-bold mb-0">Application Document Rules</h6>
            <span className="text-muted fs-12">
              How a {moduleConfig.noun.toLowerCase()} application prints for this company.
              Approval routing is configured in the signatory engine, not here.
            </span>
          </div>
          {canUpdate && (
            <AppButton
              variant="primary"
              icon="solar:diskette-broken"
              loading={saving}
              disabled={!dirty}
              onClick={save}>
              Save Changes
            </AppButton>
          )}
        </div>

        {settings && !settings.configured && (
          <div className="alert alert-light border py-2 px-3 fs-12 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
            This company has never been configured — the values below are the defaults already in
            effect. Saving records them explicitly.
          </div>
        )}

        <Row className="g-3">
          {fields.map((field) => (
            <Col md={6} xl={4} key={field.key}>
              <div className="border rounded h-100 p-3">
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded flex-shrink-0"
                    style={{
                      width: '34px',
                      height: '34px',
                      background: 'rgba(96,75,235,0.10)',
                      color: 'var(--bs-primary, #604beb)',
                    }}>
                    <IconifyIcon icon={field.icon} className="fs-18" />
                  </span>
                  <Form.Check
                    type="switch"
                    id={`setting-${field.key}`}
                    className="fs-13"
                    checked={Boolean(form[field.key])}
                    disabled={!canUpdate}
                    onChange={(event) => setForm({ ...form, [field.key]: event.target.checked })}
                  />
                </div>
                <div className="fw-semibold fs-13 mt-2">{field.label}</div>
                <div className="text-muted fs-12">{field.help}</div>
                {/* Shown only while the switch is on, and only where turning it
                    on changes more than a document — see `warn` on the field. */}
                {field.warn && form[field.key] && (
                  <div className="text-warning fs-12 mt-2 d-flex align-items-start gap-1">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-14 flex-shrink-0 mt-1" />
                    <span>{field.warn}</span>
                  </div>
                )}
              </div>
            </Col>
          ))}
        </Row>
      </CardBody>
    </Card>
  )
}

export default GeneralSettingsCard
