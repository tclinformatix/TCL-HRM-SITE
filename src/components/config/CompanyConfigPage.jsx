'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap';
import {
  AppButton,
  GlobalDropdown,
  IconifyIcon,
  ModuleGuard,
  PERMISSIONS,
  PageTitle,
  defineModuleConfig,
  erpHttp,
  guideAnchor,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';

const ERP_COMPANY_UTILS_URL =
  '/api/accounting/accounting-utils/journal-entries/utils/';

const LOOKUP_OPTIONS = {
  account: (l, field) =>
    (l.accounts || [])
      .filter(
        (a) =>
          !l.account_rules?.[field.key] ||
          l.account_rules[field.key].includes(a.account_type)
      )
      .map((a) => ({ value: String(a.id), label: `${a.code} - ${a.name}` })),
  accounts: (l, field) => LOOKUP_OPTIONS.account(l, field),
  journal: (l) =>
    (l.journals || []).map((j) => ({
      value: String(j.id),
      label: `${j.name} (${j.category})`,
    })),
  costCenter: (l) =>
    (l.cost_centers || []).map((c) => ({
      value: String(c.id),
      label: c.cost_center_name,
    })),
  warehouse: (l) =>
    (l.warehouses || []).map((w) => ({
      value: String(w.id),
      label: `${w.code} - ${w.name}`,
    })),
};

const fieldsOf = (sections) => sections.flatMap((section) => section.fields);

const blank = (f) =>
  f.kind === 'accounts'
    ? []
    : f.kind === 'number'
      ? (f.defaultValue ?? '0')
      : (f.defaultValue ?? '');

const emptyForm = (sections) =>
  Object.fromEntries(fieldsOf(sections).map((f) => [f.key, blank(f)]));

const formFrom = (sections, config) =>
  Object.fromEntries(
    fieldsOf(sections).map((f) => [f.key, config?.[f.key] ?? blank(f)])
  );

const isEmpty = (value) =>
  Array.isArray(value) ? value.length === 0 : !value;

const ReadValue = ({ field, config, options }) => {
  const raw = config?.[field.key];
  let text =
    field.kind === 'accounts'
      ? (config?.[`${field.key}_names`] || []).join(', ')
      : config?.[`${field.key}_name`];
  if (!text && field.kind === 'select') {
    text = options.find((o) => String(o.value) === String(raw))?.label;
  }
  if (!text && (field.kind === 'number' || field.kind === 'text')) {
    text = raw;
  }
  return (
    <div className="fw-semibold text-dark fs-13 py-1">{text || '—'}</div>
  );
};

const CompanyConfigPage = ({
  config: propConfig,
  featureName,
  title,
  subName,
  setupTitle,
  api,
  sections,
  guideId,
}) => {
  const resolvedConfig =
    propConfig ||
    defineModuleConfig(featureName, {
      title,
      subName,
      modelName: title,
      isHrm: false,
      companyParamKey: 'company',
      listPermissions: [
        PERMISSIONS.VIEW,
        PERMISSIONS.UPDATE,
        PERMISSIONS.AUDIT_VIEW_MODEL,
      ],
      guideId: guideId || featureName,
    });

  const resolvedGuideId = guideId || resolvedConfig?.guideId;

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    resolvedConfig,
    [PERMISSIONS.VIEW, PERMISSIONS.UPDATE, PERMISSIONS.AUDIT_VIEW_MODEL]
  );

  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanySolver({
    utilsApi: () =>
      erpHttp.get(ERP_COMPANY_UTILS_URL, { params: { static: 'true' } }),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const [loading, setLoading] = useState(false);
  const [lookups, setLookups] = useState({});
  const [configData, setConfigData] = useState(null);
  const [form, setForm] = useState(() => emptyForm(sections));
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const historyModal = useModal();

  const load = useCallback(
    async (companyId) => {
      if (!companyId) return;
      setLoading(true);
      try {
        const [configRes, lookupRes] = await Promise.all([
          api.fetch(companyId),
          api.lookups(companyId),
        ]);
        const data = configRes?.data || null;
        setLookups(lookupRes?.data || {});
        setConfigData(data);
        setForm(data ? formFrom(sections, data) : emptyForm(sections));
        setIsEditing(!data && can.update);
      } catch (err) {
        showToast(err.message || 'Failed to load the configuration.', 'danger');
      } finally {
        setLoading(false);
      }
    },
    [api, sections, can.update]
  );

  useEffect(() => {
    if (company && !initLoading && !permissionsLoading && can?.view) {
      load(company);
    }
  }, [company, initLoading, permissionsLoading, can?.view, load]);

  const optionsFor = useCallback(
    (field) =>
      field.kind === 'select'
        ? field.options || []
        : (LOOKUP_OPTIONS[field.kind] || (() => []))(lookups, field),
    [lookups]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    const missing = fieldsOf(sections).find(
      (f) => f.required && isEmpty(form[f.key])
    );
    if (missing) {
      showToast(`${missing.label} is required.`, 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const payload = { company };
      fieldsOf(sections).forEach((f) => {
        payload[f.key] =
          form[f.key] === '' && f.kind !== 'text' ? null : form[f.key];
      });
      await api.save(payload);
      showToast(`${title} saved.`, 'success');
      await load(company);
    } catch (err) {
      showToast(err.message || 'Failed to save the configuration.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModuleGuard
      config={resolvedConfig}
      can={can}
      loading={permissionsLoading || initLoading}
    >
      <PageTitle title={title} subName={subName} />
      <Row>
        <Col xl={12}>
          <Card
            className="border-0 shadow-sm mb-3"
            {...guideAnchor(
              resolvedGuideId ? `${resolvedGuideId}.filters` : undefined
            )}
          >
            <CardBody className="py-2 px-3">
              <Row className="g-2 align-items-end">
                <Col xs={12} sm={6} md={4} lg={3}>
                  <GlobalDropdown
                    type="company"
                    label="Company"
                    options={companies}
                    value={company}
                    disabled={isEditing && Boolean(configData)}
                    onChange={(val) => handleCompanyChange(val)}
                    placeholder="Select Company"
                    isClearable={false}
                  />
                </Col>
              </Row>
            </CardBody>
          </Card>

          {loading ? (
            <LoadingComponent
              subName={subName}
              title={title}
              message="Loading configuration..."
            />
          ) : !company ? (
            <Card className="mt-4">
              <CardBody className="text-center text-muted py-5">
                Select a company to view its configuration.
              </CardBody>
            </Card>
          ) : (
            <Form
              onSubmit={handleSubmit}
              className="mt-3"
              {...guideAnchor(
                resolvedGuideId ? `${resolvedGuideId}.setup` : undefined
              )}
            >
              <Card className="border shadow-sm">
                <CardHeader className="d-flex justify-content-between align-items-center py-2 bg-light-subtle border-bottom">
                  <h6 className="mb-0 fw-semibold">
                    <IconifyIcon
                      icon="solar:settings-broken"
                      className="me-2 text-primary"
                    />
                    {setupTitle || `${title} Setup`}
                  </h6>
                  <div className="d-flex gap-2">
                    {isEditing ? (
                      <>
                        {configData && (
                          <AppButton
                            variant="outline-secondary"
                            size="sm"
                            disabled={submitting}
                            icon="solar:close-circle-broken"
                            onClick={() => {
                              setForm(formFrom(sections, configData));
                              setIsEditing(false);
                            }}
                          >
                            Cancel
                          </AppButton>
                        )}
                        <AppButton
                          key="save"
                          type="submit"
                          variant="primary"
                          size="sm"
                          loading={submitting}
                          icon="solar:diskette-broken"
                          {...guideAnchor(
                            resolvedGuideId
                              ? `${resolvedGuideId}.save`
                              : undefined
                          )}
                        >
                          Save Configuration
                        </AppButton>
                      </>
                    ) : (
                      <>
                        {can.auditViewModel && api.modelHistory && (
                          <AppButton
                            variant="outline-secondary"
                            size="sm"
                            icon="solar:history-broken"
                            onClick={historyModal.show}
                          >
                            Model History
                          </AppButton>
                        )}
                        {can.update && (
                          <AppButton
                            key="edit"
                            variant="primary"
                            size="sm"
                            icon="solar:pen-2-broken"
                            onClick={() => setIsEditing(true)}
                          >
                            Edit Configuration
                          </AppButton>
                        )}
                      </>
                    )}
                  </div>
                </CardHeader>
                <CardBody className="p-4">
                  <Row className="g-4">
                    {sections.map((section) => (
                      <SectionBlock key={section.title} section={section}>
                        {section.fields.map((field) => (
                          <Col md={field.width || 4} key={field.key}>
                            <Form.Group>
                              <Form.Label className="text-muted fs-12 mb-1">
                                {field.label}{' '}
                                {field.required && (
                                  <span className="text-danger">*</span>
                                )}
                              </Form.Label>
                              {!isEditing ? (
                                <ReadValue
                                  field={field}
                                  config={configData}
                                  options={optionsFor(field)}
                                />
                              ) : field.kind === 'number' ? (
                                <Form.Control
                                  type="number"
                                  step="0.001"
                                  min="0"
                                  size="sm"
                                  value={form[field.key] ?? ''}
                                  onChange={(e) =>
                                    setForm((f) => ({
                                      ...f,
                                      [field.key]: e.target.value,
                                    }))
                                  }
                                />
                              ) : field.kind === 'accounts' ? (
                                <SearchableCheckboxList
                                  items={optionsFor(field).map((o) => ({
                                    id: String(o.value),
                                    name: o.label,
                                  }))}
                                  selectedIds={(form[field.key] || []).map(
                                    String
                                  )}
                                  onToggle={(id) =>
                                    setForm((f) => {
                                      const current = (
                                        f[field.key] || []
                                      ).map(String);
                                      return {
                                        ...f,
                                        [field.key]: current.includes(id)
                                          ? current.filter((v) => v !== id)
                                          : [...current, id],
                                      };
                                    })
                                  }
                                  placeholder={`Select ${field.label}`}
                                  showIdBadge={false}
                                />
                              ) : field.kind === 'text' ? (
                                <Form.Control
                                  type="text"
                                  size="sm"
                                  value={form[field.key] ?? ''}
                                  onChange={(e) =>
                                    setForm((f) => ({
                                      ...f,
                                      [field.key]: e.target.value,
                                    }))
                                  }
                                />
                              ) : (
                                <UniversalSearchableDropdown
                                  options={optionsFor(field)}
                                  value={
                                    form[field.key]
                                      ? String(form[field.key])
                                      : ''
                                  }
                                  onChange={(val) =>
                                    setForm((f) => ({
                                      ...f,
                                      [field.key]: val || '',
                                    }))
                                  }
                                  placeholder={`Select ${field.label}`}
                                  showIcon={false}
                                />
                              )}
                              {field.help && (
                                <Form.Text className="text-muted fs-11">
                                  {field.help}
                                </Form.Text>
                              )}
                            </Form.Group>
                          </Col>
                        ))}
                      </SectionBlock>
                    ))}
                  </Row>
                </CardBody>
              </Card>
            </Form>
          )}
        </Col>
      </Row>

      <HistoryViewModal
        show={historyModal.open}
        onHide={historyModal.hide}
        fetchData={api.modelHistory}
      />
    </ModuleGuard>
  );
};

const SectionBlock = ({ section, children }) => (
  <>
    <Col md={12} className="mt-3">
      <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-1">
        <IconifyIcon
          icon={section.icon || 'solar:wallet-money-broken'}
          className="text-primary fs-20"
        />
        <h6 className="text-primary mb-0 fw-bold">{section.title}</h6>
      </div>
      {section.description && (
        <div className="text-muted fs-12 mt-1">{section.description}</div>
      )}
    </Col>
    {children}
  </>
);

export default CompanyConfigPage;
