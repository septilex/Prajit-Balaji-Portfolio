"use client";
import { EXPERTISE_DATA, type ExpertiseCategoryData } from "@/lib/portfolio";

import React, { useState, useRef } from "react";
import { motion, useInView } from "framer-motion";

// ─── Data ────────────────────────────────────────────────────────────────────





import { AbstractTechIcon, getTechSubtitle } from "./artwork/EngineeringIllustration";

// The illustrations animate SVG attributes from JavaScript, which the section's
// CSS pause can't stop. Away from the viewport, render their static version so
// they cost nothing while the visitor is elsewhere on the page.
function LiveTechIcon({ skill, isActive }: { skill: string; isActive: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: "120px 0px" });
  return (
    <div ref={ref} className="h-full w-full">
      <AbstractTechIcon skill={skill} isActive={isActive} animated={near} />
    </div>
  );
}

function SkillCell({ 
  skill, 
  isActive, 
  onActivate, 
  onDeactivate 
}: { 
  skill: string, 
  isActive: boolean, 
  onActivate: () => void, 
  onDeactivate: () => void 
}) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      onActivate();
    }, 85); // Perceptual delay for luxury feel
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    onDeactivate();
  };

  return (
    <div 
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative border-r border-b border-[#3a2a1c]/15 min-h-[110px]"
      style={{ perspective: 1000 }}
    >
       <motion.div
         animate={{
           y: isActive ? -6 : 0,
           x: isActive ? -6 : 0,
           backgroundColor: isActive ? "#fcfaf7" : "rgba(252, 250, 247, 0)",
           borderColor: isActive ? "rgba(255, 138, 61, 0.4)" : "rgba(255, 138, 61, 0)",
           boxShadow: isActive ? "-6px 6px 16px rgba(58, 42, 28, 0.06)" : "0px 0px 0px rgba(58, 42, 28, 0)",
         }}
         transition={{
           type: "spring",
           stiffness: 250,
           damping: 35,
           mass: 0.8,
           backgroundColor: { duration: 0.4, ease: "easeOut" },
           borderColor: { duration: 0.4, ease: "easeOut" },
           boxShadow: { duration: 0.5, ease: "easeOut" },
         }}
         className="w-full h-full p-6 flex flex-col justify-between z-10 border bg-transparent"
       >
         <div className="flex justify-between items-start mb-4 relative z-20">
           <motion.span 
             animate={{ color: isActive ? "#ff8a3d" : "#1a1612" }}
             transition={{ duration: 0.3, ease: "easeOut" }}
             className="font-syne font-bold tracking-tight text-[15px]"
           >
             {skill}
           </motion.span>
           <motion.span 
             animate={{ 
               opacity: isActive ? 1 : 0, 
               y: isActive ? 0 : 4,
               color: isActive ? "rgba(255, 138, 61, 0.9)" : "rgba(58, 42, 28, 0.3)" 
             }}
             transition={{ duration: 0.3, ease: "easeOut" }}
             className="text-[11px] font-mono"
           >
             &#8599;
           </motion.span>
         </div>
         
         <div className="flex items-center gap-2 relative z-20">
           <motion.div 
             animate={{ opacity: isActive ? 1 : 0, scale: isActive ? 1 : 0.5 }}
             transition={{ duration: 0.3, ease: "easeOut" }}
             className="w-1 h-1 rounded-full bg-[#ff8a3d]"
           />
           <motion.div 
             animate={{ color: isActive ? "rgba(58, 42, 28, 0.7)" : "rgba(58, 42, 28, 0.4)" }}
             transition={{ duration: 0.4, ease: "easeOut" }}
             className="text-[10px] font-mono tracking-widest uppercase truncate"
           >
             {getTechSubtitle(skill)}
           </motion.div>
         </div>
       </motion.div>
    </div>
  );
}

// ─── Creative Skill Cell ──────────────────────────────────────────────────────

