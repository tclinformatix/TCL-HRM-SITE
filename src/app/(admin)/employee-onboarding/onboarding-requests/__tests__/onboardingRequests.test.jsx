import { beforeEach, describe, expect, it, vi } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { http } from '@/utils/httpClient';

import { ONBOARDING_REQUESTS_CONFIG, onboardingRequestUrl } from '../config/module.config';
import { buildRequestSummarySections } from '../config/detail.config';
import { buildOnboardingBulkActionConfig, describeSelection } from '../config/bulkAction.config';
import { buildNewEmployeeSections } from '../components/RequestedChanges';
import { decideInBatches, onboardingRequestApi } from '../utils/onboardingRequestApi';

const BASE = ONBOARDING_REQUESTS_CONFIG.apiBasePath;
const rowsOf = (count) =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    employee_code: `E${index + 1}`,
    employee_name: `Name ${index + 1}`,
    request_type: index % 2 ? 'Update' : 'New',
  }));

describe('Onboarding Requests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ONBOARDING_REQUESTS_CONFIG);

  it('calls the request endpoints', async () => {
    const get = vi.spyOn(http, 'get').mockResolvedValue([]);
    const patch = vi.spyOn(http, 'patch').mockResolvedValue({});
    const post = vi.spyOn(http, 'post').mockResolvedValue({});

    await onboardingRequestApi.pendingForEmployee('TCL1');
    expect(get).toHaveBeenCalledWith(`${BASE}/pending-for-employee/`, {
      params: { employee_id: 'TCL1' },
    });
    const form = new FormData();
    await onboardingRequestApi.resubmit(5, form);
    expect(patch).toHaveBeenCalledWith(`${BASE}/5/resubmit/`, form);
    await onboardingRequestApi.resend(5);
    expect(post).toHaveBeenCalledWith(`${BASE}/5/resend/`);
    expect(onboardingRequestUrl(5, 1)).toBe('/employee-onboarding/onboarding-requests/5?company=1');
  });

  it('decides in batches, and a failed batch does not stop the next one', async () => {
    const post = vi
      .spyOn(http, 'post')
      .mockImplementationOnce(async (_url, body) => ({
        results: body.request_ids.map((id) => ({ request_id: id, success: id !== 1 })),
      }))
      .mockRejectedValueOnce(new Error('Gateway timeout'))
      .mockImplementationOnce(async (_url, body) => ({
        results: body.request_ids.map((id) => ({ request_id: id, success: true })),
      }));
    const onProgress = vi.fn();
    const outcome = await decideInBatches({
      action: 'approve',
      rows: rowsOf(5),
      comment: 'ok',
      onProgress,
      batchSize: 2,
    });

    expect(post.mock.calls.map(([, body]) => body.request_ids)).toEqual([[1, 2], [3, 4], [5]]);
    expect(onProgress.mock.calls).toEqual([[0, 5], [2, 5], [4, 5]]);
    expect(outcome).toMatchObject({ succeededCount: 2, failedCount: 3 });
    expect(outcome.items[2]).toMatchObject({ request_id: 3, message: 'Gateway timeout' });
  });

  it('requires a comment only to reject', () => {
    const rows = rowsOf(3);
    expect(describeSelection(rows)).toBe('3 requests (2 New, 1 Update)');
    expect(buildOnboardingBulkActionConfig({ action: 'reject', rows }).commentField.required).toBe(true);
    expect(buildOnboardingBulkActionConfig({ action: 'approve', rows }).commentField.required).toBe(false);
  });

  it('shows documents as downloads and everything else as text', () => {
    const [section] = buildNewEmployeeSections([
      {
        index: 0,
        section: 'bank_information',
        label: 'Bank Information',
        action: 'create',
        fields: [
          { name: 'bank_name', label: 'Bank Name', new: 'City Bank' },
          {
            name: 'bank_document',
            label: 'Bank Document',
            is_file: true,
            new_name: 'cheque.pdf',
            new_url: 'http://x/c',
          },
        ],
      },
    ]);
    expect(section.fields[0]).toMatchObject({ label: 'Bank Name', value: 'City Bank' });
    expect(section.fields[1]).toMatchObject({ type: 'download', value: 'http://x/c', fileName: 'cheque.pdf' });
  });

  it('adds the decision once there is one', () => {
    const labels = (record) => buildRequestSummarySections(record)[0].fields.map((f) => f.label);
    expect(labels({ status: 'Pending' })).not.toContain('Comment');
    expect(
      labels({ status: 'Rejected', decided_at: '2026-01-01', decision_comment: 'No photo' })
    ).toEqual(expect.arrayContaining(['Rejected By', 'Rejected On', 'Comment']));
  });
});
