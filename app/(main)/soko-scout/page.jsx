"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SelectInput } from "@/components/ui/select-input";
import { 
  Search, 
  TrendingUp, 
  DollarSign, 
  Building2, 
  Star,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Calculator,
  Shield,
  Clock,
  MapPin,
  Users,
  BarChart3,
  Lightbulb,
  Wallet,
  AlertCircle
} from "lucide-react";
import { format } from "date-fns";
import { addDisplayInvestment, getDisplayInvestments, getRealAccounts } from "@/actions/simple-display";
import { investNow } from "@/actions/investment";
import { toast } from "sonner";

export default function SokoScout() {
  const [opportunities, setOpportunities] = useState([]);
  const [filteredOpportunities, setFilteredOpportunities] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [investing, setInvesting] = useState({});
  const [accounts, setAccounts] = useState([]);
  const [selectedAccounts, setSelectedAccounts] = useState({}); // Store selected account for each opportunity

  useEffect(() => {
    fetchInvestmentOpportunities();
    fetchUserAccounts();
  }, []);

  useEffect(() => {
    filterOpportunities();
  }, [opportunities, searchTerm, selectedCategory]);

  const fetchUserAccounts = async () => {
    try {
      console.log("=== Soko Scout fetchUserAccounts START ===");
      const result = await getRealAccounts();
      console.log("Soko Scout getRealAccounts result:", result);
      
      if (result.success && result.accounts) {
        console.log("Soko Scout setting accounts:", result.accounts.length, "accounts");
        console.log("Soko Scout accounts data:", result.accounts);
        setAccounts(result.accounts);
        
        // Show warning if using fallback accounts
        if (result.fallback) {
          toast.warning("Using demo accounts - database connection unavailable", {
            description: "Investments will be saved for display only",
          });
        }
      } else {
        console.error("Soko Scout getRealAccounts failed:", result.error);
        toast.error("Failed to load accounts");
      }
    } catch (error) {
      console.error("Soko Scout Error fetching accounts:", error);
      toast.error("Error loading accounts");
    }
  };

  const fetchInvestmentOpportunities = async () => {
    try {
      // Mock investment opportunities - in production, this would fetch real data
      const mockOpportunities = [
        {
          id: 1,
          name: "Kenya Power Rights Issue",
          category: "stocks",
          type: "Rights Issue",
          description: "Kenya Power offering 1 new share for every 10 held at KES 2.50 per share",
          minimumInvestment: 2500,
          expectedReturn: 18.5,
          riskLevel: "medium",
          duration: "6-12 months",
          location: "Nairobi",
          deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
          status: "open",
          highlights: ["Undervalued utility", "Monopoly position", "Government backing"],
          rating: 4.2,
          applicants: 15420,
        },
        {
          id: 2,
          name: "Cytonn High Yield Fund",
          category: "money-market",
          type: "Collective Investment Scheme",
          description: "Fixed income fund investing in government securities and corporate bonds",
          minimumInvestment: 100000,
          expectedReturn: 14.2,
          riskLevel: "low",
          duration: "Flexible",
          location: "Nairobi",
          deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          status: "open",
          highlights: ["Daily liquidity", "Professional management", "Diversified portfolio"],
          rating: 4.5,
          applicants: 8930,
        },
        {
          id: 3,
          name: "M-Akiba Retail Bond",
          category: "bonds",
          type: "Government Bond",
          description: "Infrastructure bond financing road construction and affordable housing",
          minimumInvestment: 3000,
          expectedReturn: 16.8,
          riskLevel: "low",
          duration: "3 years",
          location: "Nationwide",
          deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
          status: "open",
          highlights: ["Government guaranteed", "Tax-free interest", "Mobile money investment"],
          rating: 4.8,
          applicants: 25670,
        },
        {
          id: 4,
          name: "Family Bank Property Fund",
          category: "reits",
          type: "Real Estate Investment Trust",
          description: "Investment in commercial and residential properties across Kenya",
          minimumInvestment: 50000,
          expectedReturn: 12.5,
          riskLevel: "medium",
          duration: "5+ years",
          location: "Major Towns",
          deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 days from now
          status: "open",
          highlights: ["Rental income", "Property appreciation", "Professional management"],
          rating: 3.9,
          applicants: 6780,
        },
        {
          id: 5,
          name: "KCB SME Venture Capital",
          category: "venture-capital",
          type: "Private Equity",
          description: "Investment in high-growth Kenyan SMEs across various sectors",
          minimumInvestment: 1000000,
          expectedReturn: 25.0,
          riskLevel: "high",
          duration: "5-7 years",
          location: "Kenya",
          deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
          status: "open",
          highlights: ["High growth potential", "Diversified sectors", "Expert management"],
          rating: 4.0,
          applicants: 2340,
        },
        {
          id: 6,
          name: "Nairobi County Green Bond",
          category: "bonds",
          type: "Municipal Bond",
          description: "Financing environmental projects including waste management and green spaces",
          minimumInvestment: 10000,
          expectedReturn: 15.5,
          riskLevel: "medium",
          duration: "7 years",
          location: "Nairobi",
          deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000), // 25 days from now
          status: "open",
          highlights: ["Environmental impact", "Municipal backing", "ESG compliant"],
          rating: 4.3,
          applicants: 8920,
        },
        {
          id: 7,
          name: "Britam Unit Trust",
          category: "unit-trusts",
          type: "Balanced Fund",
          description: "Balanced portfolio of equities, bonds, and money market instruments",
          minimumInvestment: 5000,
          expectedReturn: 13.8,
          riskLevel: "medium",
          duration: "Flexible",
          location: "Nationwide",
          deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
          status: "open",
          highlights: ["Professional management", "Regular dividends", "Capital growth"],
          rating: 4.1,
          applicants: 12450,
        },
        {
          id: 8,
          name: "Agricultural Impact Fund",
          category: "impact-investing",
          type: "Impact Investment",
          description: "Financing smallholder farmers and agricultural value chains",
          minimumInvestment: 25000,
          expectedReturn: 16.2,
          riskLevel: "medium",
          duration: "3-5 years",
          location: "Rural Kenya",
          deadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000), // 35 days from now
          status: "open",
          highlights: ["Social impact", "Food security", "Government support"],
          rating: 4.6,
          applicants: 5670,
        }
      ];

      setOpportunities(mockOpportunities);
    } catch (error) {
      console.error("Error fetching investment opportunities:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterOpportunities = () => {
    let filtered = opportunities;

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter(opp => opp.category === selectedCategory);
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(opp => 
        opp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        opp.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredOpportunities(filtered);
  };

  const handleInvestNow = async (opportunity) => {
    const selectedAccountId = selectedAccounts[opportunity.id];
    
    if (!selectedAccountId) {
      toast.error("Please select an account to invest from");
      return;
    }

    const selectedAccount = accounts.find(acc => acc.id === selectedAccountId);
    if (!selectedAccount) {
      toast.error("Selected account not found");
      return;
    }

    // Balance validation
    if (parseFloat(selectedAccount.balance) < opportunity.minimumInvestment) {
      toast.error("Low Funds", {
        description: `Required: KES ${opportunity.minimumInvestment.toLocaleString()}, Available: KES ${parseFloat(selectedAccount.balance).toLocaleString()}`,
      });
      return;
    }

    setInvesting(prev => ({ ...prev, [opportunity.id]: true }));
    
    try {
      // First, try to invest using the database (for balance updates)
      console.log("=== Creating investment ===");
      console.log("Opportunity name:", opportunity.name);
      console.log("Amount:", opportunity.minimumInvestment);
      console.log("Account name:", selectedAccount.name);
      
      let result;
      try {
        // Try database investment first
        result = await investNow(opportunity.id, opportunity.minimumInvestment, selectedAccountId);
        console.log("Database investment result:", result);
      } catch (dbError) {
        console.log("Database investment failed, using display only:", dbError.message);
        // Fallback to display-only investment
        result = await addDisplayInvestment(
          opportunity.name,
          opportunity.minimumInvestment,
          selectedAccount.name
        );
        console.log("Display investment result:", result);
      }
      
      if (result.success) {
        console.log("Investment created successfully:", result.investment);
        // Add micro-interactions
        const button = document.querySelector(`[data-opportunity-id="${opportunity.id}"]`);
        if (button) {
          button.classList.add('investment-success', 'confetti-burst', 'ka-ching');
          setTimeout(() => {
            button.classList.remove('investment-success', 'confetti-burst', 'ka-ching');
          }, 1000);
        }

        toast.success(`Successfully invested KES ${opportunity.minimumInvestment.toLocaleString()} in ${opportunity.name}`, {
          description: result.newBalance ? `New balance: KES ${result.newBalance.toLocaleString()}` : 'Investment added to portfolio',
        });
        
        // Update local state to reflect the investment
        setOpportunities(prev => prev.map(opp => 
          opp.id === opportunity.id 
            ? { ...opp, status: "invested", applicants: opp.applicants + 1 }
            : opp
        ));

        // Update account balance in state if database was updated
        if (result.newBalance) {
          setAccounts(prev => prev.map(acc => 
            acc.id === selectedAccountId 
              ? { ...acc, balance: result.newBalance.toString() }
              : acc
          ));
        }

        // Redirect to portfolio to see the investment
        setTimeout(() => {
          window.location.href = '/portfolio';
        }, 1500);
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Investment failed. Please try again.");
    } finally {
      setInvesting(prev => ({ ...prev, [opportunity.id]: false }));
    }
  };

  const handleAccountSelection = (opportunityId, accountId) => {
    console.log("=== handleAccountSelection ===");
    console.log("Opportunity ID:", opportunityId);
    console.log("Selected Account ID:", accountId);
    console.log("Available accounts:", accounts);
    
    setSelectedAccounts(prev => {
      const newSelection = {
        ...prev,
        [opportunityId]: accountId
      };
      console.log("New selectedAccounts:", newSelection);
      return newSelection;
    });
  };

  const canInvest = (opportunity) => {
    const selectedAccountId = selectedAccounts[opportunity.id];
    if (!selectedAccountId) return false;
    
    const selectedAccount = accounts.find(acc => acc.id === selectedAccountId);
    if (!selectedAccount) return false;
    
    return parseFloat(selectedAccount.balance) >= opportunity.minimumInvestment;
  };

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
      default: return <TrendingUp className="h-4 w-4" />;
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
          <h1 className="text-3xl font-bold text-gray-900">Soko Scout</h1>
          <p className="text-gray-600">Discover vetted investment opportunities in Kenya</p>
        </div>
        <Badge variant="outline" className="text-indigo-600 border-indigo-600">
          {filteredOpportunities.length} Opportunities
        </Badge>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <input
            placeholder="Search opportunities..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full md:w-auto">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="stocks">Stocks</TabsTrigger>
            <TabsTrigger value="bonds">Bonds</TabsTrigger>
            <TabsTrigger value="reits">REITs</TabsTrigger>
            <TabsTrigger value="money-market">Money Market</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Opportunities</CardTitle>
            <Search className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{opportunities.length}</div>
            <p className="text-xs text-muted-foreground">
              Vetted investments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Return</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {(opportunities.reduce((sum, opp) => sum + opp.expectedReturn, 0) / opportunities.length).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Annualized
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Min Investment</CardTitle>
            <Calculator className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              KES {Math.min(...opportunities.map(opp => opp.minimumInvestment)).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Lowest entry point
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Applicants</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {opportunities.reduce((sum, opp) => sum + opp.applicants, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Active investors
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Opportunities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredOpportunities.map((opportunity) => (
          <Card key={opportunity.id} className="hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {getCategoryIcon(opportunity.category)}
                  <div>
                    <CardTitle className="text-lg">{opportunity.name}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <MapPin className="h-3 w-3" />
                      {opportunity.location}
                      <span>•</span>
                      <Clock className="h-3 w-3" />
                      {opportunity.duration}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                  <span className="text-sm font-medium">{opportunity.rating}</span>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">{opportunity.description}</p>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-500">Expected Return</div>
                  <div className="text-xl font-bold text-green-600">{opportunity.expectedReturn}%</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Min Investment</div>
                  <div className="text-xl font-bold">KES {opportunity.minimumInvestment.toLocaleString()}</div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Badge className={getRiskColor(opportunity.riskLevel)}>
                  {opportunity.riskLevel.toUpperCase()} RISK
                </Badge>
                <Badge variant="outline">
                  {opportunity.type}
                </Badge>
              </div>

              <div>
                <div className="text-sm text-gray-500 mb-2">Key Highlights</div>
                <div className="flex flex-wrap gap-1">
                  {opportunity.highlights.slice(0, 3).map((highlight, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {highlight}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <div className="text-sm text-gray-500">
                  {opportunity.applicants.toLocaleString()} applicants
                </div>
                <div className="text-sm font-medium text-red-600">
                  Closes: {format(opportunity.deadline, "MMM dd, yyyy")}
                </div>
              </div>

              {/* Account Selection */}
              <SelectInput
                label="Invest from Account"
                value={selectedAccounts[opportunity.id] || ""}
                onChange={(value) => handleAccountSelection(opportunity.id, value)}
                options={accounts.map(account => ({
                  value: account.id,
                  label: `${account.name} (KES ${parseFloat(account.balance).toLocaleString()})`,
                  description: account.type
                }))}
              />
              
              {/* Balance Warning */}
              {selectedAccounts[opportunity.id] && !canInvest(opportunity) && (
                <div className="flex items-center gap-2 text-amber-600 text-sm">
                  <AlertCircle className="h-4 w-4" />
                  <span>Insufficient funds in selected account</span>
                </div>
              )}

              <div className="flex gap-2">
                <Button 
                  onClick={() => handleInvestNow(opportunity)}
                  disabled={investing[opportunity.id] || opportunity.status === "invested" || !canInvest(opportunity)}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                  data-opportunity-id={opportunity.id}
                >
                  {investing[opportunity.id] ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Investing...
                    </>
                  ) : opportunity.status === "invested" ? (
                    <>
                      <Wallet className="h-4 w-4 mr-2" />
                      Invested
                    </>
                  ) : (
                    <>
                      <ArrowUpRight className="h-4 w-4 mr-2" />
                      Invest Now
                    </>
                  )}
                </Button>
                <Button variant="outline">
                  Save
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* AI Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            AI Investment Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">Best for Beginners</h4>
              <p className="text-sm text-blue-700">
                M-Akiba bonds offer government-backed returns with low minimum investment of KES 3,000
              </p>
            </div>
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h4 className="font-semibold text-green-800 mb-2">High Yield Opportunity</h4>
              <p className="text-sm text-green-700">
                KCB SME Venture Capital offers 25% expected returns for high-risk tolerance investors
              </p>
            </div>
            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <h4 className="font-semibold text-purple-800 mb-2">Impact Investment</h4>
              <p className="text-sm text-purple-700">
                Agricultural Impact Fund combines 16.2% returns with positive social impact
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
