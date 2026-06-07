import React, { useState, useEffect } from "react";
import { 
  Award, Trophy, Calendar, Sparkles, Flame, Download, CheckCircle, 
  Lock, LockOpen, Coffee, FlameKindling, Zap, RefreshCw, Star, Heart
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { jsPDF } from "jspdf";

interface CognitiveRewardsProps {
  points: number;
  streak: number;
  gainPoints: (amount: number) => void;
  onLogActivity: (type: string, title: string, details?: string) => void;
  onShowSystemToast: (title: string, message: string) => void;
  userEmail: string | null;
}

interface RewardItem {
  id: string;
  title: string;
  description: string;
  cost: number;
  category: "badge" | "powerup" | "persona" | "cosmetic";
  icon: any;
  purchased: boolean;
  actionLabel: string;
}

export default function CognitiveRewards({
  points,
  streak,
  gainPoints,
  onLogActivity,
  onShowSystemToast,
  userEmail
}: CognitiveRewardsProps) {
  const [userName, setUserName] = useState<string>("");
  const [purchasedIds, setPurchasedIds] = useState<string[]>([]);
  const [activeBooster, setActiveBooster] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Load custom nick/cache of acquired rewards from localStorage on boot
  useEffect(() => {
    const cachedNick = localStorage.getItem("scholars_nickname") || userEmail?.split("@")[0] || "Scholar";
    setUserName(cachedNick);

    const cachedPurchased = localStorage.getItem("unlocked_rewards_cache");
    if (cachedPurchased) {
      try {
        setPurchasedIds(JSON.parse(cachedPurchased));
      } catch (e) {
        console.warn("Could not parse unlocked rewards storage cache:", e);
      }
    }

    const cachedBooster = localStorage.getItem("active_rewards_booster");
    if (cachedBooster) {
      setActiveBooster(cachedBooster);
    }
  }, [userEmail]);

  // Sync purchase IDs to local storage
  const savePurchases = (ids: string[]) => {
    setPurchasedIds(ids);
    localStorage.setItem("unlocked_rewards_cache", JSON.stringify(ids));
  };

  const rewardsList: RewardItem[] = [
    {
      id: "cert_excellence",
      title: "PDF Academic Certificate",
      description: "Generate and download a high-contrast official study certificate validating your points and current active study streak.",
      cost: 150,
      category: "badge",
      icon: Trophy,
      purchased: purchasedIds.includes("cert_excellence"),
      actionLabel: "Generate PDF Certificate"
    },
    {
      id: "streak_freeze",
      title: "Streak Protection Shield",
      description: "Buy security for your hard-earned studying streak. Automatically prevents decay in days of absence.",
      cost: 80,
      category: "powerup",
      icon: FlameKindling,
      purchased: purchasedIds.includes("streak_freeze"),
      actionLabel: "Equip Streak Freeze"
    },
    {
      id: "persona_socratic",
      title: "Socratic AI Tutor Style",
      description: "Unlocks the 'Socratic Coach' cognitive assistant layer designed to reply exclusively using questioning cues.",
      cost: 100,
      category: "persona",
      icon: Sparkles,
      purchased: purchasedIds.includes("persona_socratic"),
      actionLabel: "Unlock Tutor Persona"
    },
    {
      id: "cosmetic_neon",
      title: "Interactive Coffee Booster",
      description: "Claim simulated warm coffee to boost your interface with responsive particle halos and vibrant focus animations.",
      cost: 50,
      category: "cosmetic",
      icon: Coffee,
      purchased: purchasedIds.includes("cosmetic_neon"),
      actionLabel: "Drink Premium Coffee"
    },
    {
      id: "booster_cognitive",
      title: "XP Synergy Multiplier",
      description: "Gain dynamic focus. Speeds up XP accumulation inside of Quiz Engine and text Summarization workflows.",
      cost: 120,
      category: "powerup",
      icon: Zap,
      purchased: purchasedIds.includes("booster_cognitive"),
      actionLabel: "Activate Synergy"
    }
  ];

  const handlePurchase = (item: RewardItem) => {
    // If already purchased some items can be activated or re-downloaded
    if (item.purchased) {
      if (item.id === "cert_excellence") {
        downloadCertificate();
      } else if (item.id === "cosmetic_neon") {
        triggerBoosterEffect("coffee");
      } else if (item.id === "streak_freeze") {
        onShowSystemToast("Streak Shield Active", "Your active streak protection is equipped and armed.");
      } else if (item.id === "booster_cognitive") {
        triggerBoosterEffect("multiplier");
      } else if (item.id === "persona_socratic") {
        onShowSystemToast("Tutor Unlocked", "Go to the AI Study Agent tab to select Socratic style tutoring.");
      }
      return;
    }

    // Check points balance
    if (points < item.cost) {
      onShowSystemToast("Insufficient XP", `You need ${item.cost - points} more XP study points to unlock this reward.`);
      return;
    }

    // Spend points
    gainPoints(-item.cost);
    const nextPurchased = [...purchasedIds, item.id];
    savePurchases(nextPurchased);

    onShowSystemToast("Purchase Successful", `Spent ${item.cost} XP to unlock: ${item.title}`);
    onLogActivity("reward_redeem", `Redeemed Reward: ${item.title}`, `Spent ${item.cost} points for ${item.category}`);

    // Trigger immediate custom action
    if (item.id === "cert_excellence") {
      downloadCertificate();
    } else if (item.id === "cosmetic_neon") {
      triggerBoosterEffect("coffee");
    } else if (item.id === "booster_cognitive") {
      triggerBoosterEffect("multiplier");
    }
  };

  const triggerBoosterEffect = (type: "coffee" | "multiplier") => {
    setActiveBooster(type);
    localStorage.setItem("active_rewards_booster", type);
    
    if (type === "coffee") {
      onShowSystemToast("Simulated Caffeine Surge", "A secure coffee halo animation is locked and active!");
    } else {
      onShowSystemToast("Synergy Booster Active", "Cognitive multipliers boosted for study tasks!");
    }
  };

  const downloadCertificate = () => {
    setIsGeneratingPdf(true);
    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "px",
        format: [600, 400]
      });

      const currentUserName = userName || "Honored Scholar";

      // Draw background
      doc.setFillColor(15, 23, 42); // slate-900 background
      doc.rect(0, 0, 600, 400, "F");

      // Outer accent border
      doc.setDrawColor(59, 130, 246); // blue-500
      doc.setLineWidth(4);
      doc.rect(15, 15, 570, 370);

      // Inner elegant purple border
      doc.setDrawColor(139, 92, 246); // purple-500
      doc.setLineWidth(1.5);
      doc.rect(20, 20, 560, 360);

      // Certificate content text
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("STUDY SYNC ACADEMIC UNION", 300, 75, { align: "center" });

      doc.setTextColor(191, 219, 254); // blue-200
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text("OFFICIAL CERTIFICATE OF ACADEMIC EXCELLENCE", 300, 105, { align: "center" });

      // Name decoration line
      doc.setDrawColor(59, 130, 246);
      doc.setLineWidth(1);
      doc.line(180, 137, 420, 137);

      // Scholar Name
      doc.setTextColor(245, 158, 11); // amber-500
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.text(currentUserName.toUpperCase(), 300, 175, { align: "center" });

      // Body text description
      doc.setTextColor(226, 232, 240); // gray-200
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(
        `For outstanding performance and strategic continuous focus of ${points} XP,`,
        300,
        215,
        { align: "center" }
      );
      doc.text(
        `and demonstrating deep intellectual discipline with an active streak of ${streak} days.`,
        300,
        232,
        { align: "center" }
      );

      // Verification seal simulated text
      doc.setTextColor(234, 179, 8); // yellow-500
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text("STRICTLY SECURED BY GOOGLE AI STUDIO", 300, 275, { align: "center" });

      // Footers
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text("Study Sync Academic Board", 145, 335, { align: "center" });
      doc.text("Verified Signature", 455, 335, { align: "center" });

      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(1);
      doc.line(70, 318, 220, 318);
      doc.line(380, 318, 530, 318);

      // Save PDF 
      doc.save(`academic-certificate-${currentUserName.toLowerCase().replace(/\s+/g, "-")}.pdf`);
      onShowSystemToast("Certificate Downloaded", "Officially generated and downloaded your Study Sync Academic PDF Certificate!");
    } catch (e) {
      console.error(e);
      onShowSystemToast("PDF Generation Failed", "Failed to generate landscape PDF certificate due to layout limits.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const resetAllBoosters = () => {
    setActiveBooster(null);
    localStorage.removeItem("active_rewards_booster");
    onShowSystemToast("Boosters Reset", "Successfully discharged active caffeine boosts or multiplier effects.");
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Immersive Top Visual Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 px-6 py-8 border border-white/10 text-white shadow-2xl">
        <div className="absolute top-0 right-0 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl -z-10 animate-pulse"></div>
        <div className="absolute bottom-[-20px] left-1/3 h-36 w-36 rounded-full bg-blue-500/10 blur-3xl -z-10"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-indigo-500/20 text-indigo-350 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-indigo-500/30 uppercase tracking-widest leading-none">
              <Award className="h-3 w-3 text-indigo-400" />
              Cognitive Rewards Centre
            </div>
            <h2 className="text-3xl font-black mt-2 tracking-tight">
              Redeem Study XP For Elite Perks
            </h2>
            <p className="text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
              Unlock prestigious certificates, active protection tokens, and premium AI tutor personas using the points accrued from active quizzes, code workshops, and summary extractions!
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0 bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md text-right min-w-[200px]">
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Available Balance:</span>
            <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-200 font-mono flex items-center justify-end gap-1">
              <Sparkles className="h-5 w-5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
              {points} XP
            </span>
            <span className="text-[10px] text-gray-400 mt-0.5">Keep studying to increase XP</span>
          </div>
        </div>
      </div>

      {activeBooster && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 flex items-center justify-between gap-4 text-left"
        >
          <div className="flex items-center gap-3">
            {activeBooster === "coffee" ? (
              <div className="h-9 w-9 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center animate-bounce">
                <Coffee className="h-5 w-5" />
              </div>
            ) : (
              <div className="h-9 w-9 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center animate-pulse">
                <Zap className="h-5 w-5 text-blue-400" />
              </div>
            )}
            <div>
              <h4 className="text-xs font-black uppercase text-gray-900 dark:text-white">
                {activeBooster === "coffee" ? "Simulated Coffee Surge Equipped" : "XP Multiplier Connected"}
              </h4>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">
                {activeBooster === "coffee" 
                  ? "Sipping sweet simulated coffee. Responsive halos and ambient interfaces are fully energized!" 
                  : "XP point gains inside tests and document summarizes are currently multiplied!"}
              </p>
            </div>
          </div>
          <button 
            onClick={resetAllBoosters}
            className="px-2.5 py-1 text-[10px] bg-red-500/10 text-red-500 hover:bg-red-500/15 border border-red-500/10 rounded-lg font-bold transition-all shrink-0 cursor-pointer"
          >
            Discharge Boost
          </button>
        </motion.div>
      )}

      {/* Main Grid: Redeem items and PDF certificate visual placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Store Grid - 2 Columns */}
        <div className="lg:col-span-2 space-y-4 text-left">
          <div className="p-4 bg-white/40 dark:bg-black/10 border border-slate-200/50 dark:border-white/5 rounded-xl">
            <h3 className="text-sm font-bold text-gray-950 dark:text-white flex items-center gap-1.5">
              <Star className="h-4.5 w-4.5 text-blue-500" />
              Rewards Catalogue
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Redeem rewards instantly. Balance is automatically synchronized</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rewardsList.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between glass-card transition-all duration-300 ${
                    item.purchased 
                      ? "border-green-500/20 bg-green-500/[0.02] dark:bg-green-500/[0.03]" 
                      : "border-slate-200/50 bg-white/55 dark:border-white/5 dark:bg-[#0c0e18]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center border shrink-0 ${
                        item.purchased 
                          ? "bg-green-500/15 text-green-500 border-green-500/20" 
                          : "bg-blue-500/10 text-blue-500 border-blue-500/25"
                      }`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      
                      <div className="flex flex-col text-right">
                        <span className="text-[9px] uppercase font-mono tracking-wider font-extrabold text-blue-500">{item.category}</span>
                        <span className="text-xs font-bold font-mono text-amber-500 flex items-center justify-end gap-0.5 mt-0.5">
                          {item.purchased ? (
                            <span className="text-green-500 flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" /> Unlocked
                            </span>
                          ) : (
                            `${item.cost} XP`
                          )}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-gray-950 dark:text-white">{item.title}</h4>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-white/5">
                    <button
                      onClick={() => handlePurchase(item)}
                      disabled={isGeneratingPdf && item.id === "cert_excellence"}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        item.purchased 
                          ? "bg-green-500/10 text-green-600 hover:bg-green-500/15 border border-green-500/10" 
                          : points >= item.cost
                          ? "bg-amber-500/10 text-amber-600 hover:bg-amber-500/15 border border-amber-500/10"
                          : "bg-gray-100 text-gray-400 dark:bg-white/5 dark:text-gray-500 cursor-not-allowed border border-transparent"
                      }`}
                    >
                      {item.purchased ? (
                        <>
                          <LockOpen className="h-3.5 w-3.5" />
                          {item.id === "cert_excellence" ? "Download PDF Certificate" : "Equipped / Unlocked"}
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Spend {item.cost} XP
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Certificate Landscape Mock Card - 1 Column */}
        <div className="space-y-6 text-left">
          <div className="rounded-2xl border border-slate-200/50 bg-white dark:border-white/10 dark:bg-[#0c0d15] p-5 shadow-lg relative overflow-hidden">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <Award className="h-4.5 w-4.5 text-blue-500" />
              Dynamic Certificate Tool
            </h3>
            
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
              Type your custom candidate name below to dynamically embed inside the certified PDF. Unlocking the award costs 150 study XP points.
            </p>

            <div className="mt-4 space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Candidate Moniker Name</label>
                <input
                  type="text"
                  placeholder="e.g. Marie Curie"
                  value={userName}
                  onChange={(e) => {
                    setUserName(e.target.value);
                    localStorage.setItem("scholars_nickname", e.target.value);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-202/60 dark:border-white/10 bg-white/70 dark:bg-black/20 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 text-gray-800 dark:text-white"
                />
              </div>

              {/* Landscape Interactive Certificate Mockup Box */}
              <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-slate-900 border-2 border-slate-800 p-4 text-white flex flex-col justify-between shadow-inner">
                {/* Board border mock */}
                <div className="absolute inset-1 border border-dashed border-slate-700 pointer-events-none z-0"></div>

                <div className="relative z-10 text-center space-y-1">
                  <span className="text-[7px] uppercase font-extrabold tracking-widest text-blue-400 block font-mono">Academic Achievement</span>
                  <h5 className="text-[11px] font-mono tracking-tighter text-white uppercase font-black">STUDY SYNC ACADEMIC UNION</h5>
                </div>

                <div className="relative z-10 text-center py-2">
                  <div className="text-[6px] italic text-slate-450 block">This credentials certifying award goes back to</div>
                  <div className="text-sm font-black text-amber-500 font-sans tracking-tight mt-0.5 max-w-full truncate">
                    {userName || "Honorary Scholar"}
                  </div>
                  <div className="text-[5px] text-slate-400 leading-snug tracking-wider mt-1 border-t border-slate-800 pt-1">
                    For outstanding performance and continuous focus of {points} XP study points, including a resilient studying streak of {streak} active calendar days.
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between text-[5px] text-slate-400 font-mono mt-2">
                  <span className="border-t border-slate-800 pt-1 w-2/5 text-center">Academic Dean</span>
                  <span className="text-yellow-500 font-bold max-w-[20%] text-center">SEAL</span>
                  <span className="border-t border-slate-800 pt-1 w-2/5 text-center">Board of Education</span>
                </div>
              </div>

              <button
                onClick={downloadCertificate}
                disabled={isGeneratingPdf}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-505 text-white shadow-lg shadow-indigo-500/15 cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Download className="h-4.5 w-4.5 shrink-0" />
                {isGeneratingPdf ? "Building landscape certificate..." : "Instantly Download PDF Cert"}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