function CreativeSkillCell({ 
  skill, 
  index,
  isActive, 
  onActivate, 
  onDeactivate 
}: { 
  skill: string, 
  index: number,
  isActive: boolean, 
  onActivate: () => void, 
  onDeactivate: () => void 
}) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      onActivate();
    }, 85);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    onDeactivate();
  };
  
  const paddedIndex = String(index + 1).padStart(2, '0');

  return (
    <div 
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[220px] md:min-h-[260px]"
      style={{ perspective: 1000 }}
    >
       <motion.div
         animate={{
           backgroundColor: isActive ? "#fcfaf7" : "rgba(252, 250, 247, 0)",
           borderColor: isActive ? "rgba(255, 138, 61, 0.4)" : "rgba(58, 42, 28, 0.15)",
           boxShadow: isActive ? "0px 12px 40px rgba(58, 42, 28, 0.05)" : "0px 0px 0px rgba(58, 42, 28, 0)",
           y: isActive ? -4 : 0,
         }}
         transition={{
           backgroundColor: { duration: 0.6, ease: "easeOut" },
           borderColor: { duration: 0.4, ease: "easeOut" },
           boxShadow: { duration: 0.6, ease: "easeOut" },
           y: { type: "spring", stiffness: 200, damping: 30 }
         }}
         className="w-full h-full p-8 md:p-10 flex flex-col justify-between z-10 bg-transparent overflow-hidden relative border border-[#3a2a1c]/15 group/ccell"
       >
         
         {/* Live Animated Background & Logo */}
         <div 
           style={{ animation: `float-y-3 ${6 + (index % 3)}s ease-in-out infinite` }}
           className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 w-[40%] h-[85%] pointer-events-none flex items-center justify-center group-hover/ccell:scale-105 transition-transform duration-500 ease-out"
         >
           {/* Pulsing Visual Effect Core (Optimized) */}
           <div
             style={{ animation: `pulse-scale ${8 + (index % 4)}s linear infinite` }}
             className="absolute w-28 h-28 bg-[#ff8a3d] blur-2xl rounded-full"
           />
           
           {/* Additional floating ring effect (Optimized) */}
           <div
             style={{ animation: `spin-slow-reverse ${20 + (index % 5)}s linear infinite` }}
             className="absolute w-24 h-24 border border-[#ff8a3d]/10 rounded-full border-dashed"
           />

           <div className="relative z-10 w-full h-full">
             {/* Use the original isActive state so heavy internal animations only play on hover, keeping base effects light */}
             <LiveTechIcon skill={skill} isActive={isActive} />
           </div>
         </div>

         {/* Corner precision markers */}
         <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#3a2a1c]/20 m-4" />
         <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#3a2a1c]/20 m-4" />
         <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#3a2a1c]/20 m-4" />
         <div className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#3a2a1c]/20 m-4" />

         {/* Top Section */}
         <div className="flex justify-between items-start relative z-20 w-[55%]">
           <div>
             <motion.div 
               animate={{ color: isActive ? "#ff8a3d" : "#1a1612" }}
               transition={{ duration: 0.5, ease: "easeOut" }}
               className="font-syne font-bold tracking-tight text-[18px] md:text-[22px] mb-3"
             >
               {skill}
             </motion.div>
             <motion.div 
               animate={{ color: isActive ? "rgba(58, 42, 28, 0.7)" : "rgba(58, 42, 28, 0.4)" }}
               transition={{ duration: 0.5, ease: "easeOut" }}
               className="text-[9px] md:text-[11px] font-mono tracking-widest uppercase"
             >
               {getTechSubtitle(skill)}
             </motion.div>
           </div>
         </div>
         
         {/* Bottom Section */}
         <div className="flex items-center gap-4 relative z-20 mt-20 w-[95%]">
           <div className="text-[11px] font-mono text-[#ff8a3d] font-bold">
             {paddedIndex}
           </div>
           <div className="flex-1 h-[1px] bg-[#3a2a1c]/10 relative">
             <motion.div 
               className="absolute top-0 left-0 h-full bg-[#ff8a3d]/40"
               initial={{ width: "0%" }}
               animate={{ width: isActive ? "100%" : "0%" }}
               transition={{ duration: 0.8, ease: "easeInOut" }}
             />
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[#f2ece1] border border-[#3a2a1c]/20 rounded-full" />
           </div>
           <div className="text-[14px] font-mono text-[#3a2a1c]/30">
             <motion.span 
               animate={{ color: isActive ? "rgba(255, 138, 61, 0.8)" : "rgba(58, 42, 28, 0.3)" }}
               transition={{ duration: 0.4, ease: "easeOut" }}
             >
               &#8599;
             </motion.span>
           </div>
         </div>
         
       </motion.div>
    </div>
  );
}


