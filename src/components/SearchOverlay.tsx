import React, { useState, useEffect, useRef } from "react";
import { Search, X, Sparkles, Flame, BookOpen, Clock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onSearchSelected: (type: string, query: string) => void;
}

export default function SearchOverlay({ isOpen, onClose, onSearchSelected }: SearchOverlayProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Suggestions for immediate content discoverability
  const initialSuggestions = [
    { id: "s1", type: "topic", title: "Quantum Physics & Superposition", group: "Suggested Topics" },
    { id: "s2", type: "quiz", title: "Complete Computer Science Diagnostic", group: "Available Quizzes" },
    { id: "s3", type: "quiz", title: "World History Revision Quiz", group: "Available Quizzes" },
    { id: "s4", type: "ai-prompt", title: "What is QuickSort time complexity?", group: "Ask AI Agent directly" },
    { id: "s5", type: "ai-prompt", title: "Explain photosynthesis in 3 major steps", group: "Ask AI Agent directly" },
  ];

  const [filteredSuggestions, setFilteredSuggestions] = useState(initialSuggestions);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  useEffect(() => {
    // Standard keyboard shortcut setup (Command or Control + K)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredSuggestions(initialSuggestions);
      return;
    }

    const query = searchQuery.toLowerCase();
    const results = initialSuggestions.filter((item) =>
      item.title.toLowerCase().includes(query) || item.group.toLowerCase().includes(query)
    );
    setFilteredSuggestions(results);
  }, [searchQuery]);

  const handleItemClick = (type: string, title: string) => {
    onSearchSelected(type, title);
    setSearchQuery("");
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          {/* Underlay Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity"
          />

          {/* Modal Overlay Shell */}
          <div className="flex min-h-screen items-start justify-center p-4 pt-[10vh] sm:p-6 lg:p-8">
            <motion.div
              initial={{ scale: 0.95, y: -20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: -20, opacity: 0 }}
              className="relative w-full max-w-2xl transform overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 dark:bg-gray-900 dark:ring-white/10 transition-colors"
            >
              {/* Header Input Area */}
              <div className="relative flex items-center border-b border-gray-100 px-4 dark:border-gray-800">
                <Search className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search syllabus papers, interactive quizzes, study tools or ask AI..."
                  className="h-14 w-full border-0 bg-transparent px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0 dark:text-white"
                />
                <button
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Suggestions Categories */}
              <div className="max-h-96 overflow-y-auto p-4">
                {filteredSuggestions.length > 0 ? (
                  <div className="space-y-4">
                    {/* Render Group Headers */}
                    {Array.from(new Set(filteredSuggestions.map((item) => item.group))).map((groupName) => (
                      <div key={groupName} className="space-y-1.5">
                        <h2 className="px-3 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                          {groupName}
                        </h2>
                        {filteredSuggestions
                          .filter((item) => item.group === groupName)
                          .map((item) => {
                            return (
                              <button
                                key={item.id}
                                onClick={() => handleItemClick(item.type, item.title)}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-indigo-50/70 hover:text-indigo-600 dark:text-gray-300 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400 transition-colors group"
                              >
                                {item.type === "quiz" && (
                                  <Flame className="h-4 w-4 text-amber-500" />
                                )}
                                {item.type === "topic" && (
                                  <BookOpen className="h-4 w-4 text-indigo-500" />
                                )}
                                {item.type === "ai-prompt" && (
                                  <Sparkles className="h-4 w-4 text-emerald-500 group-hover:animate-pulse" />
                                )}
                                <span className="flex-1 font-medium">{item.title}</span>
                                <span className="hidden text-xs text-gray-400 dark:text-gray-500 sm:block">
                                  Jump to
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <Sparkles className="mx-auto h-8 w-8 text-indigo-400 dark:text-indigo-500 animate-pulse" />
                    <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
                      Ask Google Gemini Study Agent directly
                    </h3>
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      We couldn't locate pre-cached matches for "{searchQuery}".
                    </p>
                    <button
                      onClick={() => handleItemClick("ai-prompt", searchQuery)}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-400 transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Consult Gemini regarding "{searchQuery.length > 25 ? searchQuery.substring(0, 25) + "..." : searchQuery}"
                    </button>
                  </div>
                )}
              </div>

              {/* Command Palette Footer */}
              <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/50 px-4 py-3 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-950/30">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gray-400" />
                  Press <kbd className="rounded border px-1">Esc</kbd> to quit.
                </span>
                <span className="text-gray-400">Ctrl/⌘K opens shortcut</span>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
