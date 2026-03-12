import {
    BarChart3,
    Receipt,
    PieChart,
    CreditCard,
    Globe,
    Zap,
    ShieldCheck,
    Coins,
    Cpu,
    UserCircle,
  } from "lucide-react";
  
  // Stats Data
  export const statsData = [
    {
      value: "50K+",
      label: "Global Users",
    },
    {
      value: "Ksh 200B+", // Localized for the Kenyan market/AstroPurse brand
      label: "Wealth Tracked",
    },
    {
      value: "99.9%",
      label: "Bank-Grade Uptime",
    },
    {
      value: "4.9/5",
      label: "App Store Rating",
    },
  ];
  
  // Features Data
  export const featuresData = [
    {
      icon: <BarChart3 className="h-8 w-8 text-indigo-600" />,
      title: "Future Insights",
      description:
        "See your financial future clearly. Our AI projects your wealth trajectory based on current spending patterns.",
    },
    {
      icon: <Cpu className="h-8 w-8 text-indigo-600" />,
      title: "Smart Money Coach",
      description:
        "Get intelligent nudges to cut unnecessary expenses and maximize your saving potential.",
    },
    {
      icon: <ShieldCheck className="h-8 w-8 text-indigo-600" />,
      title: "Ironclad Protection",
      description: "Your financial data stays private with military-grade encryption and multi-factor protection.",
    },
    {
      icon: <CreditCard className="h-8 w-8 text-indigo-600" />,
      title: "Money Command Center",
      description:
        "Bring together M-Pesa, bank accounts, and cash in one powerful financial command center.",
    },
    {
      icon: <Globe className="h-8 w-8 text-indigo-600" />,
      title: "Worldwide Currencies",
      description:
        "Seamlessly manage KES, USD, EUR and more with real-time exchange rates.",
    },
    {
      icon: <Receipt className="h-8 w-8 text-indigo-600" />,
      title: "AI Receipt Reader",
      description:
        "Just snap a receipt and watch our AI magically categorize every item for you.",
    },
  ];
  
  // How It Works Data
  export const howItWorksData = [
    {
      icon: <ShieldCheck className="h-8 w-8 text-white" />,
      title: "1. Safe Linking",
      description:
        "Connect your accounts through our encrypted gateway - setup takes under a minute.",
    },
    {
      icon: <Coins className="h-8 w-8 text-white" />,
      title: "2. Instant Sorting",
      description:
        "Experience the magic as our AI instantly organizes transactions into perfect categories.",
    },
    {
      icon: <Zap className="h-8 w-8 text-white" />,
      title: "3. Smart Growth",
      description:
        "Unlock personalized insights that accelerate your savings and eliminate money waste.",
    },
  ];
  
  // Testimonials Data
  export const testimonialsData = [
    {
      name: "Sarah Wanjiku",
      role: "Strategic Consultant",
      // We wrap the icon in a div to provide a background color and circular shape
      image: (
        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
          <UserCircle className="h-8 w-8 text-indigo-600" />
        </div>
      ),
      quote:
        "AstroPurse transformed my financial planning. The forecasting tools help me make investment decisions with confidence.",
    },
    {
      name: "Michael Omondi",
      role: "Tech Lead",
      image: (
        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
          <UserCircle className="h-8 w-8 text-indigo-600" />
        </div>
      ),
      quote:
        "The receipt scanning saves me hours every tax season. Finally, a finance app that works smarter, not harder.",
    },
    {
      name: "David Maina",
      role: "Entrepreneur",
      image: (
        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
          <UserCircle className="h-8 w-8 text-indigo-600" />
        </div>
      ),
      quote:
        "AstroPurse bridges M-Pesa and global banking perfectly. The interface just feels intuitive and powerful.",
    },
  ];