// @vitest-environment jsdom
import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import applicationTemplateApi, { MODULE_CONFIG, MODULE_LOAN } from '@/utils/applicationTemplateApi';
import GeneralSettingsCard from '@/components/application-templates/GeneralSettingsCard';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const SETTINGS = {
  id: 1,
  configured: true,
  enforce_default_template: true,
  enable_interest: true,
  settlement_interest_method: 'SCHEDULED',
};

describe('GeneralSettingsCard: the settlement interest choice', () => {
  let container;
  let root;

  const render = (settings) =>
    act(async () => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <GeneralSettingsCard
            moduleConfig={MODULE_CONFIG[MODULE_LOAN]}
            companyId="5"
            settings={settings}
            canUpdate
            onSaved={vi.fn()}
          />
        </QueryClientProvider>
      );
    });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('shows the saved method in words, only while the company charges interest', async () => {
    await render(SETTINGS);
    expect(container.textContent).toContain('All interest left on the schedule');
    await render({ ...SETTINGS, enable_interest: false });
    expect(container.textContent).not.toContain('Interest when a loan is settled early');
  });

  it('saves the method as it is, not as true or false', async () => {
    const save = vi.spyOn(applicationTemplateApi, 'saveSettings').mockResolvedValue(SETTINGS);
    await render(SETTINGS);
    await act(async () => container.querySelector('#setting-enforce_default_template').click());
    const button = [...container.querySelectorAll('button')].find((el) =>
      /save/i.test(el.textContent)
    );
    await act(async () => button.click());
    expect(JSON.stringify(save.mock.calls)).toContain('"settlement_interest_method":"SCHEDULED"');
    expect(JSON.stringify(save.mock.calls)).toContain('"enforce_default_template":false');
  });
});