// ─── Expertise Row ────────────────────────────────────────────────────────────

function ExpertiseRow({ category, index }: { category: ExpertiseCategoryData, index: number }) {
  const paddedIndex = String(index + 1).padStart(2, '0');
  const isPremiumLayout = true;
  const [activeSkill, setActiveSkill] = useState<string | null>(null);
  if (isPremiumLayout) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-10%" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col border-t border-[#3a2a1c]/15 group relative py-16 md:py-24"
      >
        {/* Top Header Row for Premium Section */}
        <div className="flex flex-col md:flex-row w-full mb-16 md:mb-24">
          <div className="w-full md:w-[30%] flex flex-col justify-start md:pr-12 relative z-10 mb-8 md:mb-0">
             <div className="flex items-center gap-3">
               <span className="font-mono text-[13px] text-[#ff8a3d] font-bold">{paddedIndex}</span>
               <span className="text-[#3a2a1c] font-bold text-[12px] tracking-[0.2em] uppercase font-mono">/ {category.title}</span>
               {/* Tiny circle indicator from reference */}
               <div className="w-6 h-6 border border-[#ff8a3d]/30 rounded-full flex items-center justify-center ml-2">
                 <div className="w-1.5 h-1.5 bg-[#ff8a3d] rounded-full" />
               </div>
             </div>
          </div>
          
          <div className="w-full md:w-[70%] md:pl-12 md:border-l border-[#3a2a1c]/15 relative z-10 flex flex-col justify-center">
            <h3 className="font-syne font-bold text-3xl md:text-5xl text-[#1a1612] mb-4 tracking-tight">
              {category.title}
            </h3>
            <p className="font-sans text-base md:text-lg text-[#3a2a1c]/70 max-w-3xl leading-relaxed">
              {category.description}
            </p>
          </div>
        </div>

        {/* Spacious Full-width Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12 w-full z-10">
           {category.skills.map((skill, idx) => (
             <CreativeSkillCell 
               key={skill} 
               index={idx}
               skill={skill} 
               isActive={activeSkill === skill}
               onActivate={() => setActiveSkill(skill)}
               onDeactivate={() => setActiveSkill((prev) => prev === skill ? null : prev)}
             />
           ))}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col md:flex-row border-t border-[#3a2a1c]/15 group relative"
    >
      {/* Left Column */}
      <div className="w-full md:w-[30%] py-8 md:py-12 md:pr-12 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#3a2a1c]/15 relative z-10">
        <div>
           <div className="flex items-baseline gap-3 mb-2">
             <span className="font-mono text-[13px] text-[#ff8a3d] font-bold">{paddedIndex}</span>
             <span className="text-[#3a2a1c] font-bold text-[12px] tracking-[0.2em] uppercase font-mono">/ {category.title}</span>
           </div>
        </div>
        
        <div className="mt-12 md:mt-auto">
          <div className="text-[9px] uppercase font-mono tracking-[0.25em] text-[#ff8a3d] mb-2">SOURCE</div>
          <div className="text-[10px] text-[#3a2a1c]/60 leading-relaxed font-mono uppercase tracking-[0.15em] max-w-[90%]">
             Validated in production environments & engineering modules.
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="w-full md:w-[70%] py-8 md:py-12 md:pl-12 flex flex-col relative z-10">
        <h3 className="font-syne font-bold text-2xl md:text-3xl lg:text-4xl text-[#1a1612] mb-4 tracking-tight">
          {category.title}
        </h3>
        <p className="font-sans text-sm md:text-base text-[#3a2a1c]/70 mb-12 max-w-2xl leading-relaxed">
          {category.description}
        </p>

        {/* Skill Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0 border-t border-l border-[#3a2a1c]/15 bg-[#3a2a1c]/[0.01]">
           {category.skills.map((skill) => (
             <SkillCell 
               key={skill} 
               skill={skill} 
               isActive={activeSkill === skill}
               onActivate={() => setActiveSkill(skill)}
               onDeactivate={() => setActiveSkill((prev) => prev === skill ? null : prev)}
             />
           ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Export ─────────────────────────────────────────────────────────────

const expertiseStyles = `
  @keyframes spin-slow { to { transform: rotate(360deg); } }
  @keyframes spin-slow-reverse { to { transform: rotate(-360deg); } }
  @keyframes float-y-3 {
    0%, 100% { transform: translateY(-3px); }
    50% { transform: translateY(3px); }
  }
  @keyframes float-y-2 {
    0%, 100% { transform: translateY(-2px); }
    50% { transform: translateY(2px); }
  }
  @keyframes float-y-1.5 {
    0%, 100% { transform: translateY(-1.5px); }
    50% { transform: translateY(1.5px); }
  }
  @keyframes float-y-1 {
    0%, 100% { transform: translateY(-1px); }
    50% { transform: translateY(1px); }
  }
  @keyframes float-x-1 {
    0%, 100% { transform: translateX(-1px); }
    50% { transform: translateX(1px); }
  }
  @keyframes pulse-scale {
    0%, 100% { transform: scale(0.9); opacity: 0.05; }
    50% { transform: scale(1.1); opacity: 0.15; }
  }
  @keyframes pulse-opacity-fast {
    0%, 100% { opacity: 0.2; }
    50% { opacity: 1; }
  }
  
  .anim-pulse-op-fast {
    animation: pulse-opacity-fast 3s ease-in-out infinite;
  }
  
  /* Pause ALL animations when the section is out of view */
  .expertise-paused *, .expertise-paused {
    animation-play-state: paused !important;
  }
  @media (prefers-reduced-motion: reduce) {
    .expertise-paused *, .expertise-paused {
      animation: none !important;
      transform: none !important;
    }
  }
`;

export function Expertise() {
  const sectionRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    
    // Fallback if IntersectionObserver is not available
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        el.classList.remove('expertise-paused');
      } else {
        el.classList.add('expertise-paused');
      }
    }, { rootMargin: "200px" });
    
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="stack" ref={sectionRef} className="relative w-full bg-[#f2ece1] px-6 md:px-12 py-24 md:py-32 overflow-hidden selection:bg-[#ff8a3d]/30">
      <style>{expertiseStyles}</style>
      <div className="max-w-7xl mx-auto w-full">
        
        {/* Title */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-4 mb-12"
        >
           <span className="font-researcher text-[#ff8a3d] text-lg font-bold tracking-[0.2em]">04</span>
           <h2 className="font-syne font-black text-3xl md:text-5xl text-[#1a1612] uppercase tracking-tighter">
             <span className="text-[0.7em]"><span className="text-[1.25em]">M</span>Y</span> <span className="text-[#ff8a3d]"><span className="text-[1.25em]">E</span>XPERTISE</span>
           </h2>
        </motion.div>

        {/* Spec-sheet Header Strip */}
        <motion.div 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center border-t border-b border-[#3a2a1c]/20 py-4 mb-12 text-[10px] md:text-[11px] font-mono uppercase tracking-[0.25em] text-[#3a2a1c]/60"
        >
          <div className="mb-2 md:mb-0">[ SPEC SHEET // 2026 ]</div>
          <div className="hidden md:block text-center flex-1">Applied Expertise & Production Stack</div>
          <div className="flex items-center gap-3">
            <motion.div 
              animate={{ opacity: [1, 0.3, 1] }} 
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-1.5 h-1.5 bg-[#ff8a3d]" 
            /> 
            <span className="text-[#1a1612] font-bold">VERIFIED STACK</span>
          </div>
        </motion.div>

        {/* Stacked Rows */}
        <div className="flex flex-col">
          {EXPERTISE_DATA.map((cat, i) => (
            <ExpertiseRow key={cat.title} category={cat} index={i} />
          ))}
          {/* Final closing border */}
          <div className="border-t border-[#3a2a1c]/15 w-full" />
        </div>

      </div>
    </section>
  );
}
