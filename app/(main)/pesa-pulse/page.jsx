"use client";

import { useState, useEffect } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  ChevronUp,
  ChevronDown,
  Activity,
  Zap,
  Shield,
  Target,
  Wallet,
  BarChart3,
  PiggyBank
} from "lucide-react";

import { getUserBalance, generateFinancialInsights } from "@/actions/investment";
import { getFinancialHealthScore } from "@/actions/financial-health";

export default function PesaPulse() {
  const [marketData, setMarketData] = useState(null);
  const [userFinances, setUserFinances] = useState(null);
  const [insights, setInsights] = useState(null);
  const [healthScore, setHealthScore] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeDashboard();
  }, []);

  /**
   * MASTER INITIALIZER
   * Loads everything in parallel
   */
  const initializeDashboard = async () => {
    try {
      const [market, user, aiInsights, health] = await Promise.all([
        fetchPesaPulseData(),
        fetchUserData(),
        fetchInsights(),
        fetchHealthScore()
      ]);

      setMarketData(market);
      setUserFinances(user);
      setInsights(aiInsights);
      setHealthScore(health);
    } catch (err) {
      console.error("Initialization error:", err);
    }

    setLoading(false);
  };

  /**
   * MARKET DATA FETCH
   */
  const fetchPesaPulseData = async () => {
    const mockMarketData = {
      forexRates: {
        "USD/KES": { rate: 147.50, change: 0.8, trend: "up" },
        "EUR/KES": { rate: 159.20, change: -0.3, trend: "down" },
        "GBP/KES": { rate: 178.92, change: -0.5, trend: "down" }
      },
      nsePerformance: {
        "NSE 20": { index: 1845.32, change: 1.2, trend: "up" },
        "NSE 25": { index: 3124.67, change: -0.8, trend: "down" },
        "All Share": { index: 156.78, change: 0.5, trend: "up" }
      },
      governmentBonds: {
        "91-Day T-Bill": { rate: 16.2, change: 0.1, trend: "up" },
        "182-Day T-Bill": { rate: 16.5, change: 0.2, trend: "up" },
        "364-Day T-Bill": { rate: 16.8, change: 0.1, trend: "up" }
      },
      inflationData: {
        current: 5.7,
        previous: 5.9,
        trend: "down",
        category: {
          food: 7.2,
          transport: 6.1,
          housing: 4.8,
          utilities: 5.3
        }
      },
      mpesaStats: {
        dailyTransactions: "KES 15.2B",
        activeUsers: "32.5M",
        monthlyGrowth: "2.3%"
      }
    };

    return mockMarketData;
  };

  /**
   * USER FINANCE FETCH
   */
  const fetchUserData = async () => {
    try {
      const result = await getUserBalance();

      if (!result.success) return null;

      return {
        totalBalance: result.totalBalance,
        accountCount: result.accountCount,
        currency: result.currency
      };
    } catch (err) {
      console.error("User finance error:", err);
      return null;
    }
  };

  /**
   * AI INSIGHTS
   */
  const fetchInsights = async () => {
    try {
      const result = await generateFinancialInsights();

      if (!result.success) return null;

      return result.insights;
    } catch (err) {
      console.error("Insight error:", err);
      return null;
    }
  };

  /**
   * FINANCIAL HEALTH
   */
  const fetchHealthScore = async () => {
    try {
      const result = await getFinancialHealthScore();

      if (!result.success) return null;

      return result;
    } catch (err) {
      console.error("Health score error:", err);
      return null;
    }
  };

  /**
   * LOADING STATE
   */
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  /**
   * SAFE DATA FALLBACK
   */
  const safeMarket = marketData || {};
  const safeInflation = safeMarket?.inflationData || { category: {} };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Pesa Pulse
          </h1>
          <p className="text-gray-600">
            Real-time Kenyan financial market insights
          </p>
        </div>
        <Badge variant="outline" className="text-green-600 border-green-600">
          Live • {new Date().toLocaleTimeString()}
        </Badge>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Balance
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              KES {userFinances?.totalBalance?.toLocaleString() || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Across {userFinances?.accountCount || 0} accounts
            </p>
          </CardContent>
        </Card>

        {/* HEALTH SCORE */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Wealth Health
            </CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {healthScore?.score || 0}
            </div>
            <Progress
              value={healthScore?.score || 0}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {healthScore?.level || "Calculating..."}
            </p>
          </CardContent>
        </Card>

        {/* MARKET SENTIMENT */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Market Sentiment
            </CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              Positive
            </div>
            <p className="text-xs text-muted-foreground">
              Based on NSE performance
            </p>
          </CardContent>
        </Card>

        {/* INVESTMENT READY */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Investment Ready
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">
              KES {userFinances?.totalBalance?.toLocaleString() || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Available for opportunities
            </p>
          </CardContent>
        </Card>
      </div>

      {/* MARKET CARDS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Forex Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5"/>
              Foreign Exchange Rates
            </CardTitle>
            <CardDescription>
              Live KES exchange rates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {safeMarket?.forexRates &&
                Object.entries(safeMarket.forexRates).map(([pair,data])=>(
                  <div
                    key={pair}
                    className="flex justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <div className="font-semibold">{pair}</div>
                      <div className="text-2xl font-bold">
                        {data.rate}
                      </div>
                    </div>
                    <div className={data.trend==="up"?"text-green-600":"text-red-600"}>
                      {data.trend==="up"
                        ? <ChevronUp className="h-4 w-4"/>
                        : <ChevronDown className="h-4 w-4"/>}
                      {Math.abs(data.change)}%
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* NSE Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5"/>
              Nairobi Securities Exchange
            </CardTitle>
            <CardDescription>
              Real-time NSE performance data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              {safeMarket?.nsePerformance &&
                Object.entries(safeMarket.nsePerformance).map(([index,data])=>(
                  <div key={index} className="p-4 border rounded-lg flex justify-between">
                    <div>
                      <div className="font-semibold">{index}</div>
                      <div className="text-2xl font-bold">
                        {data.index}
                      </div>
                    </div>
                    <div className={data.trend==="up"?"text-green-600":"text-red-600"}>
                      {data.trend==="up"
                        ? <ChevronUp className="h-4 w-4"/>
                        : <ChevronDown className="h-4 w-4"/>}
                      {Math.abs(data.change)}%
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* Bonds Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5"/>
              Government Treasury Bills
            </CardTitle>
            <CardDescription>
              Current CBK Treasury bill rates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {safeMarket?.governmentBonds &&
                Object.entries(safeMarket.governmentBonds).map(([bill,data])=>(
                  <div key={bill} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <div className="font-semibold">{bill}</div>
                      <div className="text-sm text-gray-600">Annual yield</div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-indigo-600">{data.rate}%</div>
                      <div className={data.trend==="up"?"text-green-600":"text-red-600"}>
                        {data.trend==="up"
                          ? <ChevronUp className="h-3 w-3"/>
                          : <ChevronDown className="h-3 w-3"/>}
                        +{data.change}%
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* Inflation Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5"/>
              Inflation Trends
            </CardTitle>
            <CardDescription>
              Kenya National Bureau of Statistics inflation data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between mb-2">
                  <span>Overall Inflation</span>
                  <Badge>
                    {safeInflation.current}%
                  </Badge>
                </div>
                <Progress value={safeInflation.current}/>
                <div className="text-sm text-gray-600 mt-2">
                  Previous: {safeInflation.previous}%
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-3">Category Breakdown</h4>
                {Object.entries(safeInflation.category).map(([cat,val])=>(
                  <div key={cat} className="flex justify-between py-1">
                    <span className="capitalize">{cat}</span>
                    <Badge variant="outline">{val}%</Badge>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Insights Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PiggyBank className="h-5 w-5"/>
              Financial Insights
            </CardTitle>
            <CardDescription>
              AI-powered financial insights and opportunities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h4 className="font-semibold">Market Opportunities</h4>
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <h5 className="font-semibold text-green-800">High-Yield T-Bills</h5>
                    <p className="text-sm text-green-700">
                      Current 364-day T-Bill rates at 16.8% offer attractive risk-adjusted returns
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <h5 className="font-semibold text-blue-800">Dollar Cost Averaging</h5>
                    <p className="text-sm text-blue-700">
                      KES strengthening trend makes this ideal for USD investments
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <h4 className="font-semibold">Risk Alerts</h4>
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h5 className="font-semibold text-yellow-800">Inflation Watch</h5>
                    <p className="text-sm text-yellow-700">
                      Food inflation at 7.2% may impact household budgets
                    </p>
                  </div>
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <h5 className="font-semibold text-red-800">Currency Volatility</h5>
                    <p className="text-sm text-red-700">
                      USD/KES showing increased volatility - consider hedging
                    </p>
                  </div>
                </div>
              </div>
              {insights?.map((insight,i)=>(
                <div key={i} className="border rounded-lg p-3 mb-2 bg-blue-50">
                  <h4 className="font-semibold">
                    {insight.title}
                  </h4>
                  <p className="text-sm">
                    {insight.description}
                  </p>
                  <p className="text-xs font-medium mt-1">
                    Action: {insight.action}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}