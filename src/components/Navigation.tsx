import React from "react";
import { BookOpen, Search, Sun, Moon, Flame, Sparkles, Terminal, LogOut, Coffee, Activity, Trophy, Cloud, Award } from "lucide-react";
import { motion } from "motion/react";
import NotificationCenter from "./NotificationCenter";

interface NavigationProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  streak: number;
  points: number;
  onOpenSearch: () => void;
  userEmail: string | null;
  userId: string | null;
  onSignOut: () => void;
  onShowSystemToast?: (title: string, message: string) => void;
}

export default function Navigation({
  currentTab,
  setCurrentTab,
  darkMode,
  setDarkMode,
  streak,
  points,
  onOpenSearch,
  userEmail,
  userId,
  onSignOut,
  onShowSystemToast,
}: NavigationProps) {
  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: Coffee },
    { id: "agent", label: "AI Study Agent", icon: Sparkles },
    { id: "summarizer", label: "Revision Summarizer", icon: BookOpen },
    { id: "quizzes", label: "Diagnostic Quizzes", icon: Flame },
    { id: "terminal", label: "Study Workshop", icon: Terminal },
    { id: "scholars", label: "Global Scholars", icon: Trophy },
    { id: "rewards", label: "Rewards Store", icon: Award },
    { id: "workspace", label: "Workspace Spaces", icon: Cloud },
    { id: "test-registry", label: "Test Registry", icon: Activity },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-200/50 bg-white/45 dark:border-white/10 dark:bg-white/5 backdrop-blur-lg transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo Section */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentTab("dashboard")}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-1">
              AI Student <span className="text-blue-500 dark:text-blue-400">Library</span>
            </h1>
            <p className="hidden text-xs text-gray-400 dark:text-gray-500 sm:block font-mono">
              v1.5 Full-Stack Library System
            </p>
          </div>
        </div>

        {/* Center Desktop Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-${tab.id}`}
                onClick={() => setCurrentTab(tab.id)}
                className={`relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                  isActive
                    ? "text-blue-600 dark:text-white"
                    : "text-gray-600 hover:text-gray-900 hover:bg-white/20 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/5"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabIndicator"
                    className="absolute inset-0 rounded-lg bg-white/70 dark:bg-white/10 border border-gray-200/50 dark:border-white/10 backdrop-blur-xs shadow-sm -z-10"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className={`h-4 w-4 ${isActive ? "text-blue-500 dark:text-blue-400 font-bold" : "text-gray-400"}`} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Corner Control Panel */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Quick Search Trigger */}
          <button
            id="nav-search-btn"
            onClick={onOpenSearch}
            className="flex items-center justify-center rounded-lg p-2 text-gray-600 hover:bg-white/30 hover:text-gray-800 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors border border-gray-200/40 dark:border-white/10 bg-white/10 sm:px-3 sm:py-1.5 sm:gap-2"
          >
            <Search className="h-4 w-4" />
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-gray-200/30 bg-white/30 px-1.5 font-mono text-[10px] font-medium text-gray-400 dark:border-white/10 dark:bg-white/5">
              ⌘K
            </kbd>
          </button>

          {/* Revision Streak Counter */}
          <div className="flex items-center gap-1 bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2 py-1 rounded-lg text-xs font-bold border border-amber-500/20 dark:border-amber-500/10">
            <Flame className="h-4 w-4 fill-current animate-pulse text-amber-500" />
            <span>{streak} Days</span>
          </div>

          {/* Study Points Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 px-2 py-1 rounded-lg text-xs font-bold border border-blue-500/20 dark:border-blue-500/10">
            <Sparkles className="h-3.5 w-3.5 text-blue-500" />
            <span>{points} pts</span>
          </div>

          {/* Theme Switcher Toggle */}
          <button
            id="theme-toggle-btn"
            onClick={() => setDarkMode(!darkMode)}
            className="rounded-lg p-2 text-gray-500 hover:bg-white/30 dark:text-gray-400 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Toggle theme mode"
          >
            {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
          </button>

          {/* Active Notifications System Drawer */}
          <NotificationCenter userId={userId} onShowSystemToast={onShowSystemToast} />

          {/* Active User session & Logout */}
          {userEmail ? (
            <div className="flex items-center gap-2 border-l border-gray-200/40 dark:border-white/10 pl-2 lg:pl-3.5">
              <div className="hidden md:flex flex-col text-right">
                <span className="text-[10px] font-bold text-gray-800 dark:text-gray-250 truncate max-w-[120px]">
                  {userEmail}
                </span>
                <span className="text-[9px] text-emerald-500 font-bold block">Active Scholar</span>
              </div>
              <button
                id="sign-out-btn"
                onClick={onSignOut}
                className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-all border border-transparent hover:border-rose-500/10"
                title="Log Out"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:block text-[10px] bg-purple-500/10 text-purple-600 dark:text-purple-400 font-black px-2 py-1 rounded-lg border border-purple-500/10 uppercase tracking-widest text-center">
              Guest
            </div>
          )}
        </div>
      </div>

      {/* Lightweight Bottom Navigation Bar for Mobile Devices */}
      <div className="lg:hidden fixed bottom-0 left-0 z-40 w-full border-t border-gray-200/50 bg-white/50 dark:border-white/10 dark:bg-neutral-900/40 backdrop-blur-lg py-2 px-3 flex justify-around shadow-lg">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={`mob-${tab.id}`}
              onClick={() => setCurrentTab(tab.id)}
              className={`flex flex-col items-center gap-1 px-2 py-1 text-center text-[10px] font-semibold transition-colors ${
                isActive ? "text-blue-600 dark:text-blue-405" : "text-gray-500 dark:text-gray-400"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label.split(" ")[tab.label.split(" ").length - 1]}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
