import React, { useState } from "react";
import { auth, db } from "../firebase";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { Sparkles, Shield, Mail, Lock, Check, AlertCircle } from "lucide-react";
import { motion } from "motion/react";

interface AuthProps {
  onAuthSuccess: (uid: string, email: string) => void;
  onContinueAsGuest: () => void;
}

export default function Auth({ onAuthSuccess, onContinueAsGuest }: AuthProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email || !password) {
      setError("Please fill in all standard credentials.");
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("Password needs to be at least 6 characters in length.");
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        // Register account
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Create synced user profile in Firestore
        const userRef = doc(db, "users", user.uid);
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          points: 100, // Welcome points
          streak: 1,
          quizzesCompleted: 0,
          summarizedDocsCount: 0,
          createdAt: serverTimestamp()
        });

        // Initialize notification settings
        const notifRef = doc(db, "users", user.uid, "settings", "notifications");
        await setDoc(notifRef, {
          userId: user.uid,
          optInNewContent: true,
          optInSyllabusUpdates: true,
          optInPersonalizedStreaks: true
        });

        setCompleted(true);
        setTimeout(() => {
          onAuthSuccess(user.uid, user.email || "");
        }, 1200);
      } else {
        // Sign in standard account
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        onAuthSuccess(user.uid, user.email || "");
      }
    } catch (err: any) {
      console.error("Authentication action failed:", err);
      let localizedError = err.message;
      if (err.code === "auth/email-already-in-use") {
        localizedError = "This email is already associated with an account.";
      } else if (err.code === "auth/invalid-credential") {
        localizedError = "Invalid email or matching password combination.";
      } else if (err.code === "auth/operation-not-allowed") {
        localizedError = "Email/Password sign-in is not enabled in Firebase Console. Please enable it under Auth tab.";
      }
      setError(localizedError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] w-screen h-screen overflow-y-auto bg-slate-950 flex items-center justify-center p-4">
      {/* High-visibility realistic student studying in library background with modern contrast controls */}
      <div className="absolute inset-0 z-0">
        <img
          src="/src/assets/images/student_studying_library_1780813525922.png"
          alt="Student studying in university library"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover filter brightness-[0.75] dark:brightness-[0.55] contrast-[1.10] saturate-[1.05] transition-all duration-200"
        />
        {/* Soft, professional gradient vignettes reminiscent of premium Google auth workflows */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-slate-950/40"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/40 via-transparent to-slate-950/40"></div>
      </div>
      
      {/* Container Card */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md bg-white/95 dark:bg-slate-900/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl relative z-10 border border-slate-200/50 dark:border-white/10 overflow-hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-blue-500 to-purple-600"></div>

        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-blue-500/15 text-blue-500 mb-3 border border-blue-500/20">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-955 dark:text-white leading-tight">
            AI Based Student Library System
          </h2>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-430">
            {isSignUp 
              ? "Register a persistent cloud profile to store your diagnostic statistics" 
              : "Welcome back, new candidate. Sign in to sync your active streak"}
          </p>
        </div>

        {completed ? (
          <div className="text-center py-8 space-y-4">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500">
              <Check className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Account Synchronized!</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Welcome bonus of 100 XP added to your stats.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div id="auth-error-banner" className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3.5 flex items-start gap-2.5 text-xs text-rose-500 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="leading-normal font-semibold">{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-1.5">
              <label htmlFor="email-input" className="block text-[11px] font-bold text-gray-450 dark:text-gray-400 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-450 dark:text-gray-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  id="email-input"
                  type="email"
                  placeholder="name@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-205/50 bg-white/40 dark:bg-black/15 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/10 dark:text-white placeholder:text-gray-400 text-gray-800"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label htmlFor="password-input" className="block text-[11px] font-bold text-gray-450 dark:text-gray-400 uppercase tracking-wider">
                Account Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-450 dark:text-gray-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password-input"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-205/50 bg-white/40 dark:bg-black/15 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-white/10 dark:text-white placeholder:text-gray-400 text-gray-800"
                  required
                />
              </div>
            </div>

            {/* Privacy Compliance Statement */}
            <p className="text-[10px] text-gray-450 dark:text-gray-500 text-center leading-normal">
              By continuing, you agree that your revision metrics are stored securely under cloud configurations according to privacy standards.
            </p>

            {/* Action Buttons */}
            <button
              id="auth-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-bold text-white rounded-xl bg-gradient-to-tr from-blue-500 to-purple-650 shadow-md shadow-blue-500/10 cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? "Authenticating Study Profile..." : isSignUp ? "Sign Up as New Candidate" : "Sign In or Login"}
            </button>
          </form>
        )}

        {/* Separation / Toggle */}
        <div className="mt-6 pt-5 border-t border-gray-220/20 dark:border-white/5 flex flex-col gap-3 text-center">
          <button
            id="toggle-auth-mode-btn"
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {isSignUp ? "Already have an account? Sign In" : "New candidate? Register here"}
          </button>

          <button
            id="continue-as-guest-btn"
            onClick={onContinueAsGuest}
            className="text-xs font-medium text-gray-450 dark:text-gray-500 hover:text-gray-900 dark:hover:text-gray-300 transition-colors cursor-pointer"
          >
            Continue in Simulation Mode
          </button>
        </div>

        {/* Email/Password config notice for Firebase */}
        <div className="mt-8 p-3 rounded-xl bg-blue-500/5 border border-blue-500/10 text-[9px] text-gray-455 dark:text-gray-450 text-center">
          <strong>Tip for deployment hosting:</strong> Ensure "Email/Password" sign-in provider is enabled under your Firebase Console Authentication settings.
        </div>

      </motion.div>
    </div>
  );
}
