"use client";

import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

const HeroSection = () => {
  const imageRef = useRef(null);

  useEffect(() => {
    const imageElement = imageRef.current;
    if (!imageElement) return;

    const handleScroll = () => {
      const scrollPosition = window.scrollY;
      const scrollThreshold = 100;

      if (scrollPosition > scrollThreshold) {
        imageElement.classList.add("scrolled");
      } else {
        imageElement.classList.remove("scrolled");
      }
    };
    
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <section className="pt-40 pb-20 px-6 overflow-hidden">
      <div className="container mx-auto text-center relative">
        {/* TOP BADGE */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-sm font-bold mb-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
          <Sparkles className="h-4 w-4" />
          <span>AI-Powered Financial Intelligence</span>
        </div>

        {/* MAIN TITLE */}
        <h1 className="w-full text-5xl md:text-8xl lg:text-[110px] leading-[0.9] pb-8 gradient-title tracking-tight font-black">
          Manage Your Finances <br className="hidden md:block" /> with Intelligence
        </h1>

        {/* SUBTITLE */}
        <p className="text-lg md:text-xl text-slate-500 mb-12 max-w-2xl mx-auto font-medium leading-relaxed">
          The ultimate command center for your wealth. Track, analyze, and optimize 
          your spending with real-time AI insights designed for the modern era.
        </p>

        {/* CTA BUTTONS */}
        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-20">
          <Link href="/dashboard">
            <Button size="lg" className="px-10 py-7 text-lg rounded-2xl bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all hover:scale-105 active:scale-95 group">
              Get Started <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          {/* Watch Demo Button removed from here */}
        </div>

        {/* 3D IMAGE PREVIEW */}
        <div className="hero-image-wrapper relative max-w-6xl mx-auto">
          {/* Subtle Glow behind the image */}
          <div className="absolute -inset-4 bg-indigo-500/10 blur-[100px] rounded-full -z-10" />
          
          <div ref={imageRef} className="hero-image">
            <Image 
              src="/astropursebanner.png"
              width={1280}
              height={720}  
              alt="AstroPurse Dashboard Preview"
              className="rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-white/20 mx-auto"
              priority
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;