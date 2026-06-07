import React, { useState, useEffect } from "react";
import { 
  Trophy, Medal, Award, Flame, Search, Crown, ArrowUp, Star, Users, Target, ShieldCheck, 
  HelpCircle, Sparkles, TrendingUp, User, Play, ChevronRight, Activity
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db, auth } from "../firebase";
import { collection, query, orderBy, limit, getDocs, doc, updateDoc } from "firebase/firestore";

interface Scholar {
  uid: string;
  email: string;
  displayName: string;
  points: number;
  streak: number;
  quizzesCompleted: number;
  summarizedDocsCount: number;
  isCurrentUser?: boolean;
  avatarSeed?: number;
}

interface GlobalScholarsProps {
  userId: string | null;
  userEmail: string | null;
  userPoints: number;
  userStreak: number;
  quizzesCompleted: number;
  summarizedDocsCount: number;
  gainPoints: (points: number) => void;
  onLogActivity?: (type: string, title: string, details?: string) => void;
  onShowSystemToast?: (title: string, message: string) => void;
}

// Fixed seed of realistic competitor students to populate the leaderboard
const DEFAULT_SCHOLARS: Scholar[] = [
  {
    uid: "scholar-1",
    displayName: "Sophia Chen",
    email: "sophia.chen@mit.edu",
    points: 1240,
    streak: 18,
    quizzesCompleted: 14,
    summarizedDocsCount: 9,
    avatarSeed: 1
  },
  {
    uid: "scholar-2",
    displayName: "Liam Sterling",
    email: "l.sterling@stanford.edu",
    points: 980,
    streak: 12,
    quizzesCompleted: 9,
    summarizedDocsCount: 6,
    avatarSeed: 2
  },
  {
    uid: "scholar-3",
    displayName: "Hana Tanaka",
    email: "h.tanaka@tokyo-u.ac.jp",
    points: 850,
    streak: 15,
    quizzesCompleted: 11,
    summarizedDocsCount: 4,
    avatarSeed: 3
  },
  {
    uid: "scholar-4",
    displayName: "Diego Vance",
    email: "diego.vance@oxford.ac.uk",
    points: 620,
    streak: 8,
    quizzesCompleted: 6,
    summarizedDocsCount: 3,
    avatarSeed: 4
  },
  {
    uid: "scholar-5",
    displayName: "Emily Watson",
    email: "e.watson@harvard.edu",
    points: 540,
    streak: 9,
    quizzesCompleted: 5,
    summarizedDocsCount: 4,
    avatarSeed: 5
  },
  {
    uid: "scholar-6",
    displayName: "Aarav Mehta",
    email: "aarav.mehta@iitb.ac.in",
    points: 420,
    streak: 6,
    quizzesCompleted: 4,
    summarizedDocsCount: 2,
    avatarSeed: 6
  }
];

