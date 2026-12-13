import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tabs } from '../../src/components/Tabs.jsx';

describe('Tabs', () => {
  const sampleTabs = [
    { id: 'overview', label: 'Overview', panelId: 'panel-overview' },
    { id: 'jobs', label: 'Jobs', panelId: 'panel-jobs' },
    { id: 'apps', label: 'Applications', panelId: 'panel-apps' },
  ];

  it('manages ARIA selected state, click switching, and ArrowLeft/ArrowRight/Home/End keyboard navigation', async () => {
    const user = userEvent.setup();

    const TabsHarness = () => {
      const [active, setActive] = useState('overview');
      return (
        <div>
          <Tabs tabs={sampleTabs} activeTab={active} onChange={setActive} ariaLabel="Dashboard sections" />
          <div id={`panel-${active}`} role="tabpanel">
            Active panel: {active}
          </div>
        </div>
      );
    };

    render(<TabsHarness />);

    const overviewTab = screen.getByRole('tab', { name: 'Overview' });
    const jobsTab = screen.getByRole('tab', { name: 'Jobs' });
    const appsTab = screen.getByRole('tab', { name: 'Applications' });

    expect(overviewTab).toHaveAttribute('aria-selected', 'true');
    expect(overviewTab).toHaveAttribute('tabindex', '0');
    expect(jobsTab).toHaveAttribute('aria-selected', 'false');
    expect(jobsTab).toHaveAttribute('tabindex', '-1');

    overviewTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(jobsTab).toHaveFocus();
    expect(jobsTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{End}');
    expect(appsTab).toHaveFocus();
    expect(appsTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(overviewTab).toHaveFocus();
    expect(overviewTab).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowLeft}');
    expect(appsTab).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Active panel: apps');

    await user.click(jobsTab);
    expect(jobsTab).toHaveAttribute('aria-selected', 'true');
  });
});
