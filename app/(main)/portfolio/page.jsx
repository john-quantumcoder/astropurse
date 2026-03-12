"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PiggyBank, 
  ArrowUpRight,
  Calendar,
  Target,
  Wallet,
  BarChart3,
  Sparkles,
  RefreshCw,
  Shield,
  Building2,
  Lightbulb,
  RotateCcw
} from "lucide-react";
import { getDisplayInvestments } from "@/actions/simple-display";
import { simulateMarketGrowth } from "@/actions/investment";
import { toast } from "sonner";

export default function Portfolio() {
  const [investments, setInvestments] = useState([]);
  const [totalInvested, setTotalInvested] = useState(0);
  const [totalReturns, setTotalReturns] = useState(0);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    fetchInvestments();
  }, []);

  const fetchInvestments = async () => {
    try {
      console.log("=== Portfolio fetchInvestments START ===");
      
      // For visualization purposes, add dummy investment data based on Soko Scout opportunities
      const dummyInvestments = [
        {
          id: 1,
          opportunityId: 1,
          opportunityName: "Kenya Power Rights Issue",
          opportunityCategory: "stocks",
          opportunityRiskLevel: "medium",
          amount: 5000,
          returns: 925, // 18.5% return
          status: "ACTIVE",
          createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
          accountId: "acc-1"
        },
        {
          id: 2,
          opportunityId: 3,
          opportunityName: "M-Akiba Retail Bond",
          opportunityCategory: "bonds",
          opportunityRiskLevel: "low",
          amount: 10000,
          returns: 1680, // 16.8% return
          status: "ACTIVE",
          createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
          accountId: "acc-2"
        },
        {
          id: 3,
          opportunityId: 2,
          opportunityName: "Cytonn High Yield Fund",
          opportunityCategory: "money-market",
          opportunityRiskLevel: "low",
          amount: 50000,
          returns: 7100, // 14.2% return
          status: "ACTIVE",
          createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000), // 45 days ago
          accountId: "acc-1"
        }
      ];

      const totalInvested = dummyInvestments.reduce((sum, inv) => sum + inv.amount, 0);
      const totalReturns = dummyInvestments.reduce((sum, inv) => sum + inv.returns, 0);

      console.log("Portfolio setting dummy investments:", dummyInvestments.length, "investments");
      setInvestments(dummyInvestments);
      setTotalInvested(totalInvested);
      setTotalReturns(totalReturns);
      
      // Also try to fetch real investments if they exist
      try {
        const result = await getDisplayInvestments();
        console.log("Portfolio received result:", result);
        console.log("Portfolio investments array:", result.investments);
        
        if (result.success && result.investments.length > 0) {
          console.log("Portfolio setting real investments:", result.investments.length, "investments");
          setInvestments(result.investments);
          setTotalInvested(result.totalInvested);
          setTotalReturns(result.totalReturns);
        }
      } catch (realError) {
        console.log("Real investments fetch failed, using dummy data:", realError);
      }
      
    } catch (error) {
      console.error("Portfolio fetchInvestments error:", error);
      toast.error("Failed to load investments");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchInvestments();
  };

  const handleSimulateGrowth = async () => {
    setSimulating(true);
    try {
      const result = await simulateMarketGrowth();
      if (result.success) {
        toast.success("Market growth simulated!", {
          description: `Generated KES ${result.totalReturns.toLocaleString()} in returns`,
        });
        await fetchInvestments(); // Refresh data
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to simulate market growth");
    } finally {
      setSimulating(false);
    }
  };

  const calculateROI = () => {
    if (totalInvested === 0) return 0;
    return ((totalReturns / totalInvested) * 100).toFixed(2);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Investment Portfolio</h1>
          <p className="text-gray-600">Track and manage your investment performance</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleRefresh}
            disabled={loading}
            variant="outline"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Button 
            onClick={handleSimulateGrowth}
            disabled={simulating || investments.length === 0}
            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
          >
            {simulating ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Simulating...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Simulate Market Growth
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Empty State */}
      {investments.length === 0 && (
        <div className="text-center py-12">
          <div className="mx-auto w-24 h-24 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mb-6">
            <PiggyBank className="h-12 w-12 text-indigo-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Start your wealth journey</h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Begin investing today and watch your wealth grow. Explore vetted opportunities on Soko Scout.
          </p>
          <Link href="/soko-scout">
            <Button className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700">
              <Target className="mr-2 h-4 w-4" />
              Explore Investment Opportunities
            </Button>
          </Link>
        </div>
      )}

      {/* Portfolio Overview - Only show if investments exist */}
      {investments.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Invested</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">KES {totalInvested.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Across {investments.length} investments
              </p>
            </CardContent>
          </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Returns</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">KES {totalReturns.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {calculateROI()}% ROI
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Portfolio Value</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">
              KES {(totalInvested + totalReturns).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Current market value
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Growth</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">+1.0%</div>
            <p className="text-xs text-muted-foreground">
              Simulated daily return
            </p>
          </CardContent>
        </Card>
        </div>
      )}

      {/* Investment List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Your Investments
          </CardTitle>
          <CardDescription>
            Track performance of all your investment opportunities
          </CardDescription>
        </CardHeader>
        <CardContent>
          {investments.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <PiggyBank className="h-6 w-6 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No investments yet</h3>
              <p className="text-gray-600 mb-4">
                Start investing by exploring opportunities in Soko Scout
              </p>
              <Button 
                onClick={() => window.location.href = '/soko-scout'}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                Explore Opportunities
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {investments.map((investment) => {
                // Simplified - don't look up account for now
                const investmentAccount = { name: "Investment Account" }; // Mock account
                
                const getRiskColor = (risk) => {
                  switch (risk) {
                    case "low": return "text-green-600 bg-green-50";
                    case "medium": return "text-yellow-600 bg-yellow-50";
                    case "high": return "text-red-600 bg-red-50";
                    default: return "text-gray-600 bg-gray-50";
                  }
                };
                
                const getCategoryIcon = (category) => {
                  switch (category) {
                    case "stocks": return <BarChart3 className="h-4 w-4" />;
                    case "bonds": return <Shield className="h-4 w-4" />;
                    case "reits": return <Building2 className="h-4 w-4" />;
                    case "money-market": return <DollarSign className="h-4 w-4" />;
                    case "venture-capital": return <TrendingUp className="h-4 w-4" />;
                    case "unit-trusts": return <Wallet className="h-4 w-4" />;
                    case "impact-investing": return <Lightbulb className="h-4 w-4" />;
                    default: return <TrendingUp className="h-4 w-4" />;
                  }
                };

                return (
                  <div key={investment.id} className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition-all">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getCategoryIcon(investment.opportunityCategory)}
                        <h4 className="font-semibold">{investment.opportunityName}</h4>
                        <Badge variant={investment.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {investment.status}
                        </Badge>
                        <Badge className={getRiskColor(investment.opportunityRiskLevel)}>
                          {investment.opportunityRiskLevel?.toUpperCase()} RISK
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Invested:</span>
                          <span className="ml-2 font-medium">KES {investment.amount.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Returns:</span>
                          <span className="ml-2 font-medium text-green-600">
                            KES {investment.returns.toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">ROI:</span>
                          <span className="ml-2 font-medium text-indigo-600">
                            {((investment.returns / investment.amount) * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Expected:</span>
                          <span className="ml-2 font-medium text-purple-600">
                            {investment.expectedReturn}%
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Invested on {new Date(investment.createdAt).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <Wallet className="h-3 w-3" />
                          From: {investmentAccount?.name || 'Unknown Account'}
                        </div>
                        <div className="flex items-center gap-1 text-green-600 font-medium">
                          <TrendingUp className="h-3 w-3" />
                          Next return: {new Date(investment.nextReturnDate).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-indigo-600">
                        KES {(investment.amount + investment.returns).toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500">Current Value</div>
                      <div className="text-xs text-green-600 mt-1">
                        +{((investment.returns / investment.amount) * 100).toFixed(2)}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Wealth Projection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Wealth Projection
          </CardTitle>
          <CardDescription>
            Projected portfolio value based on current savings rate and 1% daily growth
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Current Portfolio Value</span>
              <span className="font-bold">KES {(totalInvested + totalReturns).toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Projected 6-Month Value</span>
              <span className="font-bold text-green-600">
                KES {Math.round((totalInvested + totalReturns) * Math.pow(1.01, 180)).toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Expected Growth</span>
              <span className="font-bold text-green-600">
                +{Math.round(((Math.pow(1.01, 180) - 1) * 100))}%
              </span>
            </div>
            <div className="mt-4">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-600 to-green-600 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, ((Math.pow(1.01, 180) - 1) * 100))}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Current</span>
                <span>6 Months</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
