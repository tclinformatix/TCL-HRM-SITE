import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { ModuleActionModals } from '@/core/hooks/useRecordActions';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';

describe('useRecordActions & ModuleActionModals (Config-Driven Label Logic)', () => {
  it('formats delete message with label when recordLabel is configured as a string', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 10, company_name: 'Acme Corporation' },
      modelName: 'Salary Appraisal Setting',
      recordLabel: 'company_name',
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: {
        open: true,
        show: vi.fn(),
        hide: vi.fn(),
        confirm: vi.fn(),
        submitting: false,
      },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal).toBeDefined();
    expect(deleteModal.props.message).toBe(
      'Are you sure you want to permanently delete salary appraisal setting "Acme Corporation"?'
    );
  });

  it('formats delete message with label when recordLabel is a custom formatter function', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 12, employee_id: 'EMP001', employee_name: 'John Doe' },
      modelName: 'Employee Appraisal',
      recordLabel: (row) => `${row.employee_id} - ${row.employee_name}`,
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: {
        open: true,
        show: vi.fn(),
        hide: vi.fn(),
        confirm: vi.fn(),
        submitting: false,
      },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal).toBeDefined();
    expect(deleteModal.props.message).toBe(
      'Are you sure you want to permanently delete employee appraisal "EMP001 - John Doe"?'
    );
  });

  it('falls back cleanly to generic sentence when no recordLabel is configured (no weak guessing)', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 5, random_key: 'Random Value' },
      modelName: 'Policy Item',
      recordLabel: undefined,
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: {
        open: true,
        show: vi.fn(),
        hide: vi.fn(),
        confirm: vi.fn(),
        submitting: false,
      },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal).toBeDefined();
    expect(deleteModal.props.message).toBe(
      'Are you sure you want to permanently delete this policy item?'
    );
  });

  it('falls back cleanly when recordLabel string points to undefined/null property on record', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 7, policy_name: null },
      modelName: 'Leave Policy',
      recordLabel: 'policy_name',
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: {
        open: true,
        show: vi.fn(),
        hide: vi.fn(),
        confirm: vi.fn(),
        submitting: false,
      },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal).toBeDefined();
    expect(deleteModal.props.message).toBe(
      'Are you sure you want to permanently delete this leave policy?'
    );
  });

  it('formats record history modal title cleanly with label', () => {
    const dummyHistoryApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 10, company_name: 'Acme Corporation' },
      modelName: 'Salary Appraisal Setting',
      recordLabel: 'company_name',
      historyApiFn: dummyHistoryApi,
      deleteConfirmModal: { open: false },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: true },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const historyModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === RecordHistoryModal
    );

    expect(historyModal).toBeDefined();
    expect(historyModal.props.modelName).toBe('Salary Appraisal Setting: Acme Corporation');
  });

  it('formats record history modal title cleanly without label when not configured', () => {
    const dummyHistoryApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 10 },
      modelName: 'Salary Appraisal Setting',
      recordLabel: undefined,
      historyApiFn: dummyHistoryApi,
      deleteConfirmModal: { open: false },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: true },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const historyModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === RecordHistoryModal
    );

    expect(historyModal).toBeDefined();
    expect(historyModal.props.modelName).toBe('Salary Appraisal Setting');
  });

  it('prevents duplicate modelName in delete message if label equals modelName', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 10, title: 'Salary Appraisal Setting' },
      modelName: 'Salary Appraisal Setting',
      recordLabel: 'title', // Returns identical string to modelName
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: { open: true },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal.props.message).toBe(
      'Are you sure you want to permanently delete this salary appraisal setting?'
    );
  });

  it('supports explicit deleteMessage string override', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 10, company_name: 'Acme Corp' },
      modelName: 'Salary Appraisal Setting',
      recordLabel: 'company_name',
      deleteMessage: 'Custom confirmation prompt for this item.',
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: { open: true },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal.props.message).toBe('Custom confirmation prompt for this item.');
  });

  it('supports explicit deleteMessage function override', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 10, code: 'SEC-01', name: 'Security' },
      modelName: 'Department',
      deleteMessage: (record, model) => `Remove department [${record.code}]?`,
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: { open: true },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal.props.message).toBe('Remove department [SEC-01]?');
  });

  it('gracefully handles a throwing recordLabel function without crashing', () => {
    const dummyDeleteApi = vi.fn();
    const mockRecordActions = {
      selectedRecord: { id: 10 },
      modelName: 'Department',
      recordLabel: () => {
        throw new Error('Exploding function');
      },
      deleteApiFn: dummyDeleteApi,
      deleteConfirmModal: { open: true },
      modelHistoryModal: { open: false },
      recordHistoryModal: { open: false },
    };

    const tree = ModuleActionModals({ recordActions: mockRecordActions });
    const deleteModal = React.Children.toArray(tree.props.children).find(
      (c) => c?.type === ActionConfirmModal
    );

    expect(deleteModal.props.message).toBe('Are you sure you want to permanently delete this department?');
  });
});
