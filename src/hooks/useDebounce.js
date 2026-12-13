import { useState, useEffect } from 'react';

/**
 * useDebounce - Returns a debounced copy of `value` that only updates
 * after `delay` milliseconds have elapsed since the last change.
 */
export const useDebounce = (value, delay = 400) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const safeDelay = Number.isFinite(delay) && delay >= 0 ? delay : 400;
    const timerId = setTimeout(() => {
      setDebouncedValue(value);
    }, safeDelay);

    return () => {
      clearTimeout(timerId);
    };
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;
