import React, { useState } from 'react';
import { 
  Sparkles, 
  Linkedin, 
  Mail, 
  ExternalLink, 
  Code2, 
  Cpu, 
  Layers, 
  ShieldCheck, 
  Check, 
  Copy,
  Boxes, 
  Zap, 
  Terminal, 
  Flame, 
  CheckCircle2, 
  Workflow 
} from 'lucide-react';

export const AboutView: React.FC = () => {
  const contactEmail = 'tanmaythakur4682@gmail.com';
  const linkedInUrl = 'https://www.linkedin.com/in/tanmay-thakur-45359b32a/';

  const techStack = [
    {
      category: 'Frontend & UI',
      icon: Code2,
      color: 'text-sky-400',
      bg: 'bg-sky-950/40',
      border: 'border-sky-500/30',
      items: ['React 19', 'TypeScript', 'Tailwind CSS v4', 'Vite 6', 'Motion', 'Lucide Icons'],
    },
    {
      category: 'Backend & Server',
      icon: Terminal,
      color: 'text-emerald-400',
      bg: 'bg-emerald-950/40',
      border: 'border-emerald-500/30',
      items: ['Node.js', 'Express.js', 'TypeScript REST API', 'Supabase PostgreSQL', 'tsx Runtime'],
    },
    {
      category: 'AI & LLM Orchestration',
      icon: Cpu,
      color: 'text-[#DEC1AF]',
      bg: 'bg-[#2B231D]',
      border: 'border-[#4A3B31]',
      items: [
        '@google/genai SDK',
        'Google Gemini 3.7 Flash',
        'Google Gemini 3.1 Pro',
        'OpenAI GPT-4o',
        'Claude 3.5 Sonnet',
        'DeepSeek-V3',
      ],
    },
    {
      category: 'Tooling & Testing',
      icon: ShieldCheck,
      color: 'text-purple-400',
      bg: 'bg-purple-950/40',
      border: 'border-purple-500/30',
      items: ['Vitest Test Suite', 'TypeScript strict check', 'ESBuild Bundler', 'dotenv'],
    },
  ];

  const features = [
    {
      title: '5 Engineering Strategies',
      desc: 'Standard, Reasoning (CoT), JSON Schema, Few-Shot In-Context, and Prompt Injection Defense.',
      icon: Workflow,
    },
    {
      title: 'Multi-Model Arena',
      desc: 'Live side-by-side benchmarking for latency, token efficiency, throughput, and estimated cost.',
      icon: Layers,
    },
    {
      title: 'Architectural Scoring',
      desc: 'Automated quantitative heuristic evaluation with strengths, gaps, and structural diff diagnosis.',
      icon: Zap,
    },
    {
      title: 'Code & Schema Generator',
      desc: 'Instant export to Python (GenAI SDK & LangChain), cURL, and strict JSON Schema definitions.',
      icon: Boxes,
    },
  ];

  return (
    <div className="flex-1 min-h-screen bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 overflow-y-auto space-y-8 transition-colors duration-200">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/[0.06] pb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2B231D] to-[#151210] border border-[#DEC1AF]/30 flex items-center justify-center text-[#DEC1AF] shadow-xs">
                <Sparkles className="w-4 h-4 text-[#DEC1AF]" />
              </div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">About</h1>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-[#18181D] text-[#DEC1AF] border border-white/[0.08] font-semibold">
                  v2.4.0
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              PromptPilot • Advanced AI Prompt Engineering Studio & Intelligence Orchestrator
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-3 py-1.5 rounded-xl shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Production Ready</span>
            </span>
          </div>
        </div>

        {/* Creator / Developer Profile Hero Card */}
        <div className="bg-[#111115] border border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden space-y-6">
          {/* Subtle Ambient Background Gradient */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#DEC1AF]/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3D2B1F] via-[#241C16] to-[#14100D] border border-[#DEC1AF]/40 flex items-center justify-center text-[#DEC1AF] font-bold text-xl shadow-lg shrink-0">
                TT
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">Tanmay Thakur</h2>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-md bg-[#2B231D] text-[#DEC1AF] border border-[#4A3B31] font-semibold">
                    Developer & Creator
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#DEC1AF] font-medium">
                  B.Tech 3rd Year Undergrad
                </p>
                <p className="text-xs text-[#A1A1AA] max-w-xl leading-relaxed">
                  Specializing in Large Language Model (LLM) orchestration platforms, generative AI developer tools, and scalable modern web architectures.
                </p>
              </div>
            </div>

            {/* Profile Action Buttons */}
            <div className="flex items-center gap-2.5 flex-wrap self-stretch sm:self-auto">
              <a
                href={linkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#0077B5] hover:bg-[#006097] text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0077B5]"
                aria-label="Visit Tanmay Thakur's LinkedIn Profile"
              >
                <Linkedin className="w-3.5 h-3.5 fill-white" />
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>

              <a
                href={`mailto:${contactEmail}`}
                className="inline-flex items-center justify-center gap-2 bg-[#DEC1AF] hover:bg-[#ebd5c8] active:bg-[#cbb09e] text-[#1E140C] text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
                aria-label={`Send email to ${contactEmail}`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>tanmaythakur4682@gmail.com</span>
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#A1A1AA] relative z-10">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#DEC1AF] shrink-0" />
              <span>AI Prompt Engineering & Optimization</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#DEC1AF] shrink-0" />
              <span>Full-Stack Cloud & Database Architecture</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#DEC1AF] shrink-0" />
              <span>Open to AI Engineering Inquiries</span>
            </div>
          </div>
        </div>

        {/* Project Highlights / Overview Card */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Studio Capabilities
            </h3>
            <span className="text-[11px] text-[#71717A]">
              Designed for high-throughput production LLM workflows
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={idx}
                  className="bg-[#111115] border border-white/[0.08] hover:border-white/[0.14] rounded-2xl p-5 space-y-2.5 shadow-sm transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#0C0C0F] border border-white/[0.06] flex items-center justify-center text-[#DEC1AF] shadow-xs">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold text-white tracking-tight">{feat.title}</h4>
                  </div>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Real Tech Stack Breakdown */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Technology Stack
            </h3>
            <span className="text-[11px] text-[#71717A]">
              Production-grade ecosystem
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {techStack.map((stack, idx) => {
              const Icon = stack.icon;
              return (
                <div
                  key={idx}
                  className="bg-[#111115] border border-white/[0.08] rounded-2xl p-4 space-y-3 shadow-sm flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg ${stack.bg} ${stack.border} border flex items-center justify-center ${stack.color} shrink-0`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-white tracking-tight">{stack.category}</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {stack.items.map((item, itemIdx) => (
                        <span
                          key={itemIdx}
                          className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#0C0C0F] text-[#EDEDF0] border border-white/[0.06]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Architecture & Engineering Standards Banner */}
        <div className="bg-[#111115] border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xl space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#2B231D] border border-[#4A3B31] flex items-center justify-center text-[#DEC1AF]">
              <Flame className="w-3.5 h-3.5" />
            </div>
            <h4 className="text-xs font-bold text-white">PromptPilot Mission</h4>
          </div>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            PromptPilot bridges the gap between creative prompt drafting and enterprise software engineering. By applying systematic prompt structuring, strict guardrails, latency/cost benchmarking, and automated assertion tests, it ensures LLM outputs are reliable, deterministic, and ready for production deployment.
          </p>
        </div>

      </div>
    </div>
  );
};
