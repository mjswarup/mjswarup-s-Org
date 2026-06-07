import React, { useState } from "react";
import { 
  Terminal, Code, Play, FileText, Send, Sparkles, Users, MessageSquare, 
  CheckCircle, Cpu, FileCode, Clock, RefreshCw 
} from "lucide-react";
import { motion } from "motion/react";

interface StudyTerminalProps {
  gainPoints: (points: number) => void;
  onLogActivity: (type: string, title: string, details?: string) => void;
}

export default function StudyTerminal({ gainPoints, onLogActivity }: StudyTerminalProps) {
  const [activeRoom, setActiveRoom] = useState("room1");
  const [code, setCode] = useState(`def quick_sort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quick_sort(left) + middle + quick_sort(right)

# Test diagnostic dataset
test = [3, 6, 8, 10, 1, 2, 1]
print("Starting search pivot sorting...")
print("Original Array:", test)
print("Sorted Benchmark:", quick_sort(test))`);

  const [scratchpadText, setScratchpadText] = useState(`# Linear Algebra & Vectors Revision Notes
- Superposition is defined by state linear combinations.
- QuickSort pivot selection impacts worst-case runtimes: $O(n^2)$ if unpartitioned.
- Fresco murals dry quickly, pigment binding is permanent.`);

  const [terminalOutput, setTerminalOutput] = useState([
    "Terminal initialized. Awaiting diagnostic instructions..."
  ]);
  const [isRunning, setIsRunning] = useState(false);
  const [codeReview, setCodeReview] = useState("");
  const [loadingReview, setLoadingReview] = useState(false);

  // Collaborative Room lists
  const rooms = [
    { id: "room1", name: "Computer Science Sandbox", activeUserCount: 14, language: "python" },
    { id: "room2", name: "Quantum Calculation Core", activeUserCount: 6, language: "python" },
    { id: "room3", name: "Art Research Critique", activeUserCount: 4, language: "markdown" }
  ];

  // Simulated code execution compiler outputs
  const handleExecute = () => {
    setIsRunning(true);
    setTerminalOutput(prev => [...prev, "> python main.py..."]);

    setTimeout(() => {
      let output = [
        "Starting search pivot sorting...",
        "Original Array: [3, 6, 8, 10, 1, 2, 1]",
        "Sorted Benchmark: [1, 1, 2, 3, 6, 8, 10]",
        "",
        "Process finished with exit code 0",
        "Benchmark compile: 4.8ms"
      ];

      if (code.includes("print") && !code.includes("quick_sort")) {
        output = [
          "Custom text output compiled:",
          "Execution complete.",
          "Process finished with exit code 0"
        ];
      }

      setTerminalOutput(output);
      setIsRunning(false);
      gainPoints(15);
      onLogActivity("quiz", "Executed playground sorting algorithm code", "Gained 15 XP");
    }, 1200);
  };

  const handleFetchReview = async () => {
    if (loadingReview) return;
    setLoadingReview(true);
    setCodeReview("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Perform an expert code peer review on the following script code. Output a quick summary and 2 optimization bullet tips: 
          
          \`\`\`python
          ${code}
          \`\`\``
        })
      });

      if (!response.ok) throw new Error("Offline review simulation initialized.");
      const data = await response.json();
      setCodeReview(data.content);
    } catch (err) {
      console.error(err);
      setCodeReview("**AI Code Review**\n\n1. **Recursion depth**: Your sorting template uses average partitioning. Consider adding double pivots for high-load sets.\n2. **Memory use**: Slicing list comprehensions creates shallow arrays. Perform in-place swaps to save space.");
    } finally {
      setLoadingReview(false);
    }
  };

  const handleRoomSelect = (roomId: string) => {
    setActiveRoom(roomId);
    const room = rooms.find(r => r.id === roomId);
    if (roomId === "room2") {
      setCode(`# Quantum Superposition simulation
import random

def simulate_measurement(probability_alpha):
    # Psi = alpha|0> + beta|1>
    r = random.random()
    if r < probability_alpha:
        return "|0> State Collapse"
    else:
        return "|1> State Collapse"

print("Trigger state collapsing measurement:")
for i in range(5):
    print(f"Observation {i+1}:", simulate_measurement(0.7))`);
      setTerminalOutput(["> Quantum Superposition model selected. Click Run to simulate wave collapse..."]);
    } else if (roomId === "room3") {
      setCode(`# Art Critique Markdown Notes
# Masters of the Fresco:
- Michelangelo (Sistine Chapel)
- Raphael (School of Athens)
- Giotto (Scrovegni Chapel)

Methods used: water-soluble organic pigments directly onto fresh wet calcareous lime plaster.`);
      setTerminalOutput(["> Art history notes sandbox loaded. Click compile for markdown syntax check..."]);
    } else {
      setCode(`def quick_sort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[len(arr) // 2]
    left = [x for x in arr if x < pivot]
    middle = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quick_sort(left) + middle + quick_sort(right)

# Test diagnostic dataset
test = [3, 6, 8, 10, 1, 2, 1]
print("Starting search pivot sorting...")
print("Original Array:", test)
print("Sorted Benchmark:", quick_sort(test))`);
      setTerminalOutput(["> Python sorting algorithm template loaded. Click Run to execute..."]);
    }
    setCodeReview("");
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-8 h-[calc(100vh-12rem)] min-h-[550px]">
      
      {/* Collaboration Lobby rail */}
      <div className="xl:col-span-1 glass-card p-5 flex flex-col space-y-4 h-full shadow-sm">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Syllabus Study Rooms
          </h3>
          <p className="text-[10px] text-gray-400 mt-1 leading-normal">
            Join cooperative visual study corridors to practice topics.
          </p>
        </div>

        <div className="space-y-2 flex-1 overflow-y-auto">
          {rooms.map((room) => {
            const isActive = activeRoom === room.id;
            return (
              <button
                key={room.id}
                onClick={() => handleRoomSelect(room.id)}
                className={`w-full text-left rounded-xl border p-3 flex flex-col justify-between transition-all shadow-sm ${
                  isActive
                    ? "border-blue-500 bg-blue-500/10 dark:border-blue-400 dark:bg-blue-950/25 text-blue-750 dark:text-blue-300"
                    : "border-gray-200/50 hover:border-blue-400 dark:border-white/10 dark:hover:border-blue-500 dark:hover:bg-white/5 bg-white/40 dark:bg-white/5 cursor-pointer"
                }`}
              >
                <span className="text-xs font-extrabold block leading-snug">{room.name}</span>
                <div className="flex justify-between items-center mt-3 text-[10px]">
                  <span className="flex items-center gap-1 text-gray-450 dark:text-gray-400 font-bold">
                    <Users className="h-3.5 w-3.5 text-blue-500" />
                    {room.activeUserCount} Scholars
                  </span>
                  <span className="capitalize font-mono bg-blue-500/10 px-1.5 py-0.5 rounded text-blue-750 dark:text-blue-300 font-bold">
                    {room.language}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Status Indicator */}
        <div className="border-t pt-3 border-gray-200/40 dark:border-white/10 flex items-center justify-between text-[10px] text-gray-500">
          <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            Connection Secure
          </span>
          <span className="font-mono">Host: Cloud Run</span>
        </div>
      </div>

      {/* Compiler Playground divided panels (Right columns) */}
      <div className="xl:col-span-3 grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
        
        {/* Play Side 1: Coding textbox sandbox */}
        <div className="flex flex-col glass-card p-5 justify-between h-full overflow-hidden shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200/40 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Code className="h-4.5 w-4.5 text-blue-500" />
              <h4 className="text-xs font-bold text-gray-800 dark:text-white">Active Scratchpad Code</h4>
            </div>
            
            <div className="flex gap-2">
              <button
                id="reviewer-code-btn"
                onClick={handleFetchReview}
                disabled={loadingReview}
                className="rounded-lg border px-2.5 py-1 text-[10px] font-bold border-blue-500/20 text-blue-600 hover:bg-blue-500/10 dark:border-white/15 dark:text-blue-300 dark:hover:bg-white/5 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 animate-spin-slow" />
                {loadingReview ? "Reviewing..." : "Review Code"}
              </button>

              <button
                id="run-code-btn"
                onClick={handleExecute}
                disabled={isRunning}
                className="rounded-lg bg-gradient-to-tr from-blue-500 to-purple-650 text-white px-3 py-1 text-[10px] font-bold shadow-md shadow-blue-500/25 flex items-center gap-1 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 animate-pulse" />
                {isRunning ? "Compiling..." : "Run Code"}
              </button>
            </div>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 mt-4 w-full p-4 rounded-xl font-mono text-xs text-gray-800 bg-white/45 dark:bg-black/25 dark:text-emerald-400 border border-gray-205/50 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none leading-relaxed overflow-y-auto"
          />
        </div>

        {/* Play Side 2: Split Terminal Output & AI Reviews */}
        <div className="flex flex-col h-full gap-5 overflow-hidden">
          
          {/* Terminal frame stdout screen */}
          <div className="flex-1 flex flex-col rounded-2xl bg-[#0d0e15] text-[#b4c6ef] p-5 shadow-lg relative font-mono text-[11px] overflow-hidden justify-between border border-white/5">
            <div className="flex items-center justify-between border-b border-blue-950/20 pb-2 mb-3 text-[10px] text-gray-500 uppercase tracking-widest font-bold">
              <span>Terminal stdout console</span>
              <Cpu className="h-4 w-4 text-blue-500" />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 leading-relaxed">
              {terminalOutput.map((line, idx) => {
                if (line.startsWith(">")) {
                  return <div key={idx} className="text-amber-500 font-extrabold">{line}</div>;
                }
                return <div key={idx}>{line}</div>;
              })}
            </div>
          </div>

          {/* AI Code Peer Review Feedback container */}
          <div className="h-48 glass-card p-5 overflow-hidden flex flex-col shadow-sm">
            <h4 className="text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-gray-500 mb-2 font-mono">
              Tutor peer review feedback
            </h4>
            
            <div className="flex-1 overflow-y-auto text-[11px] text-gray-700 dark:text-gray-305 leading-normal bg-white/40 dark:bg-black/25 p-3 rounded-xl border border-gray-205/50 dark:border-white/10 backdrop-blur-xs">
              {loadingReview ? (
                <div className="py-6 text-center text-gray-450 animate-pulse flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Educator studying your syntax structure...</span>
                </div>
              ) : codeReview ? (
                <div className="space-y-2">
                  {codeReview.split("\n\n").map((para, idx) => (
                    <p key={idx}>
                      {para.startsWith("1.") || para.startsWith("2.") ? (
                        <strong className="text-blue-650 dark:text-blue-300">{para}</strong>
                      ) : para}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-gray-405 italic text-center py-6 font-medium">
                  Click 'Review Code' above to trigger automated syntactical diagnostic check.
                </p>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
