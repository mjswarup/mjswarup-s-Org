export interface Message {
  id: string;
  sender: 'user' | 'ai' | 'system';
  content: string;
  timestamp: string;
  groundingSources?: Array<{
    title: string;
    uri: string;
  }>;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  useGrounding?: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  hint?: string;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  questions: QuizQuestion[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface QuizAttempt {
  quizId: string;
  score: number;
  total: number;
  date: string;
}

export interface StudySummary {
  id: string;
  title: string;
  rawText: string;
  summaryText: string;
  keyConcepts: Array<{ term: string; definition: string }>;
  takeaways: string[];
  recommendedQuizId?: string;
  createdAt: string;
}

export interface CodingProblem {
  id: string;
  title: string;
  description: string;
  initialCode: string;
  language: string;
  expectedOutput: string;
}

export interface CollaborativeSession {
  id: string;
  roomName: string;
  activeLanguage: string;
  code: string;
  messages: Array<{ sender: string; content: string; timestamp: string }>;
}

export interface StudyMetrics {
  streak: number;
  points: number;
  studyTimeMs: number;
  quizzesCompleted: number;
  summarizedDocsCount: number;
}

export interface Recommendation {
  id: string;
  type: 'quiz' | 'topic' | 'action';
  title: string;
  description: string;
  metricLabel: string;
  targetId?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  description: string;
  coverColor: string; // Tailwind gradient CSS class
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  sampleText: string;
  syllabusTopic: string;
}
