'use client';

import { useEffect, useState } from 'react';

/**
 * Debounces a form/search value by the specified delay in milliseconds.
 */
export function useFormDebounce<T>(value: T, delay = 400): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export default useFormDebounce;
