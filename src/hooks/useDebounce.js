import { useState, useEffect } from 'react';

/**
 * Delays updating a value until after a specified wait time.
 * Ideal for search inputs to avoid excessive filtering or API requests.
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
