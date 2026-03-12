import { useState, useCallback } from "react";
import { toast } from "sonner";

/**
 * Custom hook for handling API calls and server actions.
 * @param {Function} cb - The async function/server action to execute.
 */
const useFetch = (cb) => {
  const [data, setData] = useState(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fn = useCallback(
    async (...args) => {
      // Prevent execution if callback is missing
      if (!cb) return;

      setLoading(true);
      setError(null);

      try {
        const response = await cb(...args);
        setData(response);
        setError(null);
        return response; // Return data for immediate use in the calling component
      } catch (err) {
        const errorMessage = err?.message || "An unexpected error occurred";
        setError(err);
        toast.error(errorMessage);
        throw err; // Re-throw so the caller can handle specific logic if needed
      } finally {
        setLoading(false);
      }
    },
    [cb]
  );

  // Added a clear function to manually reset states if needed
  const clear = useCallback(() => {
    setData(undefined);
    setError(null);
    setLoading(false);
  }, []);

  return { data, loading, error, fn, setData, clear };
};

export default useFetch;