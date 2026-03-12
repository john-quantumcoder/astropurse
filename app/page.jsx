import HeroSection from "@/components/hero"; 
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { featuresData, howItWorksData, statsData, testimonialsData } from "@/data/landing";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";

export default function Home() {
  return (
    <div className="mt-40 space-y-24">
      {/* --- HERO SECTION --- */}
      <HeroSection />

      {/* --- STATS SECTION --- */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-indigo-600/[0.03] -skew-y-3 origin-left" />
        <div className="container mx-auto px-6 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            {statsData.map((stat, index) => (
              <div key={index} className="text-center group">
                <div className="text-5xl font-black text-indigo-600 mb-2 tracking-tighter group-hover:scale-110 transition-transform duration-300">
                  {stat.value}
                </div>
                <div className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- FEATURES SECTION --- */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="flex flex-col items-center mb-16 text-center">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold uppercase tracking-widest mb-4">
              <Sparkles className="h-3 w-3" /> Powerful Features
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight max-w-2xl">
              Wealth management made brilliant<span className="text-indigo-600">.</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuresData.map((feature, index) => (
              <Card key={index} className="group hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-500 border-slate-100 rounded-[2.5rem] overflow-hidden">
                <CardContent className="p-8 space-y-6">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
                    {feature.icon}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 mb-2">{feature.title}</h3>
                    <p className="text-slate-500 leading-relaxed font-medium">{feature.description}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* --- HOW IT WORKS SECTION --- */}
      <section className="py-24 bg-slate-900 text-white rounded-[4rem] mx-4 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/20 blur-[120px] rounded-full" />
        <div className="container mx-auto px-6 relative z-10">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-20 tracking-tight">Your Path to Financial Freedom</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
            {howItWorksData.map((step, index) => (
              <div key={index} className="text-center relative group">
                {index !== howItWorksData.length - 1 && (
                  <div className="hidden md:block absolute top-10 -right-8 w-16 h-[2px] bg-slate-800" />
                )}
                <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-8 rotate-3 group-hover:rotate-0 transition-transform duration-300 shadow-xl shadow-indigo-500/20">
                  {step.icon}
                </div>
                <h3 className="text-2xl font-bold mb-4">{step.title}</h3>
                <p className="text-slate-400 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- TESTIMONIALS SECTION --- */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-20 tracking-tight text-slate-900">
            Real Stories from Real Users
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonialsData.map((testimonial, index) => (
              <Card key={index} className="p-8 border-none bg-slate-50 rounded-[2.5rem] hover:bg-white hover:shadow-xl transition-all duration-300">
                <CardContent className="p-0 space-y-6">
                  <div className="flex items-center gap-4">
                    {/* FIXED SECTION: Removed <Image /> and replaced with the icon component directly */}
                    <div className="flex-shrink-0">
                      {testimonial.image}
                    </div>
                    <div>
                      <div className="font-black text-slate-900">{testimonial.name}</div>
                      <div className="text-xs font-bold text-indigo-600 uppercase tracking-widest">
                        {testimonial.role}
                      </div>
                    </div>
                  </div>
                  <p className="text-slate-600 italic font-medium leading-relaxed">"{testimonial.quote}"</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* --- CTA SECTION --- */}
      <section className="container mx-auto px-4 py-20">
        <div className="gradient rounded-[4rem] p-12 md:p-24 text-center text-white relative overflow-hidden shadow-2xl shadow-indigo-500/40">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
          <div className="relative z-10">
            <h2 className="text-4xl md:text-6xl font-black mb-8 tracking-tighter">
              Ready to Transform Your Financial Future?
            </h2>
            <p className="text-indigo-100 mb-12 max-w-2xl mx-auto text-lg font-medium">
              Join thousands of users who are already managing their
              finances smarter with <span className="font-bold text-white uppercase tracking-widest">AstroPurse</span>.
            </p>
            <Link href="/dashboard">
              <Button
                size="lg"
                className="bg-white text-indigo-600 hover:bg-indigo-50 rounded-full px-12 py-8 text-xl font-black transition-all hover:scale-105 active:scale-95 shadow-xl"
              >
                Begin Your Journey <ArrowRight className="ml-2 h-6 w-6" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}