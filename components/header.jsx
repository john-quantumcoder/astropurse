import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { Button } from "./ui/button";
import { LayoutDashboard, PenBox, TrendingUp, Search, Briefcase } from "lucide-react";
import { checkUser } from "@/lib/checkUser";
import NavLink from "./nav-link";

const Header = async () => {
  // Sync user with database (Prisma/Postgres)
  await checkUser();

  return (
    <header className="fixed top-0 w-full bg-white/80 backdrop-blur-lg z-50 border-b border-slate-100">
      <nav className="container mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        
        {/* LOGO SECTION */}
        <Link href="/" className="flex items-center group transition-transform hover:scale-[1.02]">
          <Image 
            src="/astropurselogo2.png"
            alt="astropurse logo"
            height={60}
            width={200}
            className="h-10 sm:h-12 w-auto object-contain" 
            priority
          />
        </Link>

        {/* NAVIGATION LINKS - Command Center */}
        <div className="hidden md:flex items-center gap-1 bg-slate-50 rounded-xl p-1">
          <NavLink href="/dashboard" iconName="LayoutDashboard" label="Dashboard" />
          <NavLink href="/pesa-pulse" iconName="TrendingUp" label="Pesa Pulse" />
          <NavLink href="/soko-scout" iconName="Search" label="Soko Scout" />
          <NavLink href="/portfolio" iconName="Briefcase" label="Portfolio" />
        </div>

        {/* MOBILE NAVIGATION */}
        <div className="md:hidden flex items-center gap-2">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              <LayoutDashboard size={18} />
            </Button>
          </Link>
          <Link href="/pesa-pulse">
            <Button variant="ghost" size="sm">
              <TrendingUp size={18} />
            </Button>
          </Link>
          <Link href="/soko-scout">
            <Button variant="ghost" size="sm">
              <Search size={18} />
            </Button>
          </Link>
          <Link href="/portfolio">
            <Button variant="ghost" size="sm">
              <Briefcase size={18} />
            </Button>
          </Link>
        </div>

        {/* NAVIGATION ACTIONS */}
        <div className="flex items-center gap-2 sm:gap-4">
          <SignedIn>
            <Link href="/dashboard">
              <Button 
                variant="ghost" 
                className="hidden md:flex items-center gap-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl"
              >
                <LayoutDashboard size={18} className="text-indigo-600" />
                <span className="font-bold">Dashboard</span>
              </Button>
            </Link>

            <Link href="/transaction/create" className="hidden sm:block">
              <Button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-100 transition-all active:scale-95">
                <PenBox size={18} />
                <span className="font-bold">Add Transaction</span>
              </Button>
            </Link>
          </SignedIn>

          {/* AUTHENTICATION STATE */}
          <div className="flex items-center gap-3">
            <SignedOut>
              {/* Force redirect ensures that after login, user is sent straight to dashboard */}
              <SignInButton forceRedirectUrl="/dashboard">
                <Button 
                  variant="outline" 
                  className="rounded-full px-6 border-indigo-200 text-indigo-600 hover:bg-indigo-50 font-bold transition-all"
                >
                  Sign In
                </Button>
              </SignInButton>

              <SignUpButton forceRedirectUrl="/dashboard">
                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-6 font-bold shadow-md transition-all active:scale-95">
                  Get Started
                </Button>
              </SignUpButton>
            </SignedOut>

            <SignedIn>
              {/* Profile dropdown - UserButton handles its own state */}
              <div className="flex items-center pl-2 border-l border-slate-100 ml-2">
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: "w-10 h-10 border-2 border-indigo-100 hover:border-indigo-300 transition-all",
                      userButtonPopoverCard: "rounded-3xl shadow-2xl border-slate-100",
                    },
                  }}
                  afterSignOutUrl="/"
                />
              </div>
            </SignedIn>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;