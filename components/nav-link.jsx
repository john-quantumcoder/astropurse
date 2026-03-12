"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "./ui/button";
import { LayoutDashboard, TrendingUp, Search, Briefcase } from "lucide-react";

export default function NavLink({ href, iconName, label }) {
  const pathname = usePathname();
  const isActive = pathname === href;
  
  // Get the correct icon component based on name
  const getIcon = (name) => {
    switch (name) {
      case 'LayoutDashboard': return <LayoutDashboard size={16} />;
      case 'TrendingUp': return <TrendingUp size={16} />;
      case 'Search': return <Search size={16} />;
      case 'Briefcase': return <Briefcase size={16} />;
      default: return <LayoutDashboard size={16} />;
    }
  };
  
  return (
    <Link href={href}>
      <Button 
        variant="ghost" 
        size="sm"
        className={`flex items-center gap-2 rounded-lg transition-all ${
          isActive 
            ? "bg-indigo-600 text-white shadow-md" 
            : "text-slate-600 hover:text-indigo-600 hover:bg-indigo-50"
        }`}
      >
        {getIcon(iconName)}
        <span className="hidden lg:inline font-medium">{label}</span>
      </Button>
    </Link>
  );
}
