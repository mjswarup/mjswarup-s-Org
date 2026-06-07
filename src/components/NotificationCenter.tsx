import React, { useState, useEffect } from "react";
import { Bell, X, Check, Settings, Sparkles, Flame, RefreshCw, Volume2, Shield } from "lucide-react";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db, auth } from "../firebase";
import { motion, AnimatePresence } from "motion/react";

interface NotificationCenterProps {
  userId: string | null;
  onShowSystemToast?: (title: string, message: string) => void;
}

interface NotificationItem {
  id: string;
  sender: "content" | "syllabus" | "streak";
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
}

export default function NotificationCenter({ userId, onShowSystemToast }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"inbox" | "settings">("inbox");
  const [unreadCount, setUnreadCount] = useState(3);

  // Settings Toggles (Opt-In Preferences)
  const [optInNewContent, setOptInNewContent] = useState(true);
  const [optInSyllabusUpdates, setOptInSyllabusUpdates] = useState(true);
  const [optInPersonalizedStreaks, setOptInPersonalizedStreaks] = useState(true);

  // Pre-loaded alerts matching user requests
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "alert-1",
      sender: "streak",
      title: "Daily Streak Warning",
      message: "Finish a quiz study session to secure your 5-day active revision streak!",
      timestamp: new Date(Date.now() - 1000 * 60 * 18), // 18m ago
      read: false
    },
    {
      id: "alert-2",
      sender: "content",
      title: "Active Challenge Updated",
      message: "New diagnostic exams for 'Art of the Italian Renaissance' have been synthesized by AI.",
      timestamp: new Date(Date.now() - 1000 * 60 * 95), // 95m ago
      read: false
    },
    {
      id: "alert-3",
      sender: "syllabus",
      title: "Active Syllabus Syllabus Alert",
      message: "Divide-and-Conquer Quicksort study materials adjusted to intermediate complexity.",
      timestamp: new Date(Date.now() - 1000 * 60 * 420), // 7 hrs ago
      read: false
    }
  ]);

  // Sync Preferences with Firebase or LocalStorage
  useEffect(() => {
    const fetchSettings = async () => {
      if (!userId) {
        // Fallback to local storage for guests
        const localContent = localStorage.getItem("opt_new_content");
        const localSyllabus = localStorage.getItem("opt_syllabus");
        const localStreak = localStorage.getItem("opt_streaks");
        if (localContent !== null) setOptInNewContent(localContent === "true");
        if (localSyllabus !== null) setOptInSyllabusUpdates(localSyllabus === "true");
        if (localStreak !== null) setOptInPersonalizedStreaks(localStreak === "true");
        return;
      }

      setLoading(true);
      try {
        const notifDocRef = doc(db, "users", userId, "settings", "notifications");
        const docSnap = await getDoc(notifDocRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setOptInNewContent(data.optInNewContent ?? true);
          setOptInSyllabusUpdates(data.optInSyllabusUpdates ?? true);
          setOptInPersonalizedStreaks(data.optInPersonalizedStreaks ?? true);
        } else {
          // Provision default preferences
          await setDoc(notifDocRef, {
            userId,
            optInNewContent: true,
            optInSyllabusUpdates: true,
            optInPersonalizedStreaks: true
          });
        }
      } catch (err) {
        console.warn("Failed fetching notification preferences:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [userId]);

  // Save Settings Changes helper
  const handleToggle = async (type: "content" | "syllabus" | "streak", currentValue: boolean) => {
    const newValue = !currentValue;
    if (type === "content") {
      setOptInNewContent(newValue);
      if (!userId) localStorage.setItem("opt_new_content", String(newValue));
    } else if (type === "syllabus") {
      setOptInSyllabusUpdates(newValue);
      if (!userId) localStorage.setItem("opt_syllabus", String(newValue));
    } else {
      setOptInPersonalizedStreaks(newValue);
      if (!userId) localStorage.setItem("opt_streaks", String(newValue));
    }

    if (userId) {
      try {
        const notifDocRef = doc(db, "users", userId, "settings", "notifications");
        await updateDoc(notifDocRef, {
          [`optIn${type.charAt(0).toUpperCase() + type.slice(1)}`]: newValue
        });
      } catch (err) {
        console.warn("Preference update synchronization delayed:", err);
      }
    }

    if (onShowSystemToast) {
      const typeLabel = type === "content" ? "New Content" : type === "syllabus" ? "Syllabus Alerts" : "Streak Warnings";
      onShowSystemToast(
        "Preference Saved",
        `You have ${newValue ? "opted-in to" : "opted-out from"} receiving ${typeLabel}.`
      );
    }
  };

  // Keep unread count correct
  useEffect(() => {
    const count = notifications.filter(n => !n.read).length;
    setUnreadCount(count);
  }, [notifications]);

  // Mark specific notification as read
  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  // Mark all alerts as read
  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    if (onShowSystemToast) {
      onShowSystemToast("All Cleared", "Successfully marked all inbox updates as read.");
    }
  };

  // Clean all notifications
  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // Interactive diagnostic test alert trigger to verify functionality
  const triggerTestAlert = (type: "content" | "syllabus" | "streak") => {
    let qualifies = false;
    let title = "";
    let message = "";

    if (type === "content") {
      qualifies = optInNewContent;
      title = "New Content Alert";
      message = "AI synthesized 10 new test questions for 'Organic Chemistry and Esters'.";
    } else if (type === "syllabus") {
      qualifies = optInSyllabusUpdates;
      title = "Syllabus update Alert";
      message = "Quantum Physics room guidelines revised for new candidate review.";
    } else {
      qualifies = optInPersonalizedStreaks;
      title = "Personalized Streak Warning";
      message = "Secure the diagnostic lead! Streak milestones can be acquired in the next hour.";
    }

    if (!qualifies) {
      if (onShowSystemToast) {
        onShowSystemToast(
          "Trigger Stopped",
          `Unable to trigger update since you opted-out of this notification category.`
        );
      }
      return;
    }

    const newAlert: NotificationItem = {
      id: `alert-test-${Date.now()}`,
      sender: type,
      title,
      message,
      timestamp: new Date(),
      read: false
    };

    setNotifications(prev => [newAlert, ...prev]);

    if (onShowSystemToast) {
      onShowSystemToast(title, message);
    }
  };

  return (
    <div className="relative">
      {/* Head Trigger Icon */}
      <button
        id="notification-bell-trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-xl glass-card-interactive shadow-sm text-gray-500 hover:text-blue-500 hover:border-blue-500/30 font-bold transition-all border border-gray-200/50 dark:border-white/10 dark:text-gray-400 cursor-pointer"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white ring-2 ring-white dark:ring-[#050507]">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Slide-out Sidebar Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop layer */}
            <div 
              className="fixed inset-0 bg-black/20 dark:bg-black/40 backdrop-blur-xs z-50 transition-opacity"
              onClick={() => setIsOpen(false)}
            />

            {/* Cabinet body */}
            <motion.div
              initial={{ opacity: 0, x: 250 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 250 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed top-0 right-0 h-full w-[350px] shadow-2xl bg-white dark:bg-[#090a10] border-l border-gray-200/60 dark:border-white/10 z-50 p-6 flex flex-col justify-between overflow-hidden"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-200/40 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-blue-500" />
                    <h3 className="text-sm font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">
                      Study updates
                    </h3>
                  </div>
                  <button
                    onClick={() => setIsOpen(false)}
                    aria-label="Close panel"
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Sub-navigations */}
                <div className="flex gap-1.5 bg-gray-100 dark:bg-white/5 p-1 rounded-xl mt-4 text-xs font-bold">
                  <button
                    onClick={() => setActiveTab("inbox")}
                    className={`flex-1 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                      activeTab === "inbox"
                        ? "bg-white dark:bg-[#121420] text-blue-600 dark:text-blue-400 shadow-sm"
                        : "text-gray-450 hover:text-gray-900 dark:hover:text-white"
                    }`}
                  >
                    Alert Alerts ({unreadCount})
                  </button>
                  <button
                    onClick={() => setActiveTab("settings")}
                    className={`flex-1 py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                      activeTab === "settings"
                        ? "bg-white dark:bg-[#121420] text-blue-600 dark:text-blue-400 shadow-sm"
                        : "text-gray-450 hover:text-gray-900 dark:hover:text-white"
                    }`}
                  >
                    Subscriptions
                  </button>
                </div>

                {/* Content body split */}
                {activeTab === "inbox" ? (
                  <div className="mt-5 space-y-4 overflow-y-auto max-h-[58vh]">
                    <div className="flex items-center justify-between text-[11px] text-gray-450 dark:text-gray-500 font-bold">
                      <span>Recent Activity Bulletins</span>
                      <div className="flex gap-2">
                        <button 
                          onClick={markAllRead} 
                          className="hover:text-blue-500 transition-colors cursor-pointer"
                        >
                          Mark all read
                        </button>
                        <span>•</span>
                        <button 
                          onClick={clearAllNotifications} 
                          className="hover:text-rose-500 transition-colors cursor-pointer"
                        >
                          Clear all
                        </button>
                      </div>
                    </div>

                    {notifications.length === 0 ? (
                      <div className="text-center py-12 text-gray-400 text-xs">
                        <Bell className="h-8 w-8 mx-auto stroke-1 mb-2 text-gray-300 dark:text-gray-700" />
                        Inbox clean. No unread logs.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {notifications.map(item => (
                          <div
                            key={item.id}
                            className={`p-3.5 rounded-xl border transition-all text-left relative ${
                              item.read
                                ? "bg-white/20 dark:bg-white/5 border-gray-150/40 dark:border-white/5"
                                : "bg-gradient-to-tr from-blue-500/5 to-purple-500/5 border-blue-500/10 dark:border-blue-400/15"
                            }`}
                          >
                            {!item.read && (
                              <span className="absolute top-3.5 right-3.5 flex h-2 w-2 rounded-full bg-blue-500" />
                            )}
                            <div className="flex items-center gap-1.5 mb-1">
                              {item.sender === "streak" && <Flame className="h-3.5 w-3.5 text-amber-500" />}
                              {item.sender === "content" && <Sparkles className="h-3.5 w-3.5 text-purple-500" />}
                              {item.sender === "syllabus" && <Volume2 className="h-3.5 w-3.5 text-blue-500" />}
                              <span className="text-[11px] font-black text-gray-800 dark:text-gray-200">
                                {item.title}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-502 dark:text-gray-400 leading-normal">
                              {item.message}
                            </p>
                            <div className="mt-2.5 flex justify-between items-center text-[9px] text-gray-400">
                              <span>
                                {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {!item.read && (
                                <button
                                  onClick={() => markAsRead(item.id)}
                                  className="text-[9px] font-bold text-blue-600 dark:text-blue-400 cursor-pointer hover:underline"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Notification Preferences (Settings Panel) */
                  <div className="mt-5 space-y-5">
                    <div>
                      <h4 className="text-[11px] font-extrabold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-1">
                        Push opt-in triggers
                      </h4>
                      <p className="text-[10px] text-gray-450 dark:text-gray-500 leading-normal">
                        Select which updates we're allowed to notify you about. No spam, fully aligned.
                      </p>
                    </div>

                    {loading ? (
                      <div className="flex items-center justify-center py-6 text-xs text-gray-400 gap-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Updating preferences...</span>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* New Content Toggle */}
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200/50 dark:border-white/5">
                          <div className="mr-3">
                            <span className="text-xs font-bold block text-gray-800 dark:text-gray-250">New study Content</span>
                            <span className="text-[10px] text-gray-400 block mt-0.5">When AI creates new subject challenge quizzes.</span>
                          </div>
                          <button
                            id="toggle-new-content"
                            onClick={() => handleToggle("content", optInNewContent)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              optInNewContent ? "bg-blue-600" : "bg-gray-200 dark:bg-gray-800"
                            }`}
                          >
                            <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              optInNewContent ? "translate-x-4" : "translate-x-0"
                            }`} />
                          </button>
                        </div>

                        {/* Syllabus Alerts Toggle */}
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200/50 dark:border-white/5">
                          <div className="mr-3">
                            <span className="text-xs font-bold block text-gray-800 dark:text-gray-250">Syllabus Alerts</span>
                            <span className="text-[10px] text-gray-400 block mt-0.5">When syllabus room codes, guides or targets shift.</span>
                          </div>
                          <button
                            id="toggle-syllabus-updates"
                            onClick={() => handleToggle("syllabus", optInSyllabusUpdates)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              optInSyllabusUpdates ? "bg-blue-600" : "bg-gray-200 dark:bg-gray-800"
                            }`}
                          >
                            <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              optInSyllabusUpdates ? "translate-x-4" : "translate-x-0"
                            }`} />
                          </button>
                        </div>

                        {/* Streak Alerts Toggle */}
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200/50 dark:border-white/5">
                          <div className="mr-3">
                            <span className="text-xs font-bold block text-gray-800 dark:text-gray-250">Streak Reminders</span>
                            <span className="text-[10px] text-gray-400 block mt-0.5">Alerts before your daily study streak drops out.</span>
                          </div>
                          <button
                            id="toggle-streak-alerts"
                            onClick={() => handleToggle("streak", optInPersonalizedStreaks)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              optInPersonalizedStreaks ? "bg-blue-600" : "bg-gray-200 dark:bg-gray-800"
                            }`}
                          >
                            <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              optInPersonalizedStreaks ? "translate-x-4" : "translate-x-0"
                            }`} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Drawer Footer Panel - Diagnostic Trigger Buttons */}
              <div className="pt-4 border-t border-gray-205/30 dark:border-white/5 mt-auto space-y-3">
                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                  Verify Subscriptions
                </span>
                
                <div className="grid grid-cols-3 gap-2">
                  <button
                    id="trigger-test-content-btn"
                    onClick={() => triggerTestAlert("content")}
                    className="py-2.5 text-[9px] font-extrabold text-blue-650 bg-blue-500/10 hover:bg-blue-500/20 active:scale-95 text-center rounded-xl cursor-pointer transition-all dark:text-blue-300 border border-blue-500/10"
                  >
                    Test Content
                  </button>
                  <button
                    id="trigger-test-syllabus-btn"
                    onClick={() => triggerTestAlert("syllabus")}
                    className="py-2.5 text-[9px] font-extrabold text-indigo-650 bg-indigo-500/10 hover:bg-indigo-500/20 active:scale-95 text-center rounded-xl cursor-pointer transition-all dark:text-indigo-300 border border-indigo-500/10"
                  >
                    Test Topic
                  </button>
                  <button
                    id="trigger-test-streak-btn"
                    onClick={() => triggerTestAlert("streak")}
                    className="py-2.5 text-[9px] font-extrabold text-amber-650 bg-amber-500/10 hover:bg-amber-500/20 active:scale-95 text-center rounded-xl cursor-pointer transition-all dark:text-amber-300 border border-amber-500/10"
                  >
                    Test Streak
                  </button>
                </div>
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
