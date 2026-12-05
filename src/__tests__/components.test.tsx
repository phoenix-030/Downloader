import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { EmptyState } from '@/components/common/EmptyState';
import { ProgressBar } from '@/components/common/ProgressBar';

describe('Common UI Components', () => {
  test('renders EmptyState with title and subtitle', async () => {
    const { getByText } = await render(
      <ThemeProvider mode="dark">
        <EmptyState
          icon={null}
          title="No Downloads"
          subtitle="Start browsing to save media."
        />
      </ThemeProvider>
    );
    expect(getByText('No Downloads')).toBeTruthy();
    expect(getByText('Start browsing to save media.')).toBeTruthy();
  });

  test('renders ProgressBar without crashing on out-of-range values', async () => {
    const { toJSON } = await render(
      <ThemeProvider mode="dark">
        <ProgressBar progress={1.5} />
      </ThemeProvider>
    );
    expect(toJSON()).toBeTruthy();
  });
});
