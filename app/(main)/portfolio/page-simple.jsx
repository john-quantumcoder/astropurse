"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  TrendingUp, 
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
  Lightbulb
} from "lucide-react";
import { getSimpleInvestments, createSimpleInvestment } from "@/actions/simple-investment";
import { toast } from "sonner";

export default function Portfolio() {
  const [investments, setInvestments] = useState([]);
  const [totalInvested, setTotalInvested] = useState(0);
  const [totalReturns, setTotalReturns] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvestments();
  }, []);

  const fetchInvestments = async () => {
    try {
      console.log("=== Portfolio fetchInvestments START ===");
      const result = await getSimpleInvestments();
      console.log("Portfolio received result:", result);
      
      if (result.success) {
        console.log("Portfolio setting investments:", result.investments.length, "investments");
        setInvestments(result.investments);
        setTotalInvested(result.totalInvested);
        setTotalReturns(result.totalReturns);
      } else {
        console.error("Portfolio investments fetch failed:", result.error);
        toast.error(`Failed to load investments: ${result.error}`);
      }
    } catch (error) {
      console.error("Portfolio fetchInvestments error:", error);
      toast.error("Failed to load investments");
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateGrowth = async () => {
    try {
      // Add 1% return to all investments
      const updatedInvestments = investments.map(inv => ({
        ...inv,
        returns: inv.returns + (inv.amount * 0.01),
      }));

      setInvestments(updatedInvestments);
      const newReturns = updatedInvestments.reduce((sum, inv) => sum + inv.returns, 0);
      setTotalReturns(newReturns);

      toast.success("Market growth simulated!", {
        description: `Generated KES ${(investments.reduce((sum, inv) => sum + (inv.amount * 0.01), 0)).toLocaleString()} in returns`,
      });

    } catch (error) {
      toast.error("Failed to simulate market growth");
    }
  };

  const calculateROI = () => {
    if (totalInvested === 0) return 0;
    return ((totalReturns / totalInvested) * 100).toFixed(2);
  };

  // Create a test investment
  const createTestInvestment = async () => {
    try {
      const result = await createSimpleInvestment(1, 2500, "test-account");
      if (result.success) {
        toast.success(`Test investment created! KES ${result.investment.amount}`);
        await fetchInvestments(); // Refresh data
      } else {
        toast.error(`Failed: ${result.error}`);
      }
    } catch (error) {
      toast.error("Failed to create test investment");
    }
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
            onClick={createTestInvestment}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Create Test Investment
          </Button>
          <Button 
            onClick={handleSimulateGrowth}
            disabled={investments.length === 0}
            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
          >
            {loading ? (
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

      {/* Portfolio Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Invested</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">KES {totalInvested.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Across all investments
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
              Generated from investments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROI</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">{calculateROI()}%</div>
            <p className="text-xs text-muted-foreground">
              Return on investment
            </p>
          </CardContent>
        </Card>
      </div>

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
                Click "Create Test Investment" to add a sample investment
              </p>
              <Button 
                onClick={() => window.location.href = '/soko-scout'}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                Explore Soko Scout
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {investments.map((investment) => {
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
                          From: {investment.accountId || 'Unknown Account'}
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
    </div>
  );
}
