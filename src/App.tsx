import React, { useState, useEffect } from "react";
import Navigation from "./components/Navigation";
import SearchOverlay from "./components/SearchOverlay";
import Dashboard from "./components/Dashboard";
import StudyAgent from "./components/StudyAgent";
import Summarizer from "./components/Summarizer";
import QuizEngine from "./components/QuizEngine";
import StudyTerminal from "./components/StudyTerminal";
import GlobalScholars from "./components/GlobalScholars";
import WorkspaceHub from "./components/WorkspaceHub";
import TestRegistry from "./components/TestRegistry";
import CognitiveRewards from "./components/CognitiveRewards";
import { StudySummary } from "./types";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, updateDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase";
import Auth from "./components/Auth";
import { Bell } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

export default function App() {
  const [currentTab, setCurrentTab] = useState("dashboard");
  const [darkMode, setDarkMode] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Scholars diagnostic progress states
  const [streak, setStreak] = useState(5);
  const [points, setPoints] = useState(340);
  const [quizzesCompleted, setQuizzesCompleted] = useState(2);
  const [summarizedDocsCount, setSummarizedDocsCount] = useState(1);

  // States to pass custom target data downstream
  const [quickQuizSubject, setQuickQuizSubject] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [presetRawText, setPresetRawText] = useState("");

  // Storage of summaries created during active session
  const [summaries, setSummaries] = useState<StudySummary[]>([]);

  // User Authenticated States
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [bypassAuth, setBypassAuth] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  // Custom Toast Popup alerts
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);

  const showSystemToast = (title: string, message: string) => {
    setToast({ title, message });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Auth Observer Integration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        setUserEmail(user.email);
        setBypassAuth(false);
        try {
          const userRef = doc(db, "users", user.uid);
          const snapDoc = await getDoc(userRef);
          if (snapDoc.exists()) {
            const data = snapDoc.data();
            setPoints(data.points ?? 100);
            setStreak(data.streak ?? 1);
            setQuizzesCompleted(data.quizzesCompleted ?? 0);
            setSummarizedDocsCount(data.summarizedDocsCount ?? 0);
          }
        } catch (err) {
          console.warn("Failed retrieving user profile payload:", err);
        }
      } else {
        setUserId(null);
        setUserEmail(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUserId(null);
      setUserEmail(null);
      setBypassAuth(false);
      showSystemToast("Signed Out", "Successfully signed out of cloud session.");
    } catch (err) {
      console.warn("Failed sign out:", err);
    }
  };

  // Monitor Dark mode state to add class to root element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Load stats from localStorage if available
  useEffect(() => {
    const cachedStreak = localStorage.getItem("intellect_streak");
    const cachedPoints = localStorage.getItem("intellect_points");
    const cachedQuizzes = localStorage.getItem("intellect_quizzes");
    const cachedDocs = localStorage.getItem("intellect_docs");

    if (cachedStreak) setStreak(Number(cachedStreak));
    if (cachedPoints) setPoints(Number(cachedPoints));
    if (cachedQuizzes) setQuizzesCompleted(Number(cachedQuizzes));
    if (cachedDocs) setSummarizedDocsCount(Number(cachedDocs));
  }, []);

  // Update localStorage & Firebase helper
  const gainPoints = async (amount: number) => {
    let nextPoints = points;
    setPoints((prev) => {
      const next = prev + amount;
      nextPoints = next;
      localStorage.setItem("intellect_points", String(next));
      return next;
    });

    let nextStreak = streak;
    // Random dynamic increment of streak occasionally inside active sessions
    if (Math.random() > 0.8) {
      setStreak((prev) => {
        const next = prev + 1;
        nextStreak = next;
        localStorage.setItem("intellect_streak", String(next));
        return next;
      });
    }

    if (userId) {
      try {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, {
          points: nextPoints,
          streak: nextStreak
        });
      } catch (err) {
        console.warn("Points sync delayed:", err);
      }
    }
    
    showSystemToast("Reward Added", `Synchronized +${amount} points into your profile account!`);
  };

  const incrementQuizzesCount = async () => {
    let nextCount = quizzesCompleted + 1;
    setQuizzesCompleted((prev) => {
      const next = prev + 1;
      nextCount = next;
      localStorage.setItem("intellect_quizzes", String(next));
      return next;
    });

    if (userId) {
      try {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, { quizzesCompleted: nextCount });
      } catch (err) {
        console.warn("Quiz count sync delayed:", err);
      }
    }
  };

  const incrementDocsCount = async () => {
    let nextCount = summarizedDocsCount + 1;
    setSummarizedDocsCount((prev) => {
      const next = prev + 1;
      nextCount = next;
      localStorage.setItem("intellect_docs", String(next));
      return next;
    });

    if (userId) {
      try {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, { summarizedDocsCount: nextCount });
      } catch (err) {
        console.warn("Summary count sync delayed:", err);
      }
    }
  };

  // Helper to dispatch logged actions to the server-side timeline database
  const handleLogActivity = async (type: string, title: string, details?: string) => {
    try {
      await fetch("/api/log-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, title, details }),
      });
    } catch (err) {
      console.warn("Activity logs synchronization delayed:", err);
    }

    if (userId) {
      try {
        const actId = `log-${Math.random().toString(36).substring(7)}`;
        const actRef = doc(db, "users", userId, "activities", actId);
        await setDoc(actRef, {
          id: actId,
          userId,
          type,
          title,
          details: details || "",
          timestamp: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Cloud log insertion delayed:", err);
      }
    }
  };

  const handleSummaryGenerated = (summary: StudySummary) => {
    setSummaries((prev) => [summary, ...prev]);
  };

  // Handles search inputs from command palette jump-points
  const handleSearchSelected = (type: string, query: string) => {
    if (type === "quiz") {
      setQuickQuizSubject(query);
      setCurrentTab("quizzes");
    } else if (type === "topic" || type === "ai-prompt") {
      setCustomPrompt(query);
      setCurrentTab("agent");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-gray-900 transition-colors duration-200 dark:bg-[#050507] dark:text-gray-100 pb-20 lg:pb-0 relative overflow-hidden">
      
      {/* Dynamic Ambient Blur Spheres for Frosted Glass Theme */}
      <div className="absolute top-[-100px] left-[-100px] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-blue-500/15 dark:bg-blue-600/20 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[15%] right-[-100px] w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] bg-purple-500/15 dark:bg-purple-600/20 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none z-0"></div>

      {/* Toast Alert Popups */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 pointer-events-none"
          >
            <div className="rounded-2xl border border-blue-500/10 bg-white/95 dark:bg-[#121420]/95 shadow-xl p-4 flex gap-3 backdrop-blur-md pointer-events-auto">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-blue-500">
                <Bell className="h-4 w-4 animate-pulse" />
              </div>
              <div className="text-left">
                <h5 className="text-[11px] font-black text-gray-900 dark:text-white uppercase tracking-wider">{toast.title}</h5>
                <p className="mt-0.5 text-[11px] text-gray-502 dark:text-gray-400 leading-normal">{toast.message}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10">
        {/* Search overlay command palette modal */}
        <SearchOverlay
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onSearchSelected={handleSearchSelected}
        />

        {/* Navigation Top elements */}
        <Navigation
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          streak={streak}
          points={points}
          onOpenSearch={() => setIsSearchOpen(true)}
          userId={userId}
          userEmail={userEmail}
          onSignOut={handleSignOut}
          onShowSystemToast={showSystemToast}
        />

        {/* Primary tab views sandbox container */}
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 relative z-10">
          
          {!userId && !bypassAuth && authReady ? (
            <Auth 
              onAuthSuccess={(uid, email) => {
                setUserId(uid);
                setUserEmail(email);
                showSystemToast("Authenticated", `Welcome, study stream synchronized!`);
              }}
              onContinueAsGuest={() => {
                setBypassAuth(true);
                showSystemToast("Simulation", "Running offline simulated storage.");
              }}
            />
          ) : (
            <>
              {currentTab === "dashboard" && (
                <Dashboard
                  streak={streak}
                  points={points}
                  quizzesCompleted={quizzesCompleted}
                  summarizedDocsCount={summarizedDocsCount}
                  setCurrentTab={setCurrentTab}
                  setQuickQuizSubject={setQuickQuizSubject}
                  setCustomPrompt={setCustomPrompt}
                  setPresetRawText={setPresetRawText}
                  userId={userId}
                />
              )}

              {currentTab === "agent" && (
                <StudyAgent
                  customPrompt={customPrompt}
                  setCustomPrompt={setCustomPrompt}
                  gainPoints={gainPoints}
                  onLogActivity={handleLogActivity}
                />
              )}

              {currentTab === "summarizer" && (
                <Summarizer
                  presetRawText={presetRawText}
                  setPresetRawText={setPresetRawText}
                  onSummaryGenerated={handleSummaryGenerated}
                  gainPoints={gainPoints}
                  incrementDocsCount={incrementDocsCount}
                  onLogActivity={handleLogActivity}
                  setQuickQuizSubject={setQuickQuizSubject}
                  setCurrentTab={setCurrentTab}
                />
              )}

              {currentTab === "quizzes" && (
                <QuizEngine
                  quizSubject={quickQuizSubject}
                  setQuizSubject={setQuickQuizSubject}
                  gainPoints={gainPoints}
                  incrementQuizzesCount={incrementQuizzesCount}
                  onLogActivity={handleLogActivity}
                />
              )}

              {currentTab === "terminal" && (
                <StudyTerminal
                  gainPoints={gainPoints}
                  onLogActivity={handleLogActivity}
                />
              )}

              {currentTab === "scholars" && (
                <GlobalScholars
                  userId={userId}
                  userEmail={userEmail}
                  userPoints={points}
                  userStreak={streak}
                  quizzesCompleted={quizzesCompleted}
                  summarizedDocsCount={summarizedDocsCount}
                  gainPoints={gainPoints}
                  onLogActivity={handleLogActivity}
                  onShowSystemToast={showSystemToast}
                />
              )}

              {currentTab === "rewards" && (
                <CognitiveRewards
                  points={points}
                  streak={streak}
                  gainPoints={gainPoints}
                  onLogActivity={handleLogActivity}
                  onShowSystemToast={showSystemToast}
                  userEmail={userEmail}
                />
              )}

              {currentTab === "workspace" && (
                <WorkspaceHub
                  userId={userId}
                  userEmail={userEmail}
                  summaries={summaries}
                  gainPoints={gainPoints}
                  onLogActivity={handleLogActivity}
                  onShowSystemToast={showSystemToast}
                  setPresetRawText={setPresetRawText}
                  setCurrentTab={setCurrentTab}
                />
              )}

              {currentTab === "test-registry" && (
                <TestRegistry
                  userId={userId}
                  onLogActivity={handleLogActivity}
                  onShowSystemToast={showSystemToast}
                />
              )}
            </>
          )}

        </main>
      </div>
    </div>
  );
}
