"use client";

import { useState } from "react";

export default function TestSimple() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const testAPI = async (endpoint) => {
    setLoading(true);
    try {
      console.log(`Testing ${endpoint}...`);
      const response = await fetch(endpoint);
      const data = await response.json();
      console.log(`${endpoint} response:`, data);
      setResult({ endpoint, data, status: response.status });
    } catch (error) {
      console.error(`${endpoint} error:`, error);
      setResult({ endpoint, error: error.message, status: 'ERROR' });
    } finally {
      setLoading(false);
    }
  };

  const testAll = async () => {
    await testAPI('/api/debug-investments');
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Simple API Test</h1>
      
      <button
        onClick={testAll}
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded mb-6 disabled:opacity-50"
      >
        {loading ? "Testing..." : "Test All APIs"}
      </button>

      {result && (
        <div className="space-y-4">
          <div className="bg-gray-50 p-4 rounded">
            <h2 className="font-bold mb-2">API Test Result:</h2>
            <div className="space-y-2">
              <div><strong>Endpoint:</strong> {result.endpoint}</div>
              <div><strong>Status:</strong> {result.status}</div>
            </div>
            
            {result.error ? (
              <div className="bg-red-100 p-3 rounded mt-3">
                <strong>Error:</strong> {result.error}
              </div>
            ) : (
              <div className="mt-3">
                <details>
                  <summary className="cursor-pointer font-bold">View Response Data</summary>
                  <pre className="text-xs mt-2 overflow-auto bg-gray-900 text-green-400 p-3 rounded">
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-8 bg-yellow-50 p-4 rounded">
        <h2 className="font-bold mb-2">Manual Test Instructions:</h2>
        <ol className="list-decimal space-y-2">
          <li>Open browser developer tools (F12)</li>
          <li>Go to Console tab</li>
          <li>Click "Test All APIs" button above</li>
          <li>Check console for detailed logs</li>
          <li>Look for any authentication errors</li>
        </ol>
      </div>
    </div>
  );
}
