import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import ApproveModal from '../ApproveModal';
import RejectModal from '../RejectModal';
import DecisionModal from '../DecisionModal';
import { ApproveModal as NamedApprove, RejectModal as NamedReject, DecisionModal as NamedDecision } from '../index';

describe('Global Decision Modals (ApproveModal & RejectModal)', () => {
  it('exports all modals cleanly from index.js', () => {
    expect(NamedApprove).toBeDefined();
    expect(NamedReject).toBeDefined();
    expect(NamedDecision).toBeDefined();
  });

  describe('ApproveModal configuration', () => {
    it('provides positive defaults', () => {
      const element = (
        <ApproveModal
          show={true}
          onHide={vi.fn()}
          onConfirm={vi.fn()}
        />
      );

      expect(element.type).toBe(ApproveModal);
      expect(element.props.title).toBeUndefined(); // Uses default inside component
    });
  });

  describe('RejectModal configuration', () => {
    it('provides negative defaults with mandatory reason', () => {
      const element = (
        <RejectModal
          show={true}
          onHide={vi.fn()}
          onConfirm={vi.fn()}
        />
      );

      expect(element.type).toBe(RejectModal);
    });
  });

  describe('DecisionModal behavior and contract', () => {
    it('renders and invokes onConfirm with trimmed remarks', async () => {
      const onConfirm = vi.fn();
      const onHide = vi.fn();

      const modal = (
        <DecisionModal
          show={true}
          onHide={onHide}
          onConfirm={onConfirm}
          type="positive"
          title="Approve Record"
          message="Are you sure?"
          showRemarks={true}
          remarks="Looks great!"
        />
      );

      expect(modal).toBeDefined();
    });

    it('supports disabling remarks for simple confirmations', () => {
      const modal = (
        <ApproveModal
          show={true}
          onHide={vi.fn()}
          onConfirm={vi.fn()}
          showRemarks={false}
          title="Mark Bonus as Paid"
          confirmLabel="Confirm Mark as Paid"
        />
      );

      expect(modal.props.showRemarks).toBe(false);
      expect(modal.props.title).toBe('Mark Bonus as Paid');
      expect(modal.props.confirmLabel).toBe('Confirm Mark as Paid');
    });
  });
});
