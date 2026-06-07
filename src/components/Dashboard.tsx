import React, { useState, useEffect } from "react";
import { 
  Plus, Sparkles, Flame, BookOpen, Clock, Award, ChevronRight, 
  ArrowUpRight, Brain, RotateCcw, Activity, Code, Calendar, ArrowUpDown, X
} from "lucide-react";
import { motion } from "motion/react";
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip 
} from "recharts";
import { Recommendation, Book } from "../types";

interface DashboardProps {
  streak: number;
  points: number;
  quizzesCompleted: number;
  summarizedDocsCount: number;
  setCurrentTab: (tab: string) => void;
  setQuickQuizSubject: (sub: string) => void;
  setCustomPrompt: (prompt: string) => void;
  setPresetRawText: (text: string) => void;
  userId: string | null;
}

export default function Dashboard({
  streak,
  points,
  quizzesCompleted,
  summarizedDocsCount,
  setCurrentTab,
  setQuickQuizSubject,
  setCustomPrompt,
  setPresetRawText,
  userId,
}: DashboardProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  // Interactive Book Reader states & structural syllabus mappings
  const [openedBook, setOpenedBook] = useState<Book | null>(null);
  const [openedChapterIndex, setOpenedChapterIndex] = useState<number>(0);

  const bookChapters: Record<string, { title: string; content: string }[]> = {
    "book-1": [
      {
        title: "Chapter 1: Principles of Superposition",
        content: "Superposition constitutes a fundamental principle of quantum mechanics. It posits that physical systems—such as electrons or photons—coexist in all potential configurations or states simultaneously. These potential values are mapped via a complex wave function Ψ (Psi). Only when a measurement is registered does the system collapse into a single observable value."
      },
      {
        title: "Chapter 2: The Wave Function Density",
        content: "The Schrödinger wave equation governs quantum superposition dynamics over time. According to Born's probability interpretation, the absolute square of the wave function expresses the probability density of discovering a quantum particle at localized coordinates. Prior to systematic physical observation, no localized pathway actually exists."
      },
      {
        title: "Chapter 3: Quantum Decoherence Theory",
        content: "Systematic environment coupling forces wave decay. Measurement destroys coherent superposition through environmental decoherence. In secondary education syllabi, understanding system collapse helps students comprehend how quantum computing registers discrete physical qubits."
      }
    ],
    "book-2": [
      {
        title: "Chapter 1: The Divide & Conquer Paradigm",
        content: "Divide and conquer algorithms partition complex mathematical problems recursively. A classic representation is sorting. By dividing a problem of scale N into subproblems, computational steps often scale down from O(N^2) quadratic profiles to highly efficient logarithmic curves."
      },
      {
        title: "Chapter 2: Pivot Particle Partitioning",
        content: "QuickSort selects a central element called a 'pivot' and reorganizes the target arrays. All elements with values below the pivot are grouped to its left, and all elements above are grouped to its right. Correct pivot selection ensures average runtime boundaries reside near O(N log N)."
      },
      {
        title: "Chapter 3: Recurrence and Recursion Depth",
        content: "Analyzing pivot partitions shows recursion depth patterns. Standard recurrence equations can be evaluated using the Master Theorem. Students must master pivot bounds to prevent degenerate worst-case complexity structures of O(N^2)."
      }
    ],
    "book-3": [
      {
        title: "Chapter 1: Wet Plaster Fresco Grounds",
        content: "The Italian Renaissance witnessed incredible structural advances in fresco painting methodologies. Masters worked upon wet plaster, applying water-dissolved natural pigments quickly before drying occurred. This chemical bonding process permanently embedded masterpieces into the plaster of church walls."
      },
      {
        title: "Chapter 2: Chemical Lime Bonding",
        content: "By applying pigments to wet lime plaster, a natural carbonation reaction is initiated. The calcium hydroxide absorbs carbon dioxide from surrounding air, transforming into crystalline calcium carbonate. This locks pigment molecules deep within the masonry without needing organic binders like oil."
      },
      {
        title: "Chapter 3: Preservation of Italian Frescoes",
        content: "Because fresco pigments are structurally unified with masonry, high color saturation resists ambient degradation for centuries. Understanding fresco base preparation highlights scientific ingenuity applied during artistic high points."
      }
    ],
    "book-4": [
      {
        title: "Chapter 1: Carboxylic Acid Condensations",
        content: "Esters are fragrant organic compounds synthesized by reacting carboxylic acids with primary alcohols. Under acidic catalysis, the oxygen atom of the carboxylic carbonyl group recruits protons, initiating nucleophilic attack by corresponding alcohol substrates."
      },
      {
        title: "Chapter 2: Esters and Fragrant Molecules",
        content: "Through acid-catalyzed condensation reactions, a water molecule is cleanly eliminated. The resulting sweet-smelling ester product creates distinct fruity or floral scents. For example, ethyl ethanoate mimics high-clarity pear aroma."
      },
      {
        title: "Chapter 3: Laboratory Esterification Controls",
        content: "Synthetic esterification requires rigorous temperature control and catalyst neutralization. Reflux settings preserve volatile agents from evaporating prematurely during classroom demonstrations, ensuring safe and high-yielding chemical testing."
      }
    ]
  };

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch dynamic recommended nodes and historical activities in parallel
      const [recData, histData] = await Promise.all([
        fetch("/api/recommendations").then(r => {
          if (!r.ok) throw new Error(`HTTP status ${r.status}`);
          return r.json();
        }),
        fetch("/api/history").then(r => {
          if (!r.ok) throw new Error(`HTTP status ${r.status}`);
          return r.json();
        })
      ]);
      setRecommendations(recData.recommendations || []);
      setHistory(histData.history || []);
    } catch (err) {
      console.error("Error loading dashboard APIs:", err);
      // Failover to client-side simulation mockups to guarantee functional preview
      const fallbackRecs = [
        {
          id: "rec1",
          type: "quiz",
          title: "Introductory Concept Diagnostic",
          description: "Get started by taking an introductory general science diagnostic to review your revision weaknesses.",
          metricLabel: "Recommended Start"
        },
        {
          id: "rec2",
          type: "action",
          title: "Revision Upload Action",
          description: "Drag & drop your first textbook passage in the Summarizer tab to instantly map keywords and key definitions.",
          metricLabel: "Boosts recall"
        },
        {
          id: "rec3",
          type: "topic",
          title: "Ask AI Agent: 'How to form highly durable revision streaks?'",
          description: "Initiate your first study conversation using Web Grounding to find peer-reviewed research papers.",
          metricLabel: "Tutor Tip"
        }
      ];
      const fallbackHist = [
        { id: "1", type: "quiz", title: "Completed Computer Architecture Quiz", timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), details: "Score: 4/5" },
        { id: "2", type: "summary", title: "Summarized Linear Algebra Chapter 3", timestamp: new Date(Date.now() - 3600000 * 12).toISOString() },
        { id: "3", type: "chat", title: "Consulted AI on Quantum Superposition", timestamp: new Date(Date.now() - 3600000 * 24).toISOString() }
      ];
      setRecommendations(fallbackRecs);
      setHistory(fallbackHist);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [streak, points, quizzesCompleted, summarizedDocsCount]);

  // Handle recommendation node activation
  const handleRecClick = (rec: Recommendation) => {
    if (rec.type === "quiz") {
      setQuickQuizSubject(rec.title);
      setCurrentTab("quizzes");
    } else if (rec.type === "topic") {
      setCustomPrompt(`Explain and summarize key facts about ${rec.title}`);
      setCurrentTab("agent");
    } else {
      setCurrentTab("summarizer");
    }
  };

  // Mock charts performance index across days
  const chartData = [
    { day: "Mon", score: 240 },
    { day: "Tue", score: 450 },
    { day: "Wed", score: 300 },
    { day: "Thu", score: 670 },
    { day: "Fri", score: 512 },
    { day: "Sat", score: 890 },
    { day: "Sun", score: points || 950 },
  ];

  const statCards = [
    { label: "Study Streak", value: `${streak} Days`, desc: "Keep practicing daily", icon: Flame, color: "text-amber-500 bg-amber-50 dark:bg-amber-950/30 border-amber-200", tabClick: "scholars" },
    { label: "Acquired Points", value: `${points} XP`, desc: "Unlock cognitive badges", icon: Award, color: "text-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200", tabClick: "scholars" },
    { label: "Summarized Docs", value: `${summarizedDocsCount}`, desc: "Material processed", icon: BookOpen, color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200" },
    { label: "Quizzes Completed", value: `${quizzesCompleted}`, desc: "Exams completed", icon: Brain, color: "text-sky-500 bg-sky-50 dark:bg-sky-950/30 border-sky-200" },
  ];

  const quickSubjects = [
    { name: "Quantum Superposition", description: "Learn wave state collapse and probability models.", icon: Brain, bg: "bg-indigo-500" },
    { name: "Divide-and-Conquer Quicksort", description: "Review average cases, pivots, and recurse depths.", icon: Code, bg: "bg-emerald-500" },
    { name: "Art of the Italian Renaissance", description: "Analyze artistic masters, frescoes, and oil paint textures.", icon: BookOpen, bg: "bg-purple-500" },
    { name: "Organic Synthesis & Esters", description: "Study functional triggers, carboxylic acids, and alcohols.", icon: Activity, bg: "bg-pink-500" },
  ];

  const curatedBooks: Book[] = [
    {
      id: "book-1",
      title: "The Quantum Universe",
      author: "Brian Cox & Jeff Forshaw",
      category: "Physics",
      difficulty: "Intermediate",
      coverColor: "bg-gradient-to-tr from-blue-600/30 via-slate-950 to-indigo-950 border-blue-500/20 text-blue-400",
      description: "An incredibly approachable guide to wave structures, probability maps, and superposition guidelines.",
      sampleText: "In quantum chemistry, superposition constitutes the ability of a particle or physical system to persist in multiple energetic states simultaneously. The wave function (Psi) maps these potential states elegantly. However, upon active systematic physical observation, this wave function collapses to a single defined observable.",
      syllabusTopic: "Quantum Superposition"
    },
    {
      id: "book-2",
      title: "Introduction to Algorithms",
      author: "Thomas H. Cormen",
      category: "Computer Science",
      difficulty: "Advanced",
      coverColor: "bg-gradient-to-tr from-emerald-600/30 via-slate-950 to-teal-950 border-emerald-500/20 text-emerald-400",
      description: "The gold standard of sorting complexities, divide-and-conquer recurrence, and partition procedures.",
      sampleText: "Divide and conquer algorithms partition complex mathematical problems recursively. A classic representation is QuickSort. It selects a central element called pivot and reorganizes target arrays so that all elements below pivot are grouped to its left, and all elements above are grouped to its right.",
      syllabusTopic: "Divide-and-Conquer Quicksort"
    },
    {
      id: "book-3",
      title: "Art of the Renaissance",
      author: "Frederick Hartt",
      category: "Art History",
      difficulty: "Beginner",
      coverColor: "bg-gradient-to-tr from-amber-600/30 via-slate-950 to-orange-950 border-amber-500/20 text-amber-400",
      description: "Analyzes artistic masters, frescos and plastering methodologies of high historical value.",
      sampleText: "The Italian Renaissance witnessed structural advances in fresco painting methodologies. Masters worked upon dual layers of moist plaster, applying water-dissolved natural pigments quickly before drying occurred. This bound art permanently to wall architectures, capturing high pigment depth.",
      syllabusTopic: "Art of the Italian Renaissance"
    },
    {
      id: "book-4",
      title: "Organic Chemistry Principles",
      author: "Jonathan Clayden",
      category: "Chemistry",
      difficulty: "Advanced",
      coverColor: "bg-gradient-to-tr from-pink-600/30 via-slate-950 to-rose-950 border-pink-500/20 text-pink-400",
      description: "Deep dive into carboxylic acids, sweet esterification mechanisms, and functional triggers.",
      sampleText: "Esters are chemical organic compounds derived from carboxylic acids and primary alcohols. The process of esterification involves an acid-catalyzed condensation reaction where water is extracted, yielding fragrant sweet-smelling profiles. This reaction constitutes a major topic in secondary educational science guidelines.",
      syllabusTopic: "Organic Synthesis & Esters"
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Welcome back, <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">New Candidate</span>
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your personalized study portal is synchronized and ready for revision.
          </p>
        </div>
        <div className="flex gap-2">
            <button
              onClick={() => {
                setCustomPrompt("Show me some study strategy tips for exam success.");
                setCurrentTab("agent");
              }}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-4 py-2 text-sm font-semibold text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-lg shadow-blue-500/20"
            >
            <Sparkles className="h-4 w-4" />
            Quick Tutor Tip
          </button>
        </div>
      </div>

      {/* Metrics Bento Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => {
                if (card.tabClick) {
                  setCurrentTab(card.tabClick);
                }
              }}
              className={`flex flex-col justify-between glass-card p-4 shadow-sm transition-all duration-200 ${
                card.tabClick ? "cursor-pointer hover:border-blue-500/40 hover:shadow-md" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{card.label}</span>
                <div className={`rounded-xl p-2 ${card.color.split(" ").slice(1).join(" ")}`}>
                  <Icon className={`h-4 w-4 ${card.color.split(" ")[0]}`} />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">{card.value}</h3>
                <p className="mt-1 text-[10px] text-gray-400 dark:text-gray-500">{card.desc}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Main Content Splitting */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left 2 Columns: Chart & Core Syllabus Topics */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Weekly points chart */}
          <div className="glass-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Revision Engagement Index</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">XP point accumulation over the past 7 days</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-blue-500 font-bold">
                <Activity className="h-4 w-4" />
                <span>Active Tracking</span>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height={250} minWidth={0}>
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPoints" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" stroke="#9ca3af" fontSize={11} tickLine={false} />
                  <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "rgba(10, 10, 15, 0.95)", 
                      borderRadius: "12px", 
                      fontSize: "12px",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      color: "#fff"
                    }} 
                  />
                  <Area type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorPoints)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quick Syllabus Topics hub */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Active Syllabus Modules</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Launch immediate studies or diagnostic tests</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {quickSubjects.map((sub, idx) => {
                const Icon = sub.icon;
                return (
                  <div
                    key={idx}
                    className="flex flex-col justify-between glass-card-interactive p-5 shadow-sm"
                  >
                    <div className="flex gap-4">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-500 text-white`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">{sub.name}</h4>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{sub.description}</p>
                      </div>
                    </div>
                    <div className="mt-5 flex gap-2 justify-end self-end">
                      <button
                        onClick={() => {
                          setCustomPrompt(`Explain everything about ${sub.name} with key points and real world application.`);
                          setCurrentTab("agent");
                        }}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-white/20 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/5 transition-colors"
                      >
                        Ask AI
                      </button>
                      <button
                        onClick={() => {
                          setQuickQuizSubject(sub.name);
                          setCurrentTab("quizzes");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-500/10 text-blue-600 dark:bg-white/5 dark:text-blue-300 dark:hover:bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-blue-500/20 transition-all"
                      >
                        Take Exam
                        <ArrowUpRight className="h-3.5 w-3.5 text-blue-400" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Curated Textbook Library Section */}
          <div className="space-y-4 pt-6 border-t border-gray-200 dark:border-white/5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-blue-500" />
                  Recommended Student Curriculum Library
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Select essential workbooks to automatically open materials, extract summaries, or practice exams
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {curatedBooks.map((book) => (
                <div
                  key={book.id}
                  className="flex flex-col md:flex-row gap-4 glass-card p-4 hover:shadow-md transition-shadow relative overflow-hidden group border border-slate-201/50 dark:border-white/10 bg-white/50 dark:bg-black/15"
                >
                  {/* Mini Book Cover Representation - Clickable to Open */}
                  <button
                    onClick={() => {
                      setOpenedBook(book);
                      setOpenedChapterIndex(0);
                    }}
                    className="text-left w-full md:w-24 h-36 rounded-lg flex flex-col justify-between p-3 shrink-0 border relative focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer overflow-hidden bg-slate-900 hover:scale-105 transition-transform"
                    title="Click to Open Book"
                  >
                    <div className="space-y-1 z-10">
                      <span className="text-[8px] uppercase tracking-wider bg-black/40 px-1 py-0.5 rounded text-white font-mono font-bold">
                        {book.category}
                      </span>
                      <h4 className="text-[11px] font-black line-clamp-3 leading-snug mt-1 text-white">
                        {book.title}
                      </h4>
                    </div>
                    <div className="text-[8px] font-medium opacity-90 text-white line-clamp-1 italic z-10">
                      {book.author}
                    </div>
                    {/* Decorative spine shading */}
                    <div className="absolute top-0 left-0 bottom-0 w-2 bg-gradient-to-r from-black/30 to-transparent border-r border-white/5 z-0"></div>
                  </button>

                  {/* Textbook Details & Action overlays */}
                  <div className="flex flex-col justify-between flex-1 py-0.5 text-left">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500">
                          {book.author}
                        </span>
                        <span className={`px-1.5 py-0.5 text-[9px] font-extrabold rounded-md ${
                          book.difficulty === "Beginner" 
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : book.difficulty === "Intermediate"
                            ? "bg-blue-500/10 text-blue-600 dark:text-blue-300"
                            : "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                        }`}>
                          {book.difficulty}
                        </span>
                      </div>
                      
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white mt-1">
                        {book.title}
                      </h4>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                        {book.description}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 items-center justify-end">
                      <button
                        id={`open-book-btn-${book.id}`}
                        onClick={() => {
                          setOpenedBook(book);
                          setOpenedChapterIndex(0);
                        }}
                        className="rounded-lg px-2.5 py-1 text-[9px] font-extrabold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer flex items-center gap-1 border border-blue-500"
                      >
                        <BookOpen className="h-3 w-3" />
                        Open & Read
                      </button>
                      <button
                        onClick={() => {
                          setCustomPrompt(`Hi Tutor! Show me some study coaching details regarding ${book.title}. Focus on the subject of: ${book.syllabusTopic}.`);
                          setCurrentTab("agent");
                        }}
                        className="rounded-lg px-2 py-1 text-[9px] font-bold bg-gray-50 hover:bg-gray-100 text-gray-650 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        Ask Tutor
                      </button>
                      <button
                        onClick={() => {
                          setPresetRawText(book.sampleText);
                          setCurrentTab("summarizer");
                        }}
                        className="rounded-lg px-2 py-1 text-[9px] font-bold bg-blue-500/10 text-blue-600 hover:bg-blue-500/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15 transition-all cursor-pointer"
                      >
                        Summarize
                      </button>
                      <button
                        onClick={() => {
                          setQuickQuizSubject(book.syllabusTopic);
                          setCurrentTab("quizzes");
                        }}
                        className="rounded-lg px-2 py-1 text-[9px] font-bold bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-indigo-600 dark:text-blue-300 hover:scale-[1.02] transition-transform cursor-pointer border border-indigo-500/10"
                      >
                        Exam
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Recommendations & Logs Timeline */}
        <div className="space-y-8">
          
          {/* Personalized Recommendations */}
          <div className="glass-card border-blue-500/20 dark:bg-blue-950/10 p-5 shadow-sm relative overflow-hidden">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-4 w-4 text-blue-500 dark:text-blue-400 animate-bounce" />
              <h3 className="text-sm font-bold text-blue-900 dark:text-white">Recommendations for you</h3>
            </div>
            
            {loading ? (
              <div className="py-8 text-center text-xs text-gray-400 animate-pulse">Loading AI suggestions...</div>
            ) : recommendations.length > 0 ? (
              <div className="space-y-3">
                {recommendations.slice(0, 3).map((rec) => (
                  <button
                    key={rec.id}
                    onClick={() => handleRecClick(rec)}
                    className="flex w-full flex-col text-left p-3 glass-card-interactive group bg-white/40 dark:bg-white/5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center rounded bg-blue-500/10 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 dark:bg-white/10 dark:text-blue-300">
                        {rec.type.toUpperCase()}
                      </span>
                      <span className="text-[9px] font-semibold text-gray-450 dark:text-gray-500">
                        {rec.metricLabel}
                      </span>
                    </div>
                    <span className="mt-2 text-xs font-bold text-gray-900 dark:text-white group-hover:text-blue-500 dark:group-hover:text-blue-400">
                      {rec.title}
                    </span>
                    <span className="mt-1 text-[10px] text-gray-500 dark:text-gray-420 line-clamp-2">
                      {rec.description}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 text-center py-6">No suggestions found. Start summarizing or testing to create suggestions!</p>
            )}
          </div>

          {/* History log timeline */}
          <div className="glass-card p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Revision Timeline</h3>
              <div className="flex items-center gap-2">
                <button
                  id="toggle-sort-order-btn"
                  onClick={() => setSortOrder(prev => prev === "newest" ? "oldest" : "newest")}
                  className="rounded px-2 py-1 text-[10px] font-bold border border-gray-205/55 text-gray-500 hover:text-blue-500 flex items-center gap-1 transition-all cursor-pointer bg-white/20 dark:border-white/10 dark:text-gray-400"
                  title="Sort Order"
                >
                  <ArrowUpDown className="h-3 w-3" />
                  {sortOrder === "newest" ? "Newest" : "Oldest"}
                </button>
                <button 
                  onClick={fetchDashboardData}
                  aria-label="Refresh timeline"
                  className="rounded p-1.5 hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 dark:text-gray-500 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Content Category Filter Pills */}
            <div className="flex flex-wrap gap-1 mb-5">
              {["all", "quiz", "summary", "chat"].map((cat) => (
                <button
                  key={cat}
                  id={`filter-pill-${cat}`}
                  onClick={() => setFilterCategory(cat)}
                  className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg capitalize border transition-all cursor-pointer ${
                    filterCategory === cat
                      ? "bg-blue-500/10 border-blue-500 text-blue-700 dark:border-blue-400 dark:text-blue-300"
                      : "border-gray-205 bg-white/10 text-gray-450 dark:border-white/10 hover:border-gray-400 hover:text-gray-905"
                  }`}
                >
                  {cat === "all" ? "All Logs" : cat === "quiz" ? "Quizzes" : cat === "summary" ? "Summaries" : "Chats"}
                </button>
              ))}
            </div>
            
            {(() => {
              const processedHistory = history
                .filter(item => filterCategory === "all" || item.type === filterCategory)
                .sort((a, b) => {
                  const valA = new Date(a.timestamp).getTime();
                  const valB = new Date(b.timestamp).getTime();
                  return sortOrder === "newest" ? valB - valA : valA - valB;
                });

              return processedHistory.length > 0 ? (
                <div className="flow-root">
                  <ul className="-mb-8 font-sans">
                    {processedHistory.slice(0, 10).map((item, itemIdx) => (
                      <li key={item.id}>
                        <div className="relative pb-8">
                          {itemIdx !== processedHistory.length - 1 ? (
                            <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-gray-800" aria-hidden="true" />
                          ) : null}
                          <div className="relative flex space-x-3">
                            <div>
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-50 dark:bg-gray-850 ring-4 ring-white dark:ring-gray-900">
                                {item.type === "quiz" && <Flame className="h-4 w-4 text-amber-500 fill-amber-50" />}
                                {item.type === "summary" && <BookOpen className="h-4 w-4 text-emerald-500" />}
                                {item.type === "chat" && <Sparkles className="h-4 w-4 text-indigo-500" />}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0 pt-1.5 flex justify-between space-x-4">
                              <div>
                                <p className="text-xs font-semibold text-gray-750 dark:text-gray-350">{item.title}</p>
                                {item.details && <p className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-0.5">{item.details}</p>}
                              </div>
                              <div className="text-right text-[9px] whitespace-nowrap text-gray-400 dark:text-gray-500 font-mono">
                                {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div id="no-matching-timelines-msg" className="text-center py-8 text-xs text-gray-400">
                  <Calendar className="h-6 w-6 mx-auto mb-2 text-gray-300 dark:text-gray-600 animate-pulse" />
                  No timeline entries match this category.
                </div>
              );
            })()}
          </div>

        </div>
      </div>

      {/* Immersive Textbook Reader Workspace Modal */}
      {openedBook && (
        <div id="textbook-reader-overlay" className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-fadeIn"
          >
            {/* Header: Book Title, difficulty badge & Close Button */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40">
              <div className="flex items-center gap-3">
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${openedBook.coverColor} border shrink-0 font-bold text-xs`}>
                  <BookOpen className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <h3 className="text-sm font-black text-gray-950 dark:text-white leading-normal flex items-center justify-start gap-2">
                    {openedBook.title}
                    <span className={`px-1.5 py-0.5 text-[9px] font-black rounded-md ${
                      openedBook.difficulty === "Beginner" 
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : openedBook.difficulty === "Intermediate"
                        ? "bg-blue-500/10 text-blue-600 dark:text-blue-300"
                        : "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                    }`}>
                      {openedBook.difficulty}
                    </span>
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">Written by {openedBook.author} • Category: {openedBook.category}</p>
                </div>
              </div>
              
              <button
                id="close-reader-btn"
                onClick={() => setOpenedBook(null)}
                className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-500 hover:text-gray-850 dark:text-gray-400 dark:hover:text-white transition-colors cursor-pointer"
                title="Close Book"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Reader Workstation Body */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-8 min-h-[350px]">
              {/* Left sidebar: Chapters select & Specified Tasks info */}
              <div className="md:col-span-4 space-y-6 md:border-r border-gray-150 dark:border-slate-850 pr-0 md:pr-6 text-left">
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 font-mono">Chapters</h4>
                  <div className="space-y-1">
                    {(bookChapters[openedBook.id] || []).map((chapter, index) => (
                      <button
                        key={index}
                        onClick={() => setOpenedChapterIndex(index)}
                        className={`w-full text-left p-2.5 rounded-lg text-xs font-semibold transition-all ${
                          openedChapterIndex === index
                            ? "bg-blue-500/15 text-blue-600 border border-blue-500/20"
                            : "bg-transparent text-gray-600 hover:bg-gray-100 dark:text-gray-350 dark:hover:bg-white/5 border border-transparent"
                        }`}
                      >
                        {chapter.title.split(":")[0] || `Chapter ${index + 1}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-500/5 to-purple-500/5 border border-indigo-500/10 space-y-3.5 bg-slate-50 dark:bg-slate-950/20">
                  <div>
                    <h5 className="text-[11px] font-black text-indigo-505 uppercase tracking-wider font-mono text-indigo-500">Run Specified Tasks</h5>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">Select an active studying channel to process this chapter's materials instantly.</p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      id="reader-task-ask-tutor"
                      onClick={() => {
                        const activeChapterInfo = (bookChapters[openedBook.id] || [])[openedChapterIndex];
                        setCustomPrompt(`Hi Tutor! I am studying ${openedBook.title}. Explain the core concepts of "${activeChapterInfo?.title || ''}":\n\n"${activeChapterInfo?.content || ''}"`);
                        setCurrentTab("agent");
                        setOpenedBook(null);
                      }}
                      className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-indigo-550 hover:bg-indigo-600 bg-indigo-500 hover:opacity-90 text-white transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        Discuss with Tutor
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>

                    <button
                      id="reader-task-summarize"
                      onClick={() => {
                        const activeChapterInfo = (bookChapters[openedBook.id] || [])[openedChapterIndex];
                        setPresetRawText(activeChapterInfo?.content || openedBook.sampleText);
                        setCurrentTab("summarizer");
                        setOpenedBook(null);
                      }}
                      className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-emerald-550 hover:bg-emerald-600 bg-emerald-500 hover:opacity-90 text-white transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        Summarize Material
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>

                    <button
                      id="reader-task-exam"
                      onClick={() => {
                        setQuickQuizSubject(openedBook.syllabusTopic);
                        setCurrentTab("quizzes");
                        setOpenedBook(null);
                      }}
                      className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:opacity-90 transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Flame className="h-3.5 w-3.5 shrink-0" />
                        Take Practice Exam
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-white" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Immersive Reading Experience with Serif styling */}
              <div className="md:col-span-8 flex flex-col justify-between space-y-6 text-left">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-blue-500 font-mono">
                      {openedBook.category} Studies
                    </span>
                    <span className="text-[10px] font-mono text-gray-400 dark:text-gray-500">
                      Reading chapter {openedChapterIndex + 1} of 3
                    </span>
                  </div>

                  <div className="space-y-3">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white leading-snug">
                      {(bookChapters[openedBook.id] || [])[openedChapterIndex]?.title}
                    </h2>
                    
                    <div className="p-5 rounded-xl border border-dashed border-gray-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 font-serif text-sm text-gray-700 dark:text-gray-300 leading-relaxed tracking-wide shadow-inner min-h-[160px]">
                      {(bookChapters[openedBook.id] || [])[openedChapterIndex]?.content}
                    </div>
                  </div>
                </div>

                {/* Page Navigation Controls */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-slate-800">
                  <button
                    onClick={() => setOpenedChapterIndex(prev => Math.max(0, prev - 1))}
                    disabled={openedChapterIndex === 0}
                    className="flex items-center gap-1.5 text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-blue-500 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    ← Previous Chapter
                  </button>
                  
                  <span className="text-[11px] font-medium text-gray-400 dark:text-gray-500 font-mono">
                    Page {openedChapterIndex + 1}
                  </span>

                  <button
                    onClick={() => setOpenedChapterIndex(prev => Math.min((bookChapters[openedBook.id] || []).length - 1, prev + 1))}
                    disabled={openedChapterIndex === (bookChapters[openedBook.id] || []).length - 1}
                    className="flex items-center gap-1.5 text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-blue-500 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    Next Chapter →
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-center flex items-center justify-between">
              <span className="text-[10px] text-gray-400 font-mono">
                Syllabus Topic: {openedBook.syllabusTopic}
              </span>
              <button
                id="close-reader-footer-btn"
                onClick={() => setOpenedBook(null)}
                className="px-4 py-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-white/10 text-gray-700 dark:text-white text-xs font-bold dark:hover:bg-white/15 transition-colors cursor-pointer"
              >
                Close Book
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