export default function GlobalScholars({
  userId,
  userEmail,
  userPoints,
  userStreak,
  quizzesCompleted,
  summarizedDocsCount,
  gainPoints,
  onLogActivity,
  onShowSystemToast
}: GlobalScholarsProps) {
  const [scholars, setScholars] = useState<Scholar[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"points" | "streak">("points");
  const [customNickname, setCustomNickname] = useState("");
  const [isUpdatingNickname, setIsUpdatingNickname] = useState(false);
  const [showNicknameModal, setShowNicknameModal] = useState(false);

  // Load and combine scholars from Firestore + Local Defaults
  const fetchGlobalScholars = async () => {
    setLoading(true);
    try {
      let liveScholars: Scholar[] = [];
      
      try {
        const usersRef = collection(db, "users");
        const q = query(usersRef, orderBy("points", "desc"), limit(20));
        const querySnapshot = await getDocs(q);
        
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          liveScholars.push({
            uid: docSnap.id,
            email: data.email || "student@studysync.edu",
            displayName: data.displayName || data.email?.split("@")[0] || "Active Scholar",
            points: data.points ?? 0,
            streak: data.streak ?? 0,
            quizzesCompleted: data.quizzesCompleted ?? 0,
            summarizedDocsCount: data.summarizedDocsCount ?? 0,
          });
        });
      } catch (err) {
        console.warn("Could not retrieve live Firestore users (checking sandboxed schema fallback):", err);
      }

      // Create Current User's dynamic item
      const safeNickname = customNickname || localStorage.getItem("scholars_nickname") || userEmail?.split("@")[0] || "You (Scholar)";
      const meScholarItem: Scholar = {
        uid: userId || "current-simulated",
        email: userEmail || "student@studysync.edu",
        displayName: safeNickname,
        points: userPoints,
        streak: userStreak,
        quizzesCompleted,
        summarizedDocsCount,
        isCurrentUser: true,
        avatarSeed: 7
      };

      // Filter default scholars list to exclude matching emails/ids if any registered
      const filteredDefaults = DEFAULT_SCHOLARS.filter(d => 
        !liveScholars.some(l => l.email.toLowerCase() === d.email.toLowerCase() || l.uid === d.uid) &&
        d.email.toLowerCase() !== (userEmail || "").toLowerCase()
      );

      // Union everything
      let combined = [...liveScholars];
      
      // If current user is already in the live scholars list, update their fields
      const meIdx = combined.findIndex(c => c.uid === (userId || "current-simulated") || c.email === userEmail);
      if (meIdx > -1) {
        combined[meIdx] = {
          ...combined[meIdx],
          displayName: safeNickname,
          points: userPoints,
          streak: userStreak,
          quizzesCompleted,
          summarizedDocsCount,
          isCurrentUser: true,
        };
      } else {
        combined.push(meScholarItem);
      }

      // Add default candidates
      combined = [...combined, ...filteredDefaults];

      // Sort by points or streak
      combined.sort((a, b) => b[sortBy] - a[sortBy]);

      setScholars(combined);

      // Sync stored nickname if available
      const cachedNick = localStorage.getItem("scholars_nickname");
      if (cachedNick && !customNickname) {
        setCustomNickname(cachedNick);
      }
    } catch (error) {
      console.error("Scholars indexing failure:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGlobalScholars();
  }, [userId, userEmail, userPoints, userStreak, quizzesCompleted, summarizedDocsCount, sortBy]);

  const handleUpdateNickname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customNickname.trim()) return;

    setIsUpdatingNickname(true);
    try {
      localStorage.setItem("scholars_nickname", customNickname.trim());
      
      if (userId) {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, {
          displayName: customNickname.trim()
        });
      }

      if (onShowSystemToast) {
        onShowSystemToast("Profile Synchronized", `Your scholars moniker updated to: "${customNickname.trim()}"`);
      }
      if (onLogActivity) {
        onLogActivity("profile_update", "Updated scholars leaderboard nickname", `Set designation to ${customNickname.trim()}`);
      }
      
      setShowNicknameModal(false);
      fetchGlobalScholars();
    } catch (err) {
      console.error("Failed nickname update:", err);
    } finally {
      setIsUpdatingNickname(false);
    }
  };

  // Filter list by search query
  const filteredScholars = scholars.filter(s => 
    s.displayName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Compute stats
  const myIndex = scholars.findIndex(s => s.isCurrentUser);
  const myRank = myIndex > -1 ? myIndex + 1 : null;
  const topScholar = scholars[0];
  
  // Dynamic color for index rank
  const getRankBadgeClasses = (index: number) => {
    switch (index) {
      case 0: return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case 1: return "bg-slate-300 text-slate-500 dark:text-slate-300 border-slate-305/20";
      case 2: return "bg-orange-600/10 text-orange-600 dark:text-orange-400 border-orange-500/20";
      default: return "bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-gray-400 border-transparent";
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Immersive Top Visual Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 px-6 py-8 border border-white/10 text-white shadow-2xl">
        <div className="absolute top-0 right-0 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl -z-10"></div>
        <div className="absolute bottom-[-20px] left-1/3 h-36 w-36 rounded-full bg-purple-500/10 blur-3xl -z-10"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30 uppercase tracking-widest leading-none">
              <Trophy className="h-3 w-3 text-amber-400" />
              Global Scholars Portal
            </div>
            <h2 className="text-3xl font-black mt-2 tracking-tight">
              Scholarly Peer Leadership Board
            </h2>
            <p className="text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
              Ascend structural bounds of academic excellence alongside elite users. Compete in diagnostic MCQ workloads, analyze dynamic textbooks to gain valuable study XP points, and defend your continuous studying streak!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowNicknameModal(true)}
              className="rounded-xl px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition-all border border-white/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              Update Moniker / Nickname
            </button>
            <button
              onClick={() => {
                gainPoints(30);
                if (onShowSystemToast) onShowSystemToast("XP Booster", "Claimed daily scholars registration attendance bonus (+30 XP)!");
              }}
              className="rounded-xl px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="h-4 w-4 text-amber-300 animate-spin" style={{ animationDuration: '4s' }} />
              Claim Daily Study XP
            </button>
          </div>
        </div>
      </div>

      {/* Podium Showcase Cards for Top 3 */}
      {!loading && scholars.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          
          {/* 2nd Place Card */}
          <div className="order-2 md:order-1 rounded-2xl border border-slate-200/50 bg-white/60 dark:border-white/5 dark:bg-[#0d0f19] p-5 flex flex-col items-center text-center relative overflow-hidden backdrop-blur-md shadow-md">
            <div className="absolute top-0 left-0 right-0 h-1 bg-slate-300"></div>
            <div className="relative mt-2">
              <div className="h-16 w-16 rounded-full bg-slate-500/10 border-2 border-slate-300 p-1 flex items-center justify-center">
                <div className="h-full w-full rounded-full bg-gradient-to-tr from-slate-400 to-slate-280 flex items-center justify-center text-white font-black text-xl">
                  {scholars[1]?.displayName.substring(0,2).toUpperCase()}
                </div>
              </div>
              <span className="absolute bottom-[-4px] right-[-4px] h-6 w-6 rounded-full bg-slate-300 border-2 border-white dark:border-[#0d0f19] text-[10px] font-black text-slate-800 flex items-center justify-center">
                2
              </span>
            </div>
            <h4 className="text-sm font-black text-gray-900 dark:text-white mt-4 truncate max-w-full">
              {scholars[1]?.displayName}
            </h4>
            <p className="text-[10px] text-gray-400 font-mono mt-0.5 truncate max-w-full">
              {scholars[1]?.email}
            </p>
            
            <div className="mt-4 grid grid-cols-2 gap-4 w-full border-t border-gray-100 dark:border-white/5 pt-3">
              <div>
                <span className="text-[9px] uppercase font-bold text-gray-400 block">Total Points</span>
                <span className="text-sm font-black text-slate-500 dark:text-slate-300 font-mono mt-0.5 block">{scholars[1]?.points} XP</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-gray-400 block">Active Streak</span>
                <span className="text-sm font-black text-orange-500 font-mono mt-0.5 block flex items-center justify-center gap-0.5">
                  <Flame className="h-4 w-4 fill-orange-500 text-orange-500 inline" />
                  {scholars[1]?.streak}d
                </span>
              </div>
            </div>
          </div>

          {/* 1st Place Crown Card */}
          <div className="order-1 md:order-2 rounded-2xl border-2 border-amber-500/30 bg-gradient-to-b from-amber-500/5 to-white/70 dark:to-[#171410] p-6 flex flex-col items-center text-center relative overflow-hidden backdrop-blur-md shadow-lg scale-[1.03] shadow-amber-500/5">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-400 to-amber-500"></div>
            <Crown className="h-6 w-6 text-amber-500 mb-1 animate-bounce" style={{ animationDuration: '3s' }} />
            
            <div className="relative">
              <div className="h-20 w-20 rounded-full bg-amber-500/10 border-4 border-amber-500 p-1 flex items-center justify-center">
                <div className="h-full w-full rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white font-black text-3xl shadow-md">
                  {scholars[0]?.displayName.substring(0,2).toUpperCase()}
                </div>
              </div>
              <span className="absolute bottom-[-4px] right-[-4px] h-7 w-7 rounded-full bg-amber-500 border-2 border-white dark:border-[#100c05] text-[12px] font-black text-white flex items-center justify-center">
                1
              </span>
            </div>
            
            <h4 className="text-base font-black text-gray-900 dark:text-white mt-4 flex items-center gap-1.5 truncate max-w-full">
              {scholars[0]?.displayName}
              <Star className="h-4 w-4 fill-amber-400 text-amber-400 shrink-0" />
            </h4>
            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-mono mt-0.5 truncate max-w-full font-bold">
              {scholars[0]?.email}
            </p>
            
            <div className="mt-4 grid grid-cols-2 gap-4 w-full border-t border-amber-500/10 pt-4">
              <div>
                <span className="text-[9px] uppercase font-bold text-amber-600/70 dark:text-amber-400/70 block">Academic Score</span>
                <span className="text-base font-black text-amber-600 dark:text-amber-400 font-mono mt-0.5 block">{scholars[0]?.points} Cumulative</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-amber-600/70 dark:text-amber-400/70 block">Elite Streak</span>
                <span className="text-base font-black text-orange-500 font-mono mt-0.5 block flex items-center justify-center gap-0.5">
                  <Flame className="h-4.5 w-4.5 fill-orange-500 text-orange-500 inline animate-pulse" />
                  {scholars[0]?.streak} Days
                </span>
              </div>
            </div>
          </div>

          {/* 3rd Place Card */}
          <div className="order-3 rounded-2xl border border-slate-200/50 bg-white/60 dark:border-white/5 dark:bg-[#0d0f19] p-5 flex flex-col items-center text-center relative overflow-hidden backdrop-blur-md shadow-md">
            <div className="absolute top-0 left-0 right-0 h-1 bg-orange-600"></div>
            <div className="relative mt-2">
              <div className="h-16 w-16 rounded-full bg-orange-600/10 border-2 border-orange-650 p-1 flex items-center justify-center">
                <div className="h-full w-full rounded-full bg-gradient-to-tr from-orange-500 to-orange-380 flex items-center justify-center text-white font-black text-xl">
                  {scholars[2]?.displayName.substring(0,2).toUpperCase()}
                </div>
              </div>
              <span className="absolute bottom-[-4px] right-[-4px] h-6 w-6 rounded-full bg-orange-600 border-2 border-white dark:border-[#0d0f19] text-[10px] font-black text-white flex items-center justify-center">
                3
              </span>
            </div>
            <h4 className="text-sm font-black text-gray-900 dark:text-white mt-4 truncate max-w-full">
              {scholars[2]?.displayName}
            </h4>
            <p className="text-[10px] text-gray-400 font-mono mt-0.5 truncate max-w-full">
              {scholars[2]?.email}
            </p>
            
            <div className="mt-4 grid grid-cols-2 gap-4 w-full border-t border-gray-100 dark:border-white/5 pt-3">
              <div>
                <span className="text-[9px] uppercase font-bold text-gray-400 block">Total Points</span>
                <span className="text-sm font-black text-orange-700 dark:text-orange-400 font-mono mt-0.5 block">{scholars[2]?.points} XP</span>
              </div>
              <div>
                <span className="text-[9px] uppercase font-bold text-gray-400 block">Active Streak</span>
                <span className="text-sm font-black text-orange-500 font-mono mt-0.5 block flex items-center justify-center gap-0.5">
                  <Flame className="h-4 w-4 fill-orange-500 text-orange-500 inline" />
                  {scholars[2]?.streak}d
                </span>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Main List and Sidebar Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Scholars Interactive List (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Header Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-slate-200/50 bg-white/80 dark:border-white/10 dark:bg-black/10 backdrop-blur-md">
            
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute inset-y-0 left-0 pl-3.5 h-full w-4.5 text-gray-400 flex items-center pointer-events-none" />
              <input
                id="scholar-search-input"
                type="text"
                placeholder="Search scholars..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#070710] text-gray-800 dark:text-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Sorting Toggles */}
            <div className="flex items-center gap-2 self-end sm:self-center">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">Sort Monarchy:</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-white/10 p-0.5 bg-gray-50 dark:bg-black/20">
                <button
                  onClick={() => setSortBy("points")}
                  className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors cursor-pointer ${sortBy === "points" ? "bg-blue-600 text-white" : "text-gray-500 hover:text-gray-900 dark:text-gray-400"}`}
                >
                  By Points (XP)
                </button>
                <button
                  onClick={() => setSortBy("streak")}
                  className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors cursor-pointer ${sortBy === "streak" ? "bg-blue-600 text-white" : "text-gray-500 hover:text-gray-900 dark:text-gray-400"}`}
                >
                  By Streak
                </button>
              </div>
            </div>

          </div>

          {/* Scholars Table List Wrapper */}
          <div className="rounded-xl border border-slate-205/50 bg-white/40 dark:border-white/5 dark:bg-black/15 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-sm font-semibold text-gray-500 flex flex-col items-center gap-3">
                <Activity className="h-6 w-6 animate-spin text-blue-500" />
                <span>Synchronizing Global Leaderboard...</span>
              </div>
            ) : filteredScholars.length === 0 ? (
              <div className="p-12 text-center text-sm text-gray-500 font-medium">
                No matching academic scholars located.
              </div>
            ) : (
              <div className="divide-y divide-gray-150 dark:divide-white/5">
                {filteredScholars.map((scholar, idx) => {
                  const originalIndex = scholars.findIndex(s => s.uid === scholar.uid);
                  const isCurrentUser = scholar.isCurrentUser;
                  
                  return (
                    <div
                      key={scholar.uid}
                      className={`p-4 flex items-center justify-between gap-4 transition-colors ${isCurrentUser ? "bg-blue-500/5 dark:bg-blue-500/10 border-l-4 border-blue-500" : "hover:bg-gray-50/50 dark:hover:bg-white/5"}`}
                    >
                      {/* Left Block Rank, Avatar, Name */}
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Rank Badge */}
                        <div className={`h-6 w-6 rounded-md font-mono font-black text-[10px] flex items-center justify-center border shrink-0 ${getRankBadgeClasses(originalIndex)}`}>
                          {originalIndex + 1}
                        </div>

                        {/* Scholar Initials Circle */}
                        <div className={`h-9 w-9 rounded-full ${isCurrentUser ? "bg-blue-500 text-white" : "bg-slate-200 dark:bg-white/5 text-gray-700 dark:text-gray-300"} flex items-center justify-center font-bold text-xs font-mono shrink-0 border border-slate-3007/10`}>
                          {scholar.displayName.substring(0, 2).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 max-w-full">
                            <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                              {scholar.displayName}
                            </span>
                            {isCurrentUser && (
                              <span className="text-[8px] uppercase tracking-wider bg-blue-500 text-white px-1.5 py-0.5 rounded font-black">
                                YOU
                              </span>
                            )}
                            {originalIndex === 0 && (
                              <Crown className="h-3.5 w-3.5 text-amber-400 fill-amber-400 shrink-0" />
                            )}
                          </div>
                          <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate max-w-[140px] sm:max-w-xs block font-mono">
                            {scholar.email}
                          </span>
                        </div>
                      </div>

                      {/* Right Block Stats Counters */}
                      <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                        
                        {/* Extra Mini statistics (Quizzes and Summaries count) */}
                        <div className="hidden sm:flex flex-col text-right">
                          <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Activities</span>
                          <span className="text-[10px] text-gray-500 dark:text-gray-300 font-medium">
                            {scholar.quizzesCompleted} Quizzes • {scholar.summarizedDocsCount} Docs
                          </span>
                        </div>

                        {/* Streak Badge */}
                        <div className="flex items-center gap-1 bg-orange-500/10 dark:bg-orange-500/5 px-2 py-1 rounded-lg border border-orange-500/20 text-orange-600 dark:text-orange-400">
                          <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                          <span className="text-[11px] font-black font-mono">{scholar.streak}d</span>
                        </div>

                        {/* Points Counter */}
                        <div className="w-16 text-right">
                          <span className="text-[11px] font-black text-gray-900 dark:text-white font-mono block">
                            {scholar.points}
                          </span>
                          <span className="text-[8px] text-gray-400 block uppercase font-bold tracking-wider">XP</span>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Dynamic Sidebar Ranking summary (1 Col) */}
        <div className="space-y-6">
          
          {/* Card: Current Scholar Profile Position Details */}
          <div className="rounded-xl border border-slate-200/50 bg-white dark:border-white/10 dark:bg-[#0c0d15] p-5 shadow-lg relative overflow-hidden">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1">
              <Star className="h-4 w-4 text-blue-500" />
              Your Leaderboard Standing
            </h3>

            <div className="mt-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400 block">Current Ranking:</span>
                <span className="text-[28px] font-black leading-none text-blue-500 font-mono mt-1 block">
                  {myRank ? `#${myRank}` : "Unranked"} <span className="text-xs text-gray-400 font-medium font-sans">of {scholars.length}</span>
                </span>
              </div>

              <div className="h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                <Trophy className="h-6 w-6" />
              </div>
            </div>

            {/* Overtake context */}
            {myIndex > 0 && scholars[myIndex - 1] && (
              <div className="mt-4 p-3 rounded-lg bg-gray-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 text-[11px]">
                <div className="text-gray-600 dark:text-gray-300 font-bold">
                  Next target upstream:
                </div>
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mt-1">
                  <span>{scholars[myIndex - 1].displayName}</span>
                  <span className="font-mono text-blue-500 font-bold">+{scholars[myIndex - 1].points - userPoints} XP Needed</span>
                </div>
              </div>
            )}

            {/* Profile Level Tracker bar */}
            <div className="mt-5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 font-semibold">
                <span>Scholar Level {Math.floor(userPoints / 500) + 1}</span>
                <span>{userPoints % 500} / 500 XP to next tier</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-white/5 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(((userPoints % 500) / 500) * 100, 100)}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Card: Weekly Scholars Arena Community Target */}
          <div className="rounded-xl border border-slate-200/50 bg-white dark:border-white/10 dark:bg-[#0c0d15] p-5 shadow-lg relative overflow-hidden">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <Target className="h-4.5 w-4.5 text-rose-500 animate-pulse" />
              Arena Community Challenge
            </h3>

            <div className="mt-3">
              <div className="text-lg font-black text-gray-900 dark:text-white leading-tight">
                Academic XP Target Defended
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-normal">
                Active scholars are pushing boundaries. Maintain our global student threshold to unlock premium resource modules.
              </p>
            </div>

            {/* Target XP bar */}
            <div className="space-y-1 bg-slate-50 dark:bg-white/5 rounded-xl p-3 border border-slate-210/10 mt-4">
              <div className="flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                <span className="font-bold text-gray-700 dark:text-gray-200">Current Arena Pool:</span>
                <span className="font-mono font-bold text-rose-500">4,790 / 5,000 XP</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-white/10 overflow-hidden mt-1">
                <div className="h-full bg-rose-500 rounded-full" style={{ width: "95.8%" }}></div>
              </div>
              <div className="text-[9px] text-slate-400 pt-1 flex justify-between">
                <span>REWARD FOR ALL: Ad-free Summarizer</span>
                <span className="font-bold text-emerald-400">95% Saved</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Nickname Modification modal backdrop popup */}
      <AnimatePresence>
        {showNicknameModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-2xl relative"
            >
              <h4 className="text-base font-black text-gray-950 dark:text-white">
                Modify Leaderboard Moniker
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Customize the designation string that other students around the globe see on leaderboards.
              </p>

              <form onSubmit={handleUpdateNickname} className="space-y-4 mt-4">
                <div className="space-y-1">
                  <label htmlFor="nickname-input" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Scholarly Moniker / Accent
                  </label>
                  <input
                    id="nickname-input"
                    type="text"
                    maxLength={18}
                    required
                    placeholder="Enter nickname (e.g. Isaac Newton)"
                    value={customNickname}
                    onChange={(e) => setCustomNickname(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-slate-950 text-gray-800 dark:text-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-gray-400"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNicknameModal(false)}
                    className="px-3.5 py-2 text-xs font-bold rounded-xl border border-gray-100 hover:bg-gray-50 text-gray-500 dark:border-white/5 dark:text-gray-400 dark:hover:bg-white/5 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingNickname}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    {isUpdatingNickname ? "Saving Nickname..." : "Save Moniker"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
