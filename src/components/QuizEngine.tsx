import React, { useState, useEffect } from "react";
import { 
  Flame, Sparkles, BookOpen, Clock, Activity, CheckCircle2, 
  XCircle, Award, HelpCircle, ChevronRight, ChevronLeft, RefreshCw 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Quiz, QuizQuestion, QuizAttempt } from "../types";

interface QuizEngineProps {
  quizSubject: string;
  setQuizSubject: (sub: string) => void;
  gainPoints: (points: number) => void;
  incrementQuizzesCount: () => void;
  onLogActivity: (type: string, title: string, details?: string) => void;
}

export default function QuizEngine({
  quizSubject,
  setQuizSubject,
  gainPoints,
  incrementQuizzesCount,
  onLogActivity,
}: QuizEngineProps) {
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>("Intermediate");
  const [loading, setLoading] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // States for active diagnostic tracking
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qId: string]: number }>({});
  
  // States for side-by-side AI Clues hints
  const [clues, setClues] = useState<{ [qId: string]: string }>({});
  const [loadingClue, setLoadingClue] = useState(false);

  // Auto-generate if a quick subject was mapped from summaries or dashboards
  useEffect(() => {
    if (quizSubject) {
      handleBuildQuiz(quizSubject);
    }
  }, [quizSubject]);

  const handleBuildQuiz = async (subjectInput: string) => {
    if (!subjectInput.trim() || loading) return;

    setLoading(true);
    setActiveQuiz(null);
    setIsCompleted(false);
    setSelectedAnswers({});
    setCurrentIdx(0);
    setClues({});

    try {
      const response = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subjectInput, difficulty })
      });

      if (!response.ok) {
        throw new Error("Unable to build test questions sheet.");
      }

      const generatedQuiz: Quiz = await response.json();
      setActiveQuiz(generatedQuiz);
      setQuizSubject(""); // reset top target
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleFetchHint = async (currentQuestion: QuizQuestion) => {
    if (loadingClue || clues[currentQuestion.id]) return;

    setLoadingClue(true);
    try {
      const response = await fetch("/api/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: currentQuestion.question,
          options: currentQuestion.options
        })
      });

      if (!response.ok) {
        throw new Error("Hint generator timed out");
      }

      const data = await response.json();
      setClues(prev => ({
        ...prev,
        [currentQuestion.id]: data.hint
      }));
    } catch (err) {
      console.error(err);
      setClues(prev => ({
        ...prev,
        [currentQuestion.id]: "Think about the option that emphasizes active recall, systematic review, or physical state definition."
      }));
    } finally {
      setLoadingClue(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!activeQuiz) return;

    setIsCompleted(true);
    
    // Evaluate correctness
    let correctCount = 0;
    activeQuiz.questions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctOptionIndex) {
        correctCount++;
      }
    });

    const gainedXp = correctCount * 25 + 50; // 25 XP per correct + 50 for finishing
    gainPoints(gainedXp);
    incrementQuizzesCount();
    onLogActivity("quiz", `Finished quiz: "${activeQuiz.title}"`, `Score: ${correctCount}/${activeQuiz.questions.length} | Gained ${gainedXp} XP`);
  };

  const quizPreloadsSubjects = [
    "Quantum superposition and mechanics",
    "Time complexities of sorting algorithms",
    "Italian Renaissance Fresco artists",
    "Carboxylic acids & chemical esters summary"
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
      
      {/* Title Header area */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-gray-901 dark:text-white">
          Diagnostic Quizzes & Exams
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Reinforce and measure your long-term syllabus recollection with immediate feedback loops.
        </p>
      </div>

      {!activeQuiz && !loading ? (
        /* Setup Options Card if idle */
        <div className="glass-card p-6 shadow-md space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left box: Subject input */}
            <div className="space-y-4">
              <label htmlFor="quiz-subject-input" className="text-sm font-bold text-gray-800 dark:text-gray-200 block">
                Diagnostic Subject
              </label>
              <input
                id="quiz-subject-input"
                type="text"
                placeholder="Type specific query or paste summary details to test..."
                className="glass-input h-11 px-4 text-xs"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleBuildQuiz((e.target as HTMLInputElement).value);
                }}
              />

              {/* Difficulty selectors */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">Exam Rigorous Level</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      id={`quiz-lvl-${lvl}`}
                      onClick={() => setDifficulty(lvl)}
                      className={`rounded-xl py-2 text-xs font-bold transition-all border ${
                        difficulty === lvl
                          ? "bg-gradient-to-tr from-blue-500 to-purple-650 text-white border-transparent shadow shadow-blue-500/10"
                          : "border-gray-250 dark:border-white/10 text-gray-600 hover:bg-white/20 dark:text-gray-300 dark:hover:bg-white/5 bg-white/40 dark:bg-white/5"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right box: Pre-cached general topics */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-gray-800 dark:text-gray-250 block">Quick Syllabus presets</span>
              <div className="grid grid-cols-1 gap-2">
                {quizPreloadsSubjects.map((sub, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleBuildQuiz(sub)}
                    className="flex items-center justify-between glass-card-interactive p-3 font-bold text-xs hover:border-blue-500 text-neutral-700 dark:text-neutral-300 dark:hover:border-blue-400 text-left cursor-pointer transition-all bg-white/30 dark:bg-white/5"
                  >
                    <span>{sub}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" />
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      ) : loading ? (
        /* Loading examination sheet */
        <div className="glass-card p-12 text-center shadow-lg space-y-4">
          <Wand2Loader />
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Structuring Specialized Exam Sheet</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto font-mono">
              Gemini is digesting the subject nodes guidelines to formulate realistic diagnostic multiple-choice questions...
            </p>
          </div>
        </div>
      ) : activeQuiz && !isCompleted ? (
        /* Active quiz workflow card */
        <div className="space-y-4">
          
          {/* Diagnostic Stats Header */}
          <div className="flex justify-between items-center p-4 rounded-xl border border-gray-205/50 dark:border-white/10 bg-white/40 dark:bg-white/5 backdrop-blur-md">
            <div>
              <span className="text-[10px] bg-blue-500/10 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded font-extrabold uppercase tracking-widest font-mono">
                {activeQuiz.difficulty} Diagnostic
              </span>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white mt-1">{activeQuiz.title}</h3>
            </div>
            
            <div className="text-right">
              <span className="text-xs text-gray-550 dark:text-gray-400 block font-mono">Progress status</span>
              <span className="text-sm font-bold text-blue-600 dark:text-blue-400 font-mono">
                {currentIdx + 1} of {activeQuiz.questions.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* Core questions sheet (Left Columns) */}
            <div className="lg:col-span-2 glass-card p-6 shadow-sm space-y-6">
              
              {/* Question Text */}
              <div>
                <h4 className="text-base font-extrabold text-[#0d0d14] dark:text-white leading-relaxed">
                  {activeQuiz.questions[currentIdx].question}
                </h4>
              </div>

              {/* Options selectors */}
              <div className="grid grid-cols-1 gap-3">
                {activeQuiz.questions[currentIdx].options.map((opt, oIdx) => {
                  const isSelected = selectedAnswers[activeQuiz.questions[currentIdx].id] === oIdx;
                  return (
                    <button
                      key={oIdx}
                      id={`quiz-option-${oIdx}`}
                      onClick={() => handleSelectAnswer(activeQuiz.questions[currentIdx].id, oIdx)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-xs font-bold tracking-wide transition-all ${
                        isSelected
                          ? "border-blue-500 bg-blue-500/10 text-blue-700 dark:border-blue-400 dark:bg-blue-950/25 dark:text-blue-200"
                          : "border-gray-200/50 hover:border-blue-400 hover:bg-white/20 dark:border-white/10 dark:hover:border-blue-550/40"
                      }`}
                    >
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                        isSelected 
                          ? "bg-gradient-to-tr from-blue-500 to-purple-650 border-transparent text-white dark:bg-blue-500" 
                          : "border-gray-200 text-gray-400 dark:border-gray-700"
                      }`}>
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Multi-Index Buttons */}
              <div className="flex justify-between items-center pt-4 border-t border-gray-150/40 dark:border-white/10">
                <button
                  onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                  disabled={currentIdx === 0}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 disabled:opacity-40 cursor-pointer dark:hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev Question
                </button>

                {currentIdx < activeQuiz.questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentIdx(prev => prev + 1)}
                    id="quiz-next-btn"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-500 cursor-pointer"
                  >
                    Skip/Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={handleSubmitQuiz}
                    id="quiz-submit-btn"
                    className="rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 px-5 py-2 text-xs font-bold text-white hover:scale-105 active:scale-95 transition-all shadow-lg shadow-blue-500/25 cursor-pointer"
                  >
                    Finish Core Sheet
                  </button>
                )}
              </div>

            </div>

            {/* AI Side Hints Pane (Right Column) */}
            <div className="rounded-2xl border border-dashed border-gray-250 bg-white/30 dark:bg-[#07070b]/20 p-5 backdrop-blur-md shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-blue-500 animate-pulse" />
                <h4 className="text-xs font-bold text-gray-800 dark:text-white">Autonomous Study Clue</h4>
              </div>

              <div className="rounded-xl bg-white/50 p-4 border border-gray-150 text-xs dark:bg-gray-900/50 dark:border-white/10 shadow-sm min-h-[120px] flex flex-col justify-between">
                
                {clues[activeQuiz.questions[currentIdx].id] ? (
                  <p className="italic text-gray-650 dark:text-gray-300 leading-relaxed font-semibold">
                    "{clues[activeQuiz.questions[currentIdx].id]}"
                  </p>
                ) : loadingClue ? (
                  <div className="flex flex-col items-center justify-center text-center py-6">
                    <RefreshCw className="h-5 w-5 text-blue-500 animate-spin mb-2" />
                    <span className="text-[10px] text-gray-400 font-mono">Querying Gemini for educational riddle...</span>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <HelpCircle className="h-8 w-8 mx-auto text-neutral-400 dark:text-neutral-600 stroke-1" />
                    <p className="mt-2 text-[10px] text-neutral-500 leading-normal font-medium">
                      Unsure about options? Query Gemini to retrieve a clever hint without spoiling correctness.
                    </p>
                  </div>
                )}

                {!clues[activeQuiz.questions[currentIdx].id] && !loadingClue && (
                  <button
                    id="trigger-clue-btn"
                    onClick={() => handleFetchHint(activeQuiz.questions[currentIdx])}
                    className="mt-4 w-full rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-600 text-[10px] font-bold py-1.5 transition-all dark:bg-white/10 dark:border-white/15 dark:text-blue-300 cursor-pointer"
                  >
                    Trigger AI Hint
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>
      ) : (
        /* Report Summary cards once completed */
        <div className="space-y-6">
          <div className="glass-card p-8 shadow-sm text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <Award className="h-8 w-8 animate-bounce text-emerald-550" />
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Diagnostic Sheet Analyzed</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto font-mono">
                Excellent. We matched choose configurations to compute scoring points and diagnostic remarks below.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto py-2">
              <div className="bg-white/40 dark:bg-white/5 p-3 rounded-xl border border-gray-150/40 dark:border-white/10 backdrop-blur-xs">
                <span className="text-[10px] text-gray-400 block font-mono">Answers selected</span>
                <span className="text-base font-bold text-gray-800 dark:text-white font-mono">
                  {Object.keys(selectedAnswers).length} of {activeQuiz?.questions.length}
                </span>
              </div>
              <div className="bg-white/40 dark:bg-white/5 p-3 rounded-xl border border-gray-150/40 dark:border-white/10 backdrop-blur-xs">
                <span className="text-[10px] text-gray-450 block font-mono">Points addition</span>
                <span className="text-base font-bold text-blue-600 dark:text-blue-400 font-mono">
                  +{activeQuiz?.questions.reduce((acc, q) => selectedAnswers[q.id] === q.correctOptionIndex ? acc + 25 : acc, 50)} XP
                </span>
              </div>
            </div>

            <button
              id="quiz-reset-btn"
              onClick={() => {
                setActiveQuiz(null);
                setIsCompleted(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 text-white font-bold text-xs px-5 py-2.5 hover:scale-105 active:scale-95 transition-all shadow-md shadow-blue-500/25 cursor-pointer animate-pulse"
            >
              Start New Diagnostic
            </button>
          </div>

          {/* Chronological details layout */}
          <div className="space-y-4">
            <span className="text-xs font-extrabold text-neutral-400 block uppercase tracking-widest font-mono">
              Diagnostic explanations report:
            </span>

            {activeQuiz?.questions.map((q, qIndex) => {
              const selectedIdx = selectedAnswers[q.id];
              const isCorrect = selectedIdx === q.correctOptionIndex;
              
              return (
                <div
                  key={q.id}
                  className={`rounded-2xl border p-5 bg-white/40 dark:bg-white/5 space-y-3 shadow-xs backdrop-blur-xs ${
                    isCorrect
                      ? "border-emerald-500/20 bg-emerald-500/5"
                      : "border-rose-500/20 bg-rose-505/5"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-neutral-800 dark:text-white">
                      {qIndex + 1}. {q.question}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider ${
                      isCorrect ? "text-emerald-500" : "text-rose-550"
                    }`}>
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Correct choice
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          Incorrect choice
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-xs space-y-1.5 pl-2 font-semibold">
                    <p className="text-gray-500">
                      Your answer:{" "}
                      <span className={isCorrect ? "text-emerald-500" : "text-rose-500"}>
                        {selectedIdx !== undefined ? q.options[selectedIdx] : "None chosen"}
                      </span>
                    </p>
                    {!isCorrect && (
                      <p className="text-emerald-500 font-bold">
                        Correct Answer: {q.options[q.correctOptionIndex]}
                      </p>
                    )}
                  </div>

                  {/* AI Explanation block */}
                  <div className="rounded-xl bg-white/50 p-4 text-[11px] text-neutral-700 dark:bg-black/25 dark:text-neutral-300 border border-gray-150/30 dark:border-white/10 leading-relaxed font-medium">
                    <strong>Tutor explanation:</strong> {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}

// Sparkly study selector loader
function Wand2Loader() {
  return (
    <div className="flex justify-center py-6">
      <div className="relative h-12 w-12 animate-pulse flex items-center justify-center rounded-xl bg-blue-500/10 dark:bg-white/10 text-blue-500">
        <Sparkles className="h-6 w-6 animate-bounce" />
      </div>
    </div>
  );
}
