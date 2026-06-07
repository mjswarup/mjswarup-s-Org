import React, { useState, useEffect } from "react";
import { 
  connectGoogleWorkspace, 
  disconnectGoogleWorkspace, 
  getCachedToken, 
  listGoogleDriveFiles, 
  fetchGoogleDriveFileContent, 
  uploadToGoogleDrive, 
  createGoogleMeetSpace,
  listGoogleTasks,
  createGoogleTask,
  updateGoogleTaskStatus,
  listGmailEmails,
  DriveFile,
  MeetSpace,
  GoogleTask,
  GmailMessage
} from "../lib/workspace";
import { StudySummary } from "../types";
import { 
  FolderLock, 
  Video, 
  Cloud, 
  HardDrive, 
  FileText, 
  Download, 
  UploadCloud, 
  Plus, 
  Check, 
  LogOut, 
  Sparkles, 
  AlertCircle, 
  ArrowRight,
  ExternalLink,
  Users,
  ListTodo,
  Mail,
  RefreshCw,
  Inbox
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface WorkspaceHubProps {
  userId: string | null;
  userEmail: string | null;
  summaries: StudySummary[];
  gainPoints: (amount: number) => void;
  onLogActivity: (type: string, title: string, details?: string) => Promise<void>;
  onShowSystemToast: (title: string, message: string) => void;
  setPresetRawText: (text: string) => void;
  setCurrentTab: (tab: string) => void;
}

export default function WorkspaceHub({
  userId,
  userEmail,
  summaries,
  gainPoints,
  onLogActivity,
  onShowSystemToast,
  setPresetRawText,
  setCurrentTab
}: WorkspaceHubProps) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"drive" | "meet" | "tasks" | "gmail">("drive");

  // Google Drive states
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [newFileName, setNewFileName] = useState("");
  const [newFileContent, setNewFileContent] = useState("");
  const [uploadingCustom, setUploadingCustom] = useState(false);

  // Google Meet states
  const [meetLoading, setMeetLoading] = useState(false);
  const [localRooms, setLocalRooms] = useState<MeetSpace[]>([]);

  // Google Tasks states
  const [tasks, setTasks] = useState<GoogleTask[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskNotes, setNewTaskNotes] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);

  // Gmail states
  const [emails, setEmails] = useState<GmailMessage[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);

  // Check if we already have a cached token in memory/session
  useEffect(() => {
    const cachedToken = getCachedToken();
    if (cachedToken) {
      setToken(cachedToken);
    }
  }, []);

  // Fetch file list when token is available and sub-tab changes
  useEffect(() => {
    if (token) {
      if (activeSubTab === "drive") {
        fetchDriveFiles();
      } else if (activeSubTab === "tasks") {
        fetchTasks();
      } else if (activeSubTab === "gmail") {
        fetchEmails();
      }
    }
  }, [token, activeSubTab]);

  const handleConnect = async () => {
    setLoading(true);
    setErr(null);
    try {
      const result = await connectGoogleWorkspace();
      setToken(result.accessToken);
      onShowSystemToast("Workspace Activated", "Successfully linked Google Meet and Google Drive services!");
      gainPoints(40);
      await onLogActivity("workspace_auth", "Google Workspace Sync", "Authorized scopes for Google Drive and Google Meet integration");
    } catch (e: any) {
      setErr(e.message || "Failed to initialize Google Authentication popup flow.");
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    disconnectGoogleWorkspace();
    setToken(null);
    setDriveFiles([]);
    onShowSystemToast("Disconnected", "Workspace token revoked from session.");
  };

  const fetchDriveFiles = async () => {
    if (!token) return;
    setDriveLoading(true);
    setErr(null);
    try {
      const files = await listGoogleDriveFiles(token);
      setDriveFiles(files);
    } catch (e: any) {
      console.error(e);
      setErr("Failed to read Drive revision files. Check token expiration or permissions.");
    } finally {
      setDriveLoading(false);
    }
  };

  const handleImportFile = async (file: DriveFile) => {
    if (!token) return;
    setImportingId(file.id);
    try {
      const content = await fetchGoogleDriveFileContent(token, file.id, file.mimeType);
      setPresetRawText(content);
      onShowSystemToast("Notes Imported", `Successfully imported content of "${file.name}"!`);
      gainPoints(15);
      await onLogActivity("drive_import", file.name, `Imported document length: ${content.length} characters`);
      
      // Redirect to summarizer
      setCurrentTab("summarizer");
    } catch (e: any) {
      onShowSystemToast("Import Failed", "Could not fetch content of selected document.");
    } finally {
      setImportingId(null);
    }
  };

  const handleCreateCustomFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newFileName.trim() || !newFileContent.trim()) return;
    setUploadingCustom(true);
    try {
      const extension = newFileName.includes(".") ? "" : ".txt";
      const file = await uploadToGoogleDrive(token, `${newFileName}${extension}`, newFileContent);
      onShowSystemToast("Drive Upload Successful", `Created notes file "${file.name}" in Google Drive.`);
      setNewFileName("");
      setNewFileContent("");
      gainPoints(25);
      await onLogActivity("drive_upload", file.name, "Uploaded educational study note directly to Drive folder");
      fetchDriveFiles();
    } catch (e: any) {
      onShowSystemToast("Upload Failed", "Could not push document content to your Drive.");
    } finally {
      setUploadingCustom(false);
    }
  };

  const handleExportSummary = async (summary: StudySummary) => {
    if (!token) return;
    setExportingId(summary.id);
    try {
      // Prompt user confirmation to satisfy guidelines for mutations
      const confirmed = window.confirm(`Construct a high-quality study text document for "${summary.title}" inside your Google Drive account?`);
      if (!confirmed) return;

      const formattedBody = `=== STUDY REVISION SUMMARY: ${summary.title.toUpperCase()} ===
Created on StudySync platform: ${new Date(summary.createdAt).toLocaleDateString()}

--- KEY CONCEPT CARD SUMMARY ---
${summary.summaryText}

--- MASTER EXCELLENCE TAKEAWAYS ---
${summary.takeaways.map((task, idx) => `[${idx + 1}] ${task}`).join("\n")}

--- CORE TERMS & DEFINITIONS ---
${summary.keyConcepts.map(c => `- ${c.term}: ${c.definition}`).join("\n")}

--- RAW ORIGINAL TRANSLATION TEXT ---
${summary.rawText}
`;

      await uploadToGoogleDrive(token, `StudySync_Summary_${summary.title.replace(/\s+/g, "_")}.txt`, formattedBody);
      onShowSystemToast("Backup Created", `Saved study sheet "${summary.title}" securely in Google Drive`);
      gainPoints(30);
      await onLogActivity("drive_export", summary.title, "Saved revision summary card directly to workspace storage");
    } catch (e: any) {
      onShowSystemToast("Export Failed", "Could not synchronize file to your Google Account.");
    } finally {
      setExportingId(null);
    }
  };

  const handleLaunchMeet = async () => {
    if (!token) return;
    setMeetLoading(true);
    setErr(null);
    try {
      const space = await createGoogleMeetSpace(token);
      setLocalRooms(prev => [space, ...prev]);
      onShowSystemToast("Lounge Space Created", "Google Meet peer-review space initialized!");
      gainPoints(50);
      await onLogActivity("meet_creation", space.meetingCode, `Grounded Study Group Session: ${space.meetingUri}`);
    } catch (e: any) {
      console.error(e);
      setErr("Failed to initialize modern Google Meet space. Ensure the Meet API is enabled for client client tokens.");
    } finally {
      setMeetLoading(false);
    }
  };

  const fetchTasks = async () => {
    if (!token) return;
    setTasksLoading(true);
    setErr(null);
    try {
      const items = await listGoogleTasks(token);
      setTasks(items);
    } catch (e: any) {
      console.error(e);
      setErr("Failed to fetch Google Tasks. Ensure the Tasks API is enabled in your developer console.");
    } finally {
      setTasksLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newTaskTitle.trim()) return;
    setCreatingTask(true);
    try {
      const task = await createGoogleTask(token, newTaskTitle, newTaskNotes);
      onShowSystemToast("Task Created", `Successfully created task: "${task.title}" in your Google Tasks!`);
      gainPoints(20);
      await onLogActivity("tasks_create", task.title, `Created task: ${newTaskTitle}`);
      setNewTaskTitle("");
      setNewTaskNotes("");
      fetchTasks();
    } catch (e: any) {
      onShowSystemToast("Task Fails", "Could not create task in your Google Tasks account.");
    } finally {
      setCreatingTask(false);
    }
  };

  const handleToggleTaskStatus = async (task: GoogleTask) => {
    if (!token) return;
    const newStatus = task.status === "completed" ? "needsAction" : "completed";
    try {
      const confirmed = window.confirm(`Update task "${task.title}" to ${newStatus === "completed" ? "Completed" : "Active"}?`);
      if (!confirmed) return;

      await updateGoogleTaskStatus(token, task.id, newStatus);
      onShowSystemToast("Task Updated", `Successfully updated state of "${task.title}"!`);
      gainPoints(15);
      await onLogActivity("tasks_update", task.title, `Toggled status to ${newStatus}`);
      fetchTasks();
    } catch (e: any) {
      onShowSystemToast("Update Failed", "Could not synchronize task status update.");
    }
  };

  const fetchEmails = async () => {
    if (!token) return;
    setEmailsLoading(true);
    setErr(null);
    try {
      const messages = await listGmailEmails(token);
      setEmails(messages);
    } catch (e: any) {
      console.error(e);
      setErr("Failed to read Gmail messages header registry. Ensure the Gmail API is enabled for client auth.");
    } finally {
      setEmailsLoading(false);
    }
  };

  return (
    <div id="workspace-system-portal" className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Top Welcome Title Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white p-8 shadow-xl">
        <div className="absolute top-0 right-0 p-10 transform translate-x-12 -translate-y-8 opacity-10 pointer-events-none">
          <Cloud className="w-96 h-96" />
        </div>
        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-sm border border-white/20">
            <Sparkles className="h-3 w-3 text-amber-300 animate-pulse" />
            Google Workspace Integrated
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl text-white">
            Study Lounge & Revision Drive
          </h2>
          <p className="text-sm md:text-base text-blue-100 leading-relaxed">
            Unleash complete peer study workflow. Synchronize notes instantly with Google Drive folders and initialize real Google Meet conference spaces in seconds for healthy group learning sessions.
          </p>
        </div>
      </div>

      {!token ? (
        // Connection Portal Box
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md mx-auto text-center p-8 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-gray-200/50 dark:border-white/10 space-y-6"
        >
          <div className="inline-flex items-center justify-center p-4 bg-indigo-505/10 bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl">
            <FolderLock className="w-12 h-12" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Workspace Authentication</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed px-2">
              Sync your active study account with real external files. Empower StudySync to retrieve your research notes with permission from the app's users.
            </p>
          </div>

          {err && (
            <div id="workspace-err-box" className="text-left rounded-xl bg-rose-500/10 border border-rose-500/25 p-3.5 flex items-start gap-2.5 text-xs text-rose-500 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="leading-normal font-semibold">{err}</span>
            </div>
          )}

          <div className="pt-2">
            {/* GSIGoogle Auth Button */}
            <button 
              id="ws-auth-trigger"
              onClick={handleConnect}
              disabled={loading}
              className="gsi-material-button w-full flex items-center justify-center cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-transform duration-150"
            >
              <div className="gsi-material-button-state"></div>
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block" }}>
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    <path fill="none" d="M0 0h48v48H0z"></path>
                  </svg>
                </div>
                <span className="gsi-material-button-contents">Sign in with Google</span>
              </div>
            </button>
          </div>
        </motion.div>
      ) : (
        // Authorized Active Portal View
        <div className="space-y-6">
          {/* Active connection header details & log out */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <Cloud className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-xs text-gray-450 dark:text-gray-400 font-bold uppercase tracking-wider">Workspace Sync</p>
                <p className="text-sm font-bold text-gray-800 dark:text-gray-200">
                  Logged in as Google User
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-black uppercase text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded border border-emerald-500/10 tracking-widest">
                API Channels Live
              </span>
              <button 
                id="ws-disconnect-btn"
                onClick={handleDisconnect}
                className="flex items-center gap-1 text-xs text-rose-500 hover:text-white hover:bg-rose-600 border border-rose-500/20 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Revoke Credentials
              </button>
            </div>
          </div>

          {/* Quick SubTabs selector */}
          <div className="flex flex-wrap border-b border-gray-200/50 dark:border-white/10 gap-6">
            <button
              onClick={() => setActiveSubTab("drive")}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeSubTab === "drive"
                  ? "border-blue-500 text-blue-600 dark:text-white"
                  : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <HardDrive className="w-4 h-4" />
              Google Drive Docs
            </button>
            <button
              onClick={() => setActiveSubTab("meet")}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeSubTab === "meet"
                  ? "border-blue-500 text-blue-600 dark:text-white"
                  : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Video className="w-4 h-4" />
              Google Meet Lounge
            </button>
            <button
              onClick={() => setActiveSubTab("tasks")}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeSubTab === "tasks"
                  ? "border-blue-500 text-blue-600 dark:text-white"
                  : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <ListTodo className="w-4 h-4" />
              Google Tasks
            </button>
            <button
              onClick={() => setActiveSubTab("gmail")}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeSubTab === "gmail"
                  ? "border-blue-500 text-blue-600 dark:text-white"
                  : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Mail className="w-4 h-4" />
              Gmail Inbox
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeSubTab === "drive" && (
              <motion.div
                key="drive"
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 5 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6 align-start text-left"
              >
                {/* Drive file browser */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <FolderLock className="w-5 h-5 text-indigo-500" />
                      Browse Syllabus Files
                    </h3>
                    <button 
                      onClick={fetchDriveFiles} 
                      disabled={driveLoading}
                      className="text-xs text-blue-500 hover:underline cursor-pointer disabled:opacity-40"
                    >
                      {driveLoading ? "Re-syncing..." : "Reload From Drive"}
                    </button>
                  </div>

                  {driveLoading ? (
                    <div className="p-12 text-center bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-3">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent mx-auto"></div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">Fetching active document catalog...</p>
                    </div>
                  ) : driveFiles.length === 0 ? (
                    <div className="p-12 text-center bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-2">
                      <HardDrive className="w-8 h-8 text-gray-400 mx-auto" />
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">No text notes found on Drive</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                        To fetch files, make sure your Drive account contains text files (.txt, .json) or standard Google Doc formats.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl overflow-hidden divide-y divide-gray-25/50 dark:divide-white/5">
                      {driveFiles.map(file => (
                        <div key={file.id} className="flex items-center justify-between p-4 hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                          <div className="flex items-center gap-3 truncate">
                            <div className="h-9 w-9 rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="truncate">
                              <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">
                                {file.name}
                              </p>
                              <p className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                                {file.mimeType.replace("application/", "").replace("vnd.google-apps.", "")}
                              </p>
                            </div>
                          </div>

                          <button
                            id={`drive-import-${file.id}`}
                            onClick={() => handleImportFile(file)}
                            disabled={importingId === file.id}
                            className="flex items-center gap-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 font-semibold px-3 py-1.5 rounded-lg transition-transform duration-150 disabled:opacity-40 cursor-pointer"
                          >
                            {importingId === file.id ? (
                              <span className="h-3 w-3 animate-spin rounded-full border border-white border-t-transparent"></span>
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            Import Notes
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Create custom Workspace note file form */}
                  <form onSubmit={handleCreateCustomFile} className="bg-white dark:bg-slate-900 p-6 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-4">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-emerald-500" />
                      Create Custom Drive Syllabus Notes
                    </h4>
                    
                    <div className="space-y-3">
                      <input 
                        type="text"
                        placeholder="e.g. Physics_Kinematics_A1"
                        value={newFileName}
                        onChange={e => setNewFileName(e.target.value)}
                        className="w-full text-xs font-semibold p-2.5 rounded-lg border border-gray-205 bg-white/20 dark:border-white/10 text-gray-900 dark:text-white"
                        required
                      />
                      <textarea
                        rows={4}
                        placeholder="Write standard notes here to upload and centralize inside your secure storage..."
                        value={newFileContent}
                        onChange={e => setNewFileContent(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-gray-205 bg-white/20 dark:border-white/10 text-gray-900 dark:text-white"
                        required
                      ></textarea>
                    </div>

                    <button
                      id="custom-drive-upload-btn"
                      type="submit"
                      disabled={uploadingCustom}
                      className="w-full py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer rounded-lg flex items-center justify-center gap-2 transition-colors"
                    >
                      <UploadCloud className="w-4 h-4" />
                      {uploadingCustom ? "Uploading Notes..." : "Upload notes to Google Drive (+25 XP)"}
                    </button>
                  </form>
                </div>

                {/* Local sessions summary export panel */}
                <div className="space-y-4 text-left">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <UploadCloud className="w-5 h-5 text-emerald-500" />
                    Backup Local Summaries
                  </h3>

                  {summaries.length === 0 ? (
                    <div className="p-6 text-center bg-gray-50 dark:bg-slate-900/40 border border-dashed border-gray-300 dark:border-white/10 rounded-xl space-y-2">
                      <p className="text-xs text-gray-500 dark:text-gray-400 leading-normal">
                        Generate summaries inside the "Revision Summarizer" tab first to create backup documents onto Google Drive.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {summaries.map(sum => (
                        <div key={sum.id} className="p-4 bg-white dark:bg-slate-900 border border-gray-205/60 dark:border-white/10 rounded-xl space-y-3 shadow-xs">
                          <div>
                            <h4 className="text-xs font-bold text-gray-900 dark:text-white truncate">
                              {sum.title}
                            </h4>
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                              Created: {new Date(sum.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          
                          <button
                            id={`export-summary-${sum.id}`}
                            onClick={() => handleExportSummary(sum)}
                            disabled={exportingId === sum.id}
                            className="w-full text-center text-[11px] font-bold text-slate-800 bg-gray-100 hover:bg-gray-200 dark:text-white dark:bg-white/10 dark:hover:bg-white/15 px-3 py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {exportingId === sum.id ? (
                              <span className="h-3 w-3 animate-spin rounded-full border border-indigo-500 border-t-transparent mr-1"></span>
                            ) : (
                              <UploadCloud className="w-3.5 h-3.5 text-blue-500" />
                            )}
                            Backup to Google Drive (+30 XP)
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeSubTab === "meet" && (
              <motion.div
                key="meet"
                initial={{ opacity: 0, x: 5 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -5 }}
                className="max-w-2xl mx-auto space-y-6 align-start text-left"
              >
                {/* Instant Google Meet generator */}
                <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-2xl p-6 shadow-md space-y-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 transform translate-x-4 -translate-y-4 opacity-5 text-indigo-500 pointer-events-none">
                    <Video className="w-56 h-56" />
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20 shrink-0">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">Instant Study Lounge Room</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Spawn a dedicated study platform and collaborate on syllabus topics live with camera or screen share.
                      </p>
                    </div>
                  </div>

                  <hr className="border-gray-230/20 dark:border-white/10" />

                  {err && (
                    <div id="workspace-meet-err" className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3.5 flex items-start gap-2.5 text-xs text-rose-500 dark:text-rose-400">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span className="leading-normal font-semibold">{err}</span>
                    </div>
                  )}

                  <div className="flex flex-col gap-4">
                    <button
                      id="launch-meet-btn"
                      onClick={handleLaunchMeet}
                      disabled={meetLoading}
                      className="w-full py-3 hover:scale-[1.01] active:scale-[0.99] transition-transform text-white bg-gradient-to-r from-blue-500 to-indigo-600 font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow shadow-indigo-505/10"
                    >
                      {meetLoading ? (
                        <span className="h-4 w-4 animate-spin rounded-full border border-white border-t-transparent mr-1"></span>
                      ) : (
                        <Video className="w-4 h-4 fill-current text-white shrink-0" />
                      )}
                      Spawn Real Google Meet Room (+50 XP)
                    </button>
                    <p className="text-[10px] text-gray-450 dark:text-gray-500 text-center uppercase tracking-wide font-mono">
                      Calls standard meetings.space.created REST scopes on the core Meet API Channels
                    </p>
                  </div>
                </div>

                {/* List generated Meet rooms from the active session */}
                {localRooms.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-extrabold uppercase text-gray-450 dark:text-gray-400 tracking-wider">
                      Active Study Rooms Created This Session
                    </h4>
                    
                    <div className="space-y-3">
                      {localRooms.map((room, idx) => (
                        <div 
                          key={idx}
                          className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-extrabold font-mono text-xs border border-emerald-500/10">
                              {localRooms.length - idx}
                            </div>
                            <div className="text-left">
                              <p className="text-xs text-gray-400 dark:text-gray-500 font-mono">Meeting Code</p>
                              <p className="text-sm font-black text-blue-600 dark:text-blue-400 tracking-wide select-all">
                                {room.meetingCode}
                              </p>
                            </div>
                          </div>

                          <a 
                            href={room.meetingUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs text-white bg-indigo-600 hover:bg-indigo-700 font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                          >
                            Join Study Room
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeSubTab === "tasks" && (
              <motion.div
                key="tasks"
                initial={{ opacity: 0, x: 5 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -5 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6 align-start text-left"
              >
                {/* Create Task Form */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="bg-white dark:bg-slate-900 p-6 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-4 shadow-md">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Plus className="w-5 h-5 text-blue-500" />
                      Add Google Task
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Creates a task directly on your default Google Task list to stay organized.
                    </p>
                    
                    <form onSubmit={handleCreateTask} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-405 dark:text-gray-400 uppercase tracking-widest mb-1.5">Task Title *</label>
                        <input
                          type="text"
                          placeholder="e.g. Complete Superposition Worksheet"
                          value={newTaskTitle}
                          onChange={e => setNewTaskTitle(e.target.value)}
                          className="w-full text-xs font-semibold p-2.5 rounded-lg border border-gray-205 bg-white/20 dark:border-white/10 text-gray-900 dark:text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-405 dark:text-gray-400 uppercase tracking-widest mb-1.5">Notes (Optional)</label>
                        <textarea
                          rows={3}
                          placeholder="Details such as chapter links, goals, or peer group info..."
                          value={newTaskNotes}
                          onChange={e => setNewTaskNotes(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border border-gray-205 bg-white/20 dark:border-white/10 text-gray-900 dark:text-white"
                        ></textarea>
                      </div>
                      <button
                        type="submit"
                        disabled={creatingTask || !newTaskTitle.trim()}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-transform disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer border border-blue-500"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {creatingTask ? "Syncing Task..." : "Add to Google Tasks"}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Google Tasks List */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <ListTodo className="w-5 h-5 text-indigo-500" />
                      Active tasks from @default
                    </h3>
                    <button
                      onClick={fetchTasks}
                      disabled={tasksLoading}
                      className="text-xs text-blue-500 hover:underline flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${tasksLoading ? 'animate-spin' : ''}`} />
                      {tasksLoading ? "Refreshing..." : "Sync latest"}
                    </button>
                  </div>

                  {tasksLoading ? (
                    <div className="p-12 text-center bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-3">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent mx-auto"></div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">Syncing study reminders from Google Tasks...</p>
                    </div>
                  ) : tasks.length === 0 ? (
                    <div className="p-12 text-center bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-2">
                      <ListTodo className="w-8 h-8 text-gray-400 mx-auto" />
                      <p className="text-sm font-semibold text-gray-800 dark:text-white">All tasks complete!</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                        Your default task list is clean. Create a task on the left sidebar to add study reminders directly.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl overflow-hidden divide-y divide-gray-25/50 dark:divide-white/5">
                      {tasks.map(task => (
                        <div key={task.id} className="flex items-start justify-between p-4 hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <button
                              onClick={() => handleToggleTaskStatus(task)}
                              className="mt-0.5 shrink-0 focus:outline-none bg-transparent border-0"
                              title={task.status === "completed" ? "Mark incomplete" : "Mark as completed"}
                            >
                              <div className={`h-5 w-5 rounded border-2 flex items-center justify-center transition-colors cursor-pointer ${
                                task.status === "completed"
                                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-500"
                                  : "border-gray-300 dark:border-white/20 hover:border-blue-500 text-transparent"
                              }`}>
                                <Check className="w-3.5 h-3.5 stroke-[3px]" />
                              </div>
                            </button>
                            <div className="min-w-0 flex-1 text-left">
                              <p className={`text-sm font-semibold truncate ${
                                task.status === "completed"
                                  ? "text-gray-400 line-through font-medium text-gray-400/80"
                                  : "text-gray-800 dark:text-white"
                              }`}>
                                {task.title}
                              </p>
                              {task.notes && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 whitespace-pre-wrap break-words leading-relaxed font-normal">
                                  {task.notes}
                                </p>
                              )}
                              {task.due && (
                                <p className="text-[10px] text-indigo-500 font-mono mt-1">
                                  Due: {new Date(task.due).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeSubTab === "gmail" && (
              <motion.div
                key="gmail"
                initial={{ opacity: 0, x: 5 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -5 }}
                className="max-w-3xl mx-auto space-y-6 text-left"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center border border-orange-500/20 shrink-0">
                      <Inbox className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">Gmail Study Feed</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Synthesize, discuss, or study direct notifications, peer notes, and instructions from your inbox.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={fetchEmails}
                    disabled={emailsLoading}
                    className="text-xs text-blue-500 hover:underline flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${emailsLoading ? 'animate-spin' : ''}`} />
                    {emailsLoading ? "Refreshed recently" : "Check mail"}
                  </button>
                </div>

                {emailsLoading ? (
                  <div className="p-12 text-center bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-3">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent mx-auto"></div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">Retrieving academic correspondence...</p>
                  </div>
                ) : emails.length === 0 ? (
                  <div className="p-12 text-center bg-white dark:bg-slate-900 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-2">
                    <Inbox className="w-8 h-8 text-gray-400 mx-auto" />
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">Mailbox empty or unlinked</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                      Could not discover any messages, or Gmail permissions might need a quick retest.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {emails.map(email => (
                      <div 
                        key={email.id} 
                        className="bg-white dark:bg-slate-900 p-5 border border-gray-200/50 dark:border-white/10 rounded-xl space-y-3 hover:shadow-md transition-shadow"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-gray-100 dark:border-white/5 pb-2">
                          <div>
                            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 font-mono uppercase tracking-widest block mb-0.5">FROM</span>
                            <span className="text-xs font-bold text-gray-750 dark:text-gray-300 block truncate max-w-md">{email.from}</span>
                          </div>
                          {email.date && (
                            <span className="text-[10px] text-gray-450 dark:text-gray-500 font-mono mt-0.5 sm:mt-0 shrink-0">
                              {email.date}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h4 className="text-sm font-black text-gray-900 dark:text-white tracking-snug">{email.subject}</h4>
                          <p className="text-xs text-gray-650 dark:text-gray-400 leading-relaxed font-serif bg-slate-50/50 dark:bg-black/10 p-3 rounded-lg border border-dotted border-gray-150/80 dark:border-white/5 shadow-inner">
                            {email.snippet}...
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1.5">
                          <button
                            onClick={() => {
                              setPresetRawText(`Email Subject: ${email.subject}\nFrom: ${email.from}\nDate: ${email.date}\nContent Snippet:\n${email.snippet}`);
                              onShowSystemToast("Material Imported", "Email summary payload imported to the Study Summarizer.");
                              setCurrentTab("summarizer");
                            }}
                            className="text-[10px] font-black text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg transition-transform hover:scale-[1.01] cursor-pointer"
                          >
                            Summarize Email
                          </button>
                          
                          <button
                            onClick={() => {
                              setPresetRawText(`Hi Tutor! I received this academic email regarding: "${email.subject}". Can you explain the concepts or context mentioned here?\n\n"${email.snippet}"`);
                              onShowSystemToast("Discussing with Tutor", "Prompt prepared! Discussing this message with your Assistant.");
                              setCurrentTab("agent");
                            }}
                            className="text-[10px] font-bold text-blue-600 hover:text-white hover:bg-blue-600 border border-blue-600/30 dark:text-blue-300 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                          >
                            Discuss with Tutor
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
