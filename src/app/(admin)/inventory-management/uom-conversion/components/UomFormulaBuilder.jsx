'use client';

import { Col, Form, Row } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import { AppButton, IconifyIcon } from '@/core';
import {
  applyMaxDecimals,
  isFormulaError,
  substituteTestValues,
} from '../utils/formulaEvaluator';

/**
 * Interactive Formula & Inverse Formula Builder with live variable sandbox and token keypad.
 */
export default function UomFormulaBuilder({
  control,
  errors = {},
  watchedFormula = '',
  watchedInverse = '',
  formulaTestResult = '—',
  inverseTestResult = '—',
  fromUomSymbol = '',
  toUomSymbol = '',
  activeField = 'formula',
  onSelectField,
  variableTypes = {},
  operatorTypes = {},
  allowedFunctions = {},
  testValues = {},
  onChangeTestValue,
  onInsertToken,
  submitting = false,
}) {
  return (
    <>
      <Col lg={7}>
        <div className="d-flex flex-column gap-3">
          {/* Forward Formula */}
          <div
            className={`p-3 rounded border ${
              activeField === 'formula' ? 'border-primary bg-white shadow-sm' : 'bg-light'
            }`}
            onClick={() => onSelectField?.('formula')}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <Form.Label className="mb-0 fw-semibold">
                Forward Formula <span className="text-danger">*</span>
                {fromUomSymbol && toUomSymbol ? (
                  <span className="text-muted fw-normal fs-12 ms-2">
                    ({fromUomSymbol} → {toUomSymbol})
                  </span>
                ) : null}
              </Form.Label>
              <span
                className={`badge ${
                  isFormulaError(formulaTestResult)
                    ? 'bg-danger-subtle text-danger'
                    : 'bg-primary-subtle text-primary'
                } font-monospace`}
              >
                Result: {formulaTestResult}
              </span>
            </div>
            <Controller
              name="formula"
              control={control}
              render={({ field }) => (
                <Form.Control
                  {...field}
                  id="uom-conv-formula-input"
                  type="text"
                  className="font-monospace"
                  placeholder="e.g. x * 1000"
                  onFocus={() => onSelectField?.('formula')}
                  isInvalid={Boolean(errors.formula)}
                  disabled={submitting}
                />
              )}
            />
            {errors.formula?.message && (
              <div className="text-danger small mt-1">{errors.formula.message}</div>
            )}
            {watchedFormula ? (
              <div className="text-muted fs-11 font-monospace mt-1">
                Preview: {substituteTestValues(watchedFormula, testValues)} ={' '}
                <strong>{formulaTestResult}</strong>
              </div>
            ) : null}
          </div>

          {/* Inverse Formula */}
          <div
            className={`p-3 rounded border ${
              activeField === 'inverse_formula'
                ? 'border-primary bg-white shadow-sm'
                : 'bg-light'
            }`}
            onClick={() => onSelectField?.('inverse_formula')}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <Form.Label className="mb-0 fw-semibold">
                Inverse Formula <span className="text-danger">*</span>
                {fromUomSymbol && toUomSymbol ? (
                  <span className="text-muted fw-normal fs-12 ms-2">
                    ({toUomSymbol} → {fromUomSymbol})
                  </span>
                ) : null}
              </Form.Label>
              <span
                className={`badge ${
                  isFormulaError(inverseTestResult)
                    ? 'bg-danger-subtle text-danger'
                    : 'bg-success-subtle text-success'
                } font-monospace`}
              >
                Result: {inverseTestResult}
              </span>
            </div>
            <Controller
              name="inverse_formula"
              control={control}
              render={({ field }) => (
                <Form.Control
                  {...field}
                  id="uom-conv-inverse-input"
                  type="text"
                  className="font-monospace"
                  placeholder="e.g. x / 1000"
                  onFocus={() => onSelectField?.('inverse_formula')}
                  isInvalid={Boolean(errors.inverse_formula)}
                  disabled={submitting}
                />
              )}
            />
            {errors.inverse_formula?.message && (
              <div className="text-danger small mt-1">{errors.inverse_formula.message}</div>
            )}
            {watchedInverse ? (
              <div className="text-muted fs-11 font-monospace mt-1">
                Preview: {substituteTestValues(watchedInverse, testValues)} ={' '}
                <strong>{inverseTestResult}</strong>
              </div>
            ) : null}
          </div>

          {/* Live Test Values */}
          {Object.keys(variableTypes).length > 0 && (
            <div className="p-2 px-3 rounded border bg-light-subtle">
              <div className="fs-11 fw-semibold text-muted text-uppercase mb-2">
                Test Variable Inputs (Live Sandbox)
              </div>
              <Row className="g-2">
                {Object.entries(variableTypes).map(([key, label]) => (
                  <Col xs={6} sm={4} key={key}>
                    <Form.Label className="fs-11 mb-1">
                      <span className="font-monospace fw-bold text-primary">{key}</span>{' '}
                      <span className="text-muted">({label})</span>
                    </Form.Label>
                    <Form.Control
                      size="sm"
                      type="number"
                      step="any"
                      value={testValues[key] ?? ''}
                      onChange={(e) => onChangeTestValue?.(key, applyMaxDecimals(e.target.value))}
                    />
                  </Col>
                ))}
              </Row>
            </div>
          )}
        </div>
      </Col>

      {/* Interactive Token Keypad */}
      <Col lg={5}>
        <div className="p-3 rounded border bg-light h-100 d-flex flex-column gap-3">
          <div className="d-flex align-items-center justify-content-between">
            <span className="fw-semibold fs-13 d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:calculator-broken" className="fs-16 text-primary" />
              Formula Builder
            </span>
            <span className="badge bg-secondary-subtle text-secondary fs-11">
              Target: {activeField === 'formula' ? 'Forward' : 'Inverse'}
            </span>
          </div>

          {Object.keys(variableTypes).length > 0 && (
            <div>
              <div className="text-muted fw-semibold fs-11 text-uppercase mb-1">Variables</div>
              <div className="d-flex flex-wrap gap-1">
                {Object.entries(variableTypes).map(([key, label]) => (
                  <AppButton
                    key={key}
                    size="sm"
                    variant="outline-primary"
                    type="button"
                    onClick={() => onInsertToken?.(key)}
                    title={String(label)}
                    className="font-monospace py-1 px-2"
                  >
                    {key}
                  </AppButton>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-muted fw-semibold fs-11 text-uppercase mb-1">Operators</div>
            <div className="d-flex flex-wrap gap-1">
              {Object.entries(operatorTypes).map(([key, label]) => (
                <AppButton
                  key={key}
                  size="sm"
                  variant="outline-secondary"
                  type="button"
                  onClick={() => onInsertToken?.(` ${key} `)}
                  title={String(label)}
                  className="font-monospace py-1 px-2"
                >
                  {key}
                </AppButton>
              ))}
              {['(', ')', ', '].map((tok) => (
                <AppButton
                  key={tok}
                  size="sm"
                  variant="outline-secondary"
                  type="button"
                  onClick={() => onInsertToken?.(tok)}
                  className="font-monospace py-1 px-2"
                >
                  {tok.trim()}
                </AppButton>
              ))}
            </div>
          </div>

          {Object.keys(allowedFunctions).length > 0 && (
            <div>
              <div className="text-muted fw-semibold fs-11 text-uppercase mb-1">
                Allowed Functions
              </div>
              <div className="d-flex flex-wrap gap-1">
                {Object.entries(allowedFunctions).map(([key, label]) => (
                  <AppButton
                    key={key}
                    size="sm"
                    variant="outline-info"
                    type="button"
                    onClick={() => onInsertToken?.(`${key}(`)}
                    title={String(label)}
                    className="font-monospace py-1 px-2"
                  >
                    {key}()
                  </AppButton>
                ))}
              </div>
            </div>
          )}
        </div>
      </Col>
    </>
  );
}
