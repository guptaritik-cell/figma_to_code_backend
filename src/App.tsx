import React, { useState } from "react";
import { 
  Figma, 
  Code2, 
  Cpu, 
  Layers, 
  ChevronRight, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Play,
  Terminal,
  Settings2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { extractFileKey, fetchFigmaFile, fetchFigmaNodes } from "./lib/figma";
import { structureAgent, detailAgent, kotlinAgent } from "./lib/gemini";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type AgentState = "idle" | "running" | "completed" | "error";

interface Step {
  id: number;
  name: string;
  description: string;
  status: AgentState;
}

export default function App() {
  const [url, setUrl] = useState("");
  const [pat, setPat] = useState("");
  const [kotlinContext, setKotlinContext] = useState("Use Jetpack Compose with Material 3. Prioritize reusability and clean naming conventions.");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [components, setComponents] = useState<any[]>([]);
  const [finalCode, setFinalCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [steps, setSteps] = useState<Step[]>([
    { id: 1, name: "Agent 1: Structure", description: "Parsing Figma design tree and identifying components", status: "idle" },
    { id: 2, name: "Agent 2: Details", description: "Extracting properties and styles for each component", status: "idle" },
    { id: 3, name: "Agent 3: Codegen", description: "Generating Kotlin code and assembling final output", status: "idle" },
  ]);

  const updateStepStatus = (id: number, status: AgentState) => {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, status } : s));
  };

  const processDesign = async () => {
    if (!url || !pat) {
      setError("Figma URL and Personal Access Token are required.");
      return;
    }

    const fileKey = extractFileKey(url);
    if (!fileKey) {
      setError("Invalid Figma URL format.");
      return;
    }

    setError(null);
    setIsProcessing(true);
    setFinalCode("");
    setCurrentStep(1);

    try {
      // Phase 1: Structure
      updateStepStatus(1, "running");
      const fileData = await fetchFigmaFile(fileKey, pat);
      // We only pass a portion of the document to avoid token limits
      const componentsList = await structureAgent(fileData.document);
      setComponents(componentsList);
      updateStepStatus(1, "completed");

      // Phase 2: Details
      setCurrentStep(2);
      updateStepStatus(2, "running");
      const nodeIds = componentsList.map((c: any) => c.id);
      const detailedData = await fetchFigmaNodes(fileKey, nodeIds, pat);
      
      const componentSummaries = await Promise.all(
        componentsList.map(async (c: any) => {
          const node = detailedData.nodes[c.id]?.document;
          return await detailAgent(node);
        })
      );
      updateStepStatus(2, "completed");

      // Phase 3: Codegen
      setCurrentStep(3);
      updateStepStatus(3, "running");
      const codes = await Promise.all(
        componentSummaries.map(async (summary: string) => {
          return await kotlinAgent(summary, kotlinContext);
        })
      );
      
      setFinalCode(codes.join("\n\n"));
      updateStepStatus(3, "completed");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during processing.");
      updateStepStatus(currentStep, "error");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-orange-100 selection:text-orange-900">
      {/* Header */}
      <header className="border-b border-[#E5E7EB] bg-white px-8 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-orange-500 p-2 rounded-lg text-white">
            <Figma size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">Figma2Kotlin AI</h1>
            <p className="text-xs text-[#6B7280] font-medium uppercase tracking-widest">Design to Code Streamline</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <a href="#" className="text-sm font-medium text-[#6B7280] hover:text-[#1A1A1A] transition-colors">Documentation</a>
          <button className="bg-[#1A1A1A] text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-[#333] transition-all active:scale-95 flex items-center gap-2">
            <Settings2 size={16} />
            Config
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Configuration & Status */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#9CA3AF] mb-6 flex items-center gap-2">
              <Settings2 size={14} />
              Input Configuration
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5 uppercase tracking-wide">Figma URL</label>
                <input 
                  type="text" 
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.figma.com/file/..." 
                  className="w-full bg-[#F3F4F6] border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5 uppercase tracking-wide">Access Token</label>
                <input 
                  type="password" 
                  value={pat}
                  onChange={(e) => setPat(e.target.value)}
                  placeholder="figd_..." 
                  className="w-full bg-[#F3F4F6] border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5 uppercase tracking-wide">System Context (Kotlin)</label>
                <textarea 
                  value={kotlinContext}
                  onChange={(e) => setKotlinContext(e.target.value)}
                  rows={4}
                  className="w-full bg-[#F3F4F6] border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none resize-none"
                />
              </div>

              <button 
                onClick={processDesign}
                disabled={isProcessing}
                className={cn(
                  "w-full py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-500/20",
                  isProcessing 
                    ? "bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed" 
                    : "bg-orange-500 text-white hover:bg-orange-600 active:scale-98"
                )}
              >
                {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <Play size={20} />}
                {isProcessing ? "Processing Design..." : "Start Transformation"}
              </button>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 bg-red-50 text-red-600 rounded-xl flex items-start gap-3 text-sm border border-red-100"
              >
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <p>{error}</p>
              </motion.div>
            )}
          </section>

          {/* Agent Status */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#9CA3AF] mb-6 flex items-center gap-2">
              <Cpu size={14} />
              Agent Workflow
            </h2>
            
            <div className="space-y-6">
              {steps.map((step, idx) => (
                <div key={step.id} className="relative">
                  {idx !== steps.length - 1 && (
                    <div className={cn(
                      "absolute left-4 top-10 bottom-[-24px] w-0.5",
                      step.status === "completed" ? "bg-green-500" : "bg-[#E5E7EB]"
                    )} />
                  )}
                  <div className="flex gap-4 items-start relative z-10">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors",
                      step.status === "idle" && "bg-[#F3F4F6] text-[#9CA3AF]",
                      step.status === "running" && "bg-orange-100 text-orange-500",
                      step.status === "completed" && "bg-green-100 text-green-500",
                      step.status === "error" && "bg-red-100 text-red-500"
                    )}>
                      {step.status === "idle" && <span className="text-xs font-bold">{step.id}</span>}
                      {step.status === "running" && <Loader2 className="animate-spin" size={16} />}
                      {step.status === "completed" && <CheckCircle2 size={16} />}
                      {step.status === "error" && <AlertCircle size={16} />}
                    </div>
                    <div>
                      <h3 className={cn(
                        "text-sm font-bold mb-0.5 transition-colors",
                        step.status === "idle" ? "text-gray-400" : "text-gray-900"
                      )}>
                        {step.name}
                      </h3>
                      <p className="text-xs text-[#6B7280] leading-relaxed">{step.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Components Grid (Hidden until components found) */}
          {components.length > 0 && (
            <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-sm overflow-hidden">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#9CA3AF] mb-4 flex items-center gap-2">
                <Layers size={14} />
                Detected Components ({components.length})
              </h2>
              <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide">
                {components.map((c: any) => (
                  <div key={c.id} className="bg-[#F3F4F6] px-4 py-3 rounded-xl whitespace-nowrap text-sm font-medium border border-transparent hover:border-orange-200 transition-all cursor-default flex items-center gap-2 group">
                    <div className="w-2 h-2 rounded-full bg-orange-400 group-hover:animate-pulse" />
                    {c.name}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Main Code View */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] flex-1 min-h-[600px] flex flex-col shadow-sm relative overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between bg-[#FAFAFA]">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5 mr-4">
                  <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                  <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                  <div className="w-3 h-3 rounded-full bg-[#27C93F]" />
                </div>
                <Code2 size={16} className="text-[#6B7280]" />
                <span className="text-sm font-bold text-[#374151]">generated_ui.kt</span>
              </div>
              <button 
                onClick={() => navigator.clipboard.writeText(finalCode)}
                disabled={!finalCode}
                className="text-xs font-bold text-orange-500 hover:text-orange-600 disabled:opacity-50 flex items-center gap-1 uppercase tracking-wider"
              >
                Copy Code
              </button>
            </div>
            
            <div className="flex-1 bg-[#1E1E1E] p-1 font-mono text-sm relative">
              {!finalCode && !isProcessing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-[#4B5563] p-12 text-center">
                  <div className="bg-[#2D2D2D] p-6 rounded-full mb-6">
                    <Terminal size={48} className="opacity-20" />
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">Ready to Generate</h3>
                  <p className="max-w-md text-[#8E9299]">Enter your Figma credentials and design link to start the AI-powered transformation process.</p>
                </div>
              )}

              {isProcessing && (
                <div className="absolute inset-0 bg-[#1E1E1E]/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center text-white">
                  <Loader2 size={48} className="animate-spin text-orange-500 mb-4" />
                  <p className="text-sm font-medium animate-pulse">Agent {currentStep} is hard at work...</p>
                </div>
              )}

              <div className="h-full overflow-auto">
                <SyntaxHighlighter
                  language="kotlin"
                  style={vscDarkPlus}
                  customStyle={{
                    margin: 0,
                    padding: '24px',
                    fontSize: '13px',
                    lineHeight: '1.6',
                    background: 'transparent',
                  }}
                  showLineNumbers
                >
                  {finalCode || "// Code will appear here..."}
                </SyntaxHighlighter>
              </div>
            </div>

            <div className="p-4 bg-[#F9FAFB] border-t border-[#E5E7EB] flex items-center justify-between">
              <span className="text-xs text-[#9CA3AF] font-medium italic">Powered by Gemini AI Agents</span>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] font-bold text-[#6B7280] uppercase tracking-tighter">System Active</span>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[50%] bg-orange-50 rounded-full blur-[120px] opacity-60" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[40%] h-[50%] bg-blue-50 rounded-full blur-[120px] opacity-40" />
      </div>
    </div>
  );
}

