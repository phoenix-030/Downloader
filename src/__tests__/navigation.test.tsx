import React from 'react';
import { renderRouter } from 'expo-router/testing-library';
import { Text, View } from 'react-native';
import TabsLayout from '@/app/(tabs)/_layout';
import HomeScreen from '@/app/(tabs)/index';
import { ThemeProvider } from '@/theme/ThemeProvider';

describe('Navigation & TabsLayout', () => {
  test('renders TabsLayout and all 5 tabs without runtime errors', async () => {
    const Dummy = ({ label }: { label: string }) => (
      <View>
        <Text>{label}</Text>
      </View>
    );

    const result = await renderRouter(
      {
        '(tabs)/_layout': () => (
          <ThemeProvider mode="dark">
            <TabsLayout />
          </ThemeProvider>
        ),
        '(tabs)/index': () => <HomeScreen />,
        '(tabs)/browser': () => <Dummy label="Browser Screen" />,
        '(tabs)/downloads': () => <Dummy label="Downloads Screen" />,
        '(tabs)/library': () => <Dummy label="Library Screen" />,
        '(tabs)/settings': () => <Dummy label="Settings Screen" />,
      },
      { initialUrl: '/(tabs)' }
    );

    expect(await result.findByText('Recent Downloads')).toBeTruthy();
    for (const name of ['YouTube', 'Instagram', 'Facebook', 'TikTok', 'X', 'Pinterest', 'Vimeo']) {
      expect(result.getByRole('button', { name: 'Browse ' + name })).toBeTruthy();
    }
  });
});
