import React, { useState, useEffect } from "react";
import { 
  BookOpen, FileText, Sparkles, Wand2, Activity, Play, ArrowRight, CheckCircle2, Copy, Download
} from "lucide-react";
import { StudySummary } from "../types";
import { jsPDF } from "jspdf";

interface SummarizerProps {
  presetRawText?: string;
  setPresetRawText?: (text: string) => void;
  onSummaryGenerated: (summary: StudySummary) => void;
  gainPoints: (points: number) => void;
  incrementDocsCount: () => void;
  onLogActivity: (type: string, title: string, details?: string) => void;
  setQuickQuizSubject: (text: string) => void;
  setCurrentTab: (tab: string) => void;
}

export default function Summarizer({
  presetRawText = "",
  setPresetRawText,
  onSummaryGenerated,
  gainPoints,
  incrementDocsCount,
  onLogActivity,
  setQuickQuizSubject,
  setCurrentTab,
}: SummarizerProps) {
  const [inputText, setInputText] = useState("");

  useEffect(() => {
    if (presetRawText) {
      setInputText(presetRawText);
      if (setPresetRawText) {
        setPresetRawText("");
      }
    }
  }, [presetRawText, setPresetRawText]);
  const [activeSummary, setActiveSummary] = useState<StudySummary | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sample templates to let users test instantly
  const samples = [
    {
      title: "Quantum Physics Chapter 1",
      preview: "In quantum chemistry, superposition constitutes the ability of a particle to persist in multiple energetic states simultaneously. The wave function (Psi) maps these potential states elegantly. However, upon active systematic physical observation, this wave function collapses to a single defined observable. This phenomenon underpins the basis of most advanced quantum hardware configurations."
    },
    {
      title: "Sorting Computer Science",
      preview: "Divide and conquer algorithms partition complex mathematical problems recursively. A classic representation is QuickSort. It selects a central element called pivot and reorganizes target arrays so that all elements below pivot are grouped to its left, and all elements above are grouped to its right. It processes quickly with O(n log n) expected time bounds."
    },
    {
      title: "Art History Mural Art",
      preview: "The Italian Renaissance witnessed structural advances in fresco painting methodologies. Masters worked upon dual layers of moist plaster, applying water-dissolved natural pigments quickly before drying occurred. This bound art permanently to wall architectures, capturing high pigment depth and rich light reflections seen in historical basilicas."
    }
  ];

  const handleProcess = async (text: string = inputText) => {
    if (!text.trim() || isProcessing) return;

    setIsProcessing(true);
    setActiveSummary(null);

    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text })
      });

      if (!response.ok) {
        throw new Error("Summary service currently offline.");
      }

      const summaryResult: StudySummary = await response.json();
      setActiveSummary(summaryResult);
      onSummaryGenerated(summaryResult);
      gainPoints(40); // Larger XP for mapping text summaries
      incrementDocsCount();
      onLogActivity("summary", `Summarized revision paper: "${summaryResult.title}"`, "Gained 40 XP");
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSampleClick = (text: string) => {
    setInputText(text);
  };

  const handleCopyToClipboard = () => {
    if (!activeSummary) return;
    const formatted = `TITLE: ${activeSummary.title}\n\nSUMMARY:\n${activeSummary.summaryText}\n\nKEY CONCEPTS:\n${activeSummary.keyConcepts.map(c => `- ${c.term}: ${c.definition}`).join("\n")}`;
    navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPDF = () => {
    if (!activeSummary) return;

    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      let y = 20;
      let currentPage = 1;

      // Header Helper
      const drawThemeHeader = (pageNum: number) => {
        // High visibility cyan/blue accent bar
        doc.setFillColor(59, 130, 246); 
        doc.rect(15, 12, 180, 1.5, "F");

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139); 
        doc.text("STUDYSYNC ACADEMIC PLATFORM • REVISION DECK", 15, 10);
        doc.text(`PAGE ${pageNum}`, 180, 10);
      };

      const checkPageOverflow = (neededHeight: number) => {
        if (y + neededHeight > 270) {
          doc.addPage();
          currentPage++;
          drawThemeHeader(currentPage);
          y = 25;
        }
      };

      drawThemeHeader(currentPage);

      // Document Title
      y = 25;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(15, 23, 42); // Slate 900
      const titleLines = doc.splitTextToSize(activeSummary.title, 180);
      doc.text(titleLines, 15, y);
      y += (titleLines.length * 8) + 5;

      // Metadata block card
      doc.setFillColor(248, 250, 252); // grey background
      doc.setDrawColor(226, 232, 240); // slate border
      doc.rect(15, y, 180, 12, "FD");
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105); 
      doc.text("ENGINE SOURCE:", 18, y + 8);
      doc.setFont("Helvetica", "normal");
      doc.setTextColor(30, 41, 59);
      doc.text("Gemini Live Core AI Parser", 45, y + 8);

      doc.setFont("Helvetica", "bold");
      doc.setTextColor(71, 85, 105);
      doc.text("DATE EXPORTED:", 115, y + 8);
      doc.setFont("Helvetica", "normal");
      doc.setTextColor(30, 41, 59);
      doc.text(new Date().toLocaleDateString(), 145, y + 8);
      
      y += 20;

      // Part 1: Main passage summary text
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(59, 130, 246); // Blue
      doc.text("1. PRIMARY REVISION SUMMARY (STUDY FLOW)", 15, y);
      y += 6;

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85); 
      const summaryLines = doc.splitTextToSize(activeSummary.summaryText, 180);
      for (let i = 0; i < summaryLines.length; i++) {
        checkPageOverflow(5);
        doc.text(summaryLines[i], 15, y);
        y += 5;
      }
      y += 8;

      // Part 2: Vocabulary Core Keys
      if (activeSummary.keyConcepts && activeSummary.keyConcepts.length > 0) {
        checkPageOverflow(15);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(59, 130, 246);
        doc.text("2. CRITICAL COGNITIVE VOCABULARY TERMS", 15, y);
        y += 6;

        activeSummary.keyConcepts.forEach((concept) => {
          const defLines = doc.splitTextToSize(concept.definition, 172);
          const totalHeight = 5 + (defLines.length * 4.5) + 6;
          checkPageOverflow(totalHeight);

          // Render Concept Card Box
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(241, 245, 249);
          doc.rect(15, y, 180, 4 + (defLines.length * 4.5) + 3, "FD");

          doc.setFont("Helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42); 
          doc.text(concept.term, 18, y + 4.5);

          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(71, 85, 105);
          let dy = y + 9;
          for (let j = 0; j < defLines.length; j++) {
            doc.text(defLines[j], 18, dy);
            dy += 4.5;
          }
          y += 4 + (defLines.length * 4.5) + 6;
        });
        y += 2;
      }

      // Part 3: Takeaway Points
      if (activeSummary.takeaways && activeSummary.takeaways.length > 0) {
        checkPageOverflow(15);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(59, 130, 246);
        doc.text("3. ADAPTIVE CORE HIGHLIGHTS & INSIGHTS", 15, y);
        y += 6;

        activeSummary.takeaways.forEach((takeaway) => {
          const takeLines = doc.splitTextToSize(takeaway, 172);
          const totalHeight = (takeLines.length * 4.5) + 3;
          checkPageOverflow(totalHeight);

          // Dot marker
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10);
          doc.setTextColor(16, 185, 129); // Green bullets
          doc.text("•", 15, y + 4);

          // Takeaway Body
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(51, 65, 85);
          let dy = y + 4;
          for (let j = 0; j < takeLines.length; j++) {
            doc.text(takeLines[j], 20, dy);
            dy += 4.5;
          }
          y += (takeLines.length * 4.5) + 3;
        });
      }

      // End Marker stamp
      checkPageOverflow(12);
      doc.setFont("Helvetica", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text("End of academic study mapping sequence. Earn up to 100 XP items on quizzes page.", 15, y + 5);

      const fileName = `studysync_${activeSummary.title.toLowerCase().replace(/[^a-z0-9]/g, "_")}.pdf`;
      doc.save(fileName);

      onLogActivity("pdf_download", `Downloaded summary PDF: "${activeSummary.title}"`);
    } catch (err) {
      console.error("PDF download failure:", err);
    }
  };

  const handleConvertQuiz = () => {
    if (!activeSummary) return;
    // Inject notes as quick quiz source
    setQuickQuizSubject(activeSummary.title);
    setCurrentTab("quizzes");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fadeIn">
      
      {/* Paste Core text (Left Column) */}
      <div className="flex flex-col glass-card p-6 space-y-6 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-500 animate-pulse" />
            Active Revision Passage Input
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Upload text specifications, transcript contents, or syllabus chapters to analyze.
          </p>
        </div>

        {/* Input Text box area */}
        <div className="flex-1 flex flex-col space-y-4">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste raw textbook passages, study booklets, or class lecture translations (minimum 10 words)..."
            className="flex-1 min-h-[250px] glass-input p-4 text-xs resize-none leading-relaxed"
          />

          <div className="flex gap-3 justify-end">
            <button
              onClick={() => handleProcess()}
              disabled={isProcessing || !inputText.trim()}
              id="summarizer-process-btn"
              className="flex items-center gap-2 rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 px-5 py-2.5 text-xs font-bold text-white hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-blue-500/25 cursor-pointer"
            >
              <Wand2 className="h-4 w-4 animate-spin-slow" />
              {isProcessing ? "Synthesizing Summary..." : "Extract Study Map"}
            </button>
          </div>
        </div>

        {/* Instantly try references presets */}
        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-gray-500">
            Syllabus Passages Sandbox:
          </span>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {samples.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSampleClick(sample.preview)}
                className="rounded-xl border border-dashed border-gray-250 hover:border-blue-500 dark:border-white/10 dark:hover:border-blue-400 p-2 text-[10px] font-bold text-gray-600 hover:text-blue-600 dark:text-gray-400 text-left line-clamp-2 transition-all bg-white/40 dark:bg-white/5 backdrop-blur-sm cursor-pointer"
              >
                {sample.title}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Extracted Revision Summary (Right Column) */}
      <div className="flex flex-col glass-card p-6 overflow-hidden min-h-[400px] justify-between shadow-sm">
        
        {isProcessing ? (
          /* Processing Loading spinner style */
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="relative">
              <div className="h-14 w-14 rounded-full border-4 border-indigo-100 dark:border-indigo-950/60 animate-ping absolute" />
              <div className="h-14 w-14 rounded-full border-4 border-indigo-600 border-t-transparent dark:border-indigo-500 animate-spin" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-gray-900 dark:text-white">Analyzing Syllabus Structure</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xs mt-1">
                Gemini is identifying key vocabularies, definitions, and outlining an educational roadmap...
              </p>
            </div>
          </div>
        ) : activeSummary ? (
          /* High quality result viewport */
          <div className="flex-1 flex flex-col h-full justify-between space-y-6">
            
            {/* Summary Title Header */}
            <div className="flex items-start justify-between border-b border-gray-200/40 pb-3 dark:border-white/10">
              <div>
                <span className="inline-flex items-center rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-650 dark:text-blue-300">
                  AI Revision Map
                </span>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white mt-1.5 leading-tight">
                  {activeSummary.title}
                </h3>
              </div>
              
              <div className="flex gap-2">
                <button
                  id="summary-pdf-btn"
                  onClick={handleDownloadPDF}
                  title="Download Beautifully Formatted PDF"
                  className="rounded-xl p-2 border border-gray-200 hover:border-blue-500 dark:border-white/10 hover:bg-white/20 dark:hover:bg-white/5 text-gray-500 hover:text-blue-600 dark:text-gray-300 transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-bold"
                >
                  <Download className="h-3.5 w-3.5 text-blue-500" />
                  <span>Download PDF</span>
                </button>
                <button
                  id="summary-copy-btn"
                  onClick={handleCopyToClipboard}
                  title="Copy to clipboard"
                  className="rounded-xl p-2 border border-gray-200 hover:border-blue-500 dark:border-white/10 hover:bg-white/20 dark:hover:bg-white/5 text-gray-400 dark:text-gray-300 transition-all cursor-pointer"
                >
                  {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Explanatory fluid paragraph */}
            <div className="space-y-4 overflow-y-auto pr-1 flex-1">
              <div className="text-xs leading-relaxed text-gray-800 dark:text-gray-250 text-justify bg-white/40 dark:bg-black/25 p-4 rounded-xl border border-gray-205/50 dark:border-white/10 backdrop-blur-xs">
                {activeSummary.summaryText}
              </div>

              {/* Technical key concept vocab lists */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 dark:text-blue-400 font-mono">
                  Core Technical Vocabulary:
                </span>
                <div className="grid grid-cols-1 gap-2.5">
                  {activeSummary.keyConcepts.map((concept, cIdx) => (
                    <div 
                      key={cIdx} 
                      className="rounded-xl border border-gray-205 bg-white/33 p-3 dark:border-white/10 dark:bg-white/5 shadow-xs backdrop-blur-xs"
                    >
                      <h4 className="text-xs font-extrabold text-gray-900 dark:text-blue-300">
                        {concept.term}
                      </h4>
                      <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1 leading-normal">
                        {concept.definition}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sequential Key Takeaways */}
              <div className="space-y-2 pt-2">
                <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-600 dark:text-blue-400 font-mono">
                  Core Highlights:
                </span>
                <ul className="list-none space-y-2">
                  {activeSummary.takeaways.map((takeaway, tIdx) => (
                    <li key={tIdx} className="flex gap-2.5 text-xs text-gray-700 dark:text-gray-300 leading-normal">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{takeaway}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Quick Action footer to generate quiz */}
            <div className="pt-4 border-t border-gray-205/50 dark:border-white/10 flex justify-between items-center bg-white/30 dark:bg-white/5 p-4 rounded-xl backdrop-blur-xs">
              <div className="hidden sm:block">
                <h4 className="text-xs font-bold text-gray-800 dark:text-white">Diagnostic Integration Available</h4>
                <p className="text-[10px] text-gray-400 mt-0.5">Generate a diagnostic quiz from your summary instantly</p>
              </div>
              <button
                id="summary-quiz-btn"
                onClick={handleConvertQuiz}
                className="w-full sm:w-auto inline-flex items-center gap-2 justify-center rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Format Quiz</span>
                <ArrowRight className="h-3.5 w-3.5 animate-pulse" />
              </button>
            </div>

          </div>
        ) : (
          /* Idle blank state prompt */
          <div className="flex-1 flex flex-col items-center justify-center text-center py-20">
            <BookOpen className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600 stroke-1" />
            <h4 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">Workspace Map Awaiting</h4>
            <p className="mt-1 text-xs text-gray-550 dark:text-gray-400 max-w-xs">
              Load one of our sandbox syllabus presets or paste text, then execute to inspect compiled results here.
            </p>
          </div>
        )}

      </div>

    </div>
  );
}
