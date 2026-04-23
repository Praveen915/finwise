'use client';

/**
 * hooks/useApi.js
 * Generic data-fetching hook with loading/error/refetch state.
 */

import { useState, useEffect, useCallback } from 'react';

/**
 * Fetch data from an API endpoint with automatic error handling.
 * @param {string|null} url  - API endpoint. Pass null to skip fetching.
 * @param {Object} options   - fetch options + extra config
 */
export function useApi(url, options = {}) {
  const { dependencies = [], skip = false, ...fetchOptions } = options;

  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(!skip && !!url);
  const [error,   setError]   = useState(null);

  const fetchData = useCallback(async () => {
    if (!url || skip) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url, {
        credentials: 'include',
        ...fetchOptions,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, skip, ...dependencies]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

/**
 * Imperative fetch helper — for mutations (POST, PUT, DELETE).
 * Returns a function that performs the request and returns { data, error }.
 */
export function useApiMutation() {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const mutate = useCallback(async (url, options = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        ...options,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return { data, error: null };
    } catch (err) {
      setError(err.message);
      return { data: null, error: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  return { mutate, loading, error };
}
