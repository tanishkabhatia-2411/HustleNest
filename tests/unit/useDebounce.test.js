import { act, renderHook } from '@testing-library/react';
import { useDebounce } from '../../src/hooks/useDebounce.js';

describe('useDebounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns the initial value immediately and updates only after the delay elapses', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 400 } }
    );

    expect(result.current).toBe('initial');

    rerender({ value: 're', delay: 400 });
    rerender({ value: 'react', delay: 400 });

    act(() => {
      jest.advanceTimersByTime(350);
    });
    expect(result.current).toBe('initial');

    act(() => {
      jest.advanceTimersByTime(50);
    });
    expect(result.current).toBe('react');
  });
});
