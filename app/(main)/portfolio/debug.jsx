"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function DebugPortfolio() {
  const [debugInfo, setDebugInfo] = useState({});
  const [loading, setLoading] = useState(false);

  const runDebug = async () => {
    setLoading(true);
    try {
      // Test 1: Get debug info from API
      const debugResponse = await fetch('/api/debug-investments');
      const debugData = await debugResponse.json();
      console.log("Debug API response:", debugData);

      setDebugInfo(debugData);

      if (debugData.error) {
        toast.error(`Debug Error: ${debugData.error}`);
      } else if (debugData.investmentsCount === 0) {
        toast.info("No investments found - you can create a test investment below");
      } else {
        toast.success(`Found ${debugData.investmentsCount} investment(s)`);
      }
    } catch (error) {
      console.error("Debug error:", error);
      toast.error("Debug failed - check console");
    } finally {
      setLoading(false);
    }
  };

  const createTestInvestment = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/create-test-investment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      console.log("Test investment result:", result);

      if (result.success) {
        toast.success(`Test investment created! KES ${result.investment.amount} invested from ${result.account.name}`);
        // Refresh debug info
        runDebug();
      } else {
        toast.error(`Failed: ${result.error}`);
      }
    } catch (error) {
      console.error("Test investment error:", error);
      toast.error("Failed to create test investment");
    } finally {
      setLoading(false);
    }
  };

  const createDirectInvestment = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/direct-invest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      console.log("Direct investment result:", result);

      if (result.success) {
        toast.success(`Direct investment created! KES ${result.investment.amount} invested from ${result.account.name}`);
        // Refresh debug info
        runDebug();
      } else {
        toast.error(`Failed: ${result.error}`);
      }
    } catch (error) {
      console.error("Direct investment error:", error);
      toast.error("Failed to create direct investment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Portfolio Debug & Testing</h1>
      
      <div className="flex gap-4 mb-6 flex-wrap">
        <button
          onClick={runDebug}
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg disabled:opacity-50 hover:bg-blue-700"
        >
          {loading ? "Loading..." : "🔍 Check Database"}
        </button>

        <button
          onClick={createTestInvestment}
          disabled={loading}
          className="bg-green-600 text-white px-6 py-3 rounded-lg disabled:opacity-50 hover:bg-green-700"
        >
          {loading ? "Creating..." : "🚀 Create Test Investment"}
        </button>

        <button
          onClick={createDirectInvestment}
          disabled={loading}
          className="bg-purple-600 text-white px-6 py-3 rounded-lg disabled:opacity-50 hover:bg-purple-700"
        >
          {loading ? "Creating..." : "⚡ Direct Investment"}
        </button>
      </div>

      {Object.keys(debugInfo).length > 0 && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-bold text-blue-800">Accounts</h3>
              <p className="text-2xl font-bold text-blue-600">{debugInfo.accountsCount}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <h3 className="font-bold text-green-800">Investments</h3>
              <p className="text-2xl font-bold text-green-600">{debugInfo.investmentsCount}</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <h3 className="font-bold text-purple-800">Transactions</h3>
              <p className="text-2xl font-bold text-purple-600">{debugInfo.transactionsCount}</p>
            </div>
          </div>

          {/* Accounts */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h2 className="font-bold text-lg mb-3">💳 Your Accounts</h2>
            {debugInfo.accounts && debugInfo.accounts.length > 0 ? (
              <div className="space-y-2">
                {debugInfo.accounts.map((account, index) => (
                  <div key={account.id} className="bg-white p-3 rounded border flex justify-between">
                    <div>
                      <span className="font-medium">{account.name}</span>
                      <span className="ml-2 text-sm text-gray-500">({account.type})</span>
                    </div>
                    <span className="font-bold text-green-600">KES {parseFloat(account.balance).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-red-600">No accounts found</p>
            )}
          </div>

          {/* Investments */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h2 className="font-bold text-lg mb-3">📊 Your Investments</h2>
            {debugInfo.investments && debugInfo.investments.length > 0 ? (
              <div className="space-y-2">
                {debugInfo.investments.map((investment, index) => (
                  <div key={investment.id} className="bg-white p-3 rounded border">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium">Opportunity #{investment.opportunityId}</div>
                        <div className="text-sm text-gray-500">Status: {investment.status}</div>
                        <div className="text-sm text-gray-500">Created: {new Date(investment.createdAt).toLocaleDateString()}</div>
                        <div className="text-sm text-blue-600">Has Transaction: {investment.hasTransaction ? "✅" : "❌"}</div>
                        {investment.transactionAccountId && (
                          <div className="text-sm text-purple-600">Transaction Account: {investment.transactionAccountId}</div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg">KES {parseFloat(investment.amount).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-orange-600">No investments found - click "Create Test Investment" to add one</p>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h2 className="font-bold text-lg mb-3">💰 Recent Transactions</h2>
            {debugInfo.recentTransactions && debugInfo.recentTransactions.length > 0 ? (
              <div className="space-y-2">
                {debugInfo.recentTransactions.map((tx, index) => (
                  <div key={tx.id} className="bg-white p-3 rounded border flex justify-between">
                    <div>
                      <div className="font-medium">{tx.description || "No description"}</div>
                      <div className="text-sm text-gray-500">{tx.category} • {new Date(tx.date).toLocaleDateString()}</div>
                    </div>
                    <div className={`font-bold ${tx.type === 'INCOME' ? 'text-green-600' : 'text-red-600'}`}>
                      {tx.type === 'INCOME' ? '+' : '-'}KES {parseFloat(tx.amount).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">No recent transactions</p>
            )}
          </div>

          {/* Raw Debug Data */}
          <details className="bg-gray-50 p-4 rounded-lg">
            <summary className="font-bold cursor-pointer">🔧 Raw Debug Data</summary>
            <pre className="text-xs mt-3 overflow-auto bg-gray-900 text-green-400 p-3 rounded">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
}
