import { auth } from "../firebase";
import { GoogleAuthProvider, signInWithPopup, User } from "firebase/auth";

let cachedAccessToken: string | null = null;
let cachedWorkspaceUser: User | null = null;

// Initialize Google Workspace scopes
const provider = new GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/meetings.space.created");
provider.addScope("https://www.googleapis.com/auth/drive.file");
provider.addScope("https://www.googleapis.com/auth/tasks");
provider.addScope("https://www.googleapis.com/auth/gmail.readonly");

export const connectGoogleWorkspace = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to extract Google Workspace OAuth access token.");
    }
    cachedAccessToken = credential.accessToken;
    cachedWorkspaceUser = result.user;
    
    // Store in session storage / memory for persistent active reload
    sessionStorage.setItem("google_ws_token", credential.accessToken);
    return { user: result.user, accessToken: credential.accessToken };
  } catch (error) {
    console.error("Google Auth Workspace error:", error);
    throw error;
  }
};

export const disconnectGoogleWorkspace = () => {
  cachedAccessToken = null;
  cachedWorkspaceUser = null;
  sessionStorage.removeItem("google_ws_token");
};

export const getCachedToken = (): string | null => {
  if (cachedAccessToken) return cachedAccessToken;
  return sessionStorage.getItem("google_ws_token");
};

/**
 * Google Drive API Operations
 */
export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
}

export const listGoogleDriveFiles = async (accessToken: string): Promise<DriveFile[]> => {
  try {
    // List text files and Google Docs owned / created by app
    const q = encodeURIComponent("mimeType = 'text/plain' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/json'");
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,createdTime)&pageSize=15`;
    
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Drive list error: ${res.status} - ${errorText}`);
    }

    const data = await res.json();
    return data.files || [];
  } catch (err) {
    console.error("Failed listing Google Drive files:", err);
    throw err;
  }
};

export const fetchGoogleDriveFileContent = async (
  accessToken: string,
  fileId: string,
  mimeType: string
): Promise<string> => {
  try {
    let url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
    if (mimeType === "application/vnd.google-apps.document") {
      // Export Google Docs to plain text
      url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/plain`;
    } else {
      // Direct media content for plain standard files
      url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
    }

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!res.ok) {
      throw new Error(`Drive fetch error: ${res.status}`);
    }

    return await res.text();
  } catch (err) {
    console.error("Failed fetching Google Drive document body:", err);
    throw err;
  }
};

export const uploadToGoogleDrive = async (
  accessToken: string,
  filename: string,
  content: string,
  mimeType: string = "text/plain"
): Promise<DriveFile> => {
  try {
    const metadata = {
      name: filename,
      mimeType: mimeType === "application/json" ? "application/json" : "text/plain",
    };

    const file = new Blob([content], { type: metadata.mimeType });
    const formData = new FormData();
    formData.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    formData.append("file", file);

    const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Drive upload failed: ${res.status} - ${errorText}`);
    }

    return await res.json();
  } catch (err) {
    console.error("Failed uploading file to Google Drive:", err);
    throw err;
  }
};

/**
 * Google Meet API Operations (v2 Spaces)
 */
export interface MeetSpace {
  name: string;
  meetingUri: string;
  meetingCode: string;
}

export const createGoogleMeetSpace = async (accessToken: string): Promise<MeetSpace> => {
  try {
    const res = await fetch("https://meet.googleapis.com/v2/spaces", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Meet creation failure: ${res.status} - ${errorText}`);
    }

    const data = await res.json();
    return {
      name: data.name,
      meetingUri: data.meetingUri,
      meetingCode: data.meetingCode,
    };
  } catch (err) {
    console.error("Failed creating Google Meet room space:", err);
    throw err;
  }
};

/**
 * Google Tasks API Operations
 */
export interface GoogleTask {
  id: string;
  title: string;
  notes?: string;
  status: string; // 'needsAction' or 'completed'
  due?: string;
}

export const listGoogleTasks = async (accessToken: string): Promise<GoogleTask[]> => {
  try {
    const res = await fetch("https://tasks.googleapis.com/v1/lists/@default/tasks?maxResults=15", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Tasks list error: ${res.status} - ${errorText}`);
    }
    const data = await res.json();
    return data.items || [];
  } catch (err) {
    console.error("Failed listing Google Tasks:", err);
    throw err;
  }
};

export const createGoogleTask = async (
  accessToken: string,
  title: string,
  notes?: string
): Promise<GoogleTask> => {
  try {
    const res = await fetch("https://tasks.googleapis.com/v1/lists/@default/tasks", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title,
        notes,
      }),
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Failed to create task: ${res.status} - ${errorText}`);
    }
    return await res.json();
  } catch (err) {
    console.error("Failed creating Google Task:", err);
    throw err;
  }
};

export const updateGoogleTaskStatus = async (
  accessToken: string,
  taskId: string,
  status: "needsAction" | "completed"
): Promise<GoogleTask> => {
  try {
    const res = await fetch(`https://tasks.googleapis.com/v1/lists/@default/tasks/${taskId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        status,
      }),
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Failed to update task status: ${res.status} - ${errorText}`);
    }
    return await res.json();
  } catch (err) {
    console.error("Failed updating Google Task status:", err);
    throw err;
  }
};

/**
 * Gmail API Operations
 */
export interface GmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  subject?: string;
  from?: string;
  date?: string;
}

export const listGmailEmails = async (accessToken: string): Promise<GmailMessage[]> => {
  try {
    const res = await fetch("https://gmail.googleapis.com/v1/users/me/messages?maxResults=8", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Gmail list error: ${res.status} - ${errorText}`);
    }
    const data = await res.json();
    const messages = data.messages || [];
    
    const detailedMessages = await Promise.all(
      messages.slice(0, 5).map(async (msg: any) => {
        try {
          const detailRes = await fetch(`https://gmail.googleapis.com/v1/users/me/messages/${msg.id}`, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          });
          if (!detailRes.ok) return null;
          const detail = await detailRes.json();
          const headers = detail.payload?.headers || [];
          const subject = headers.find((h: any) => h.name.toLowerCase() === "subject")?.value || "No Subject";
          const from = headers.find((h: any) => h.name.toLowerCase() === "from")?.value || "Unknown Sender";
          const date = headers.find((h: any) => h.name.toLowerCase() === "date")?.value || "";
          
          return {
            id: msg.id,
            threadId: msg.threadId,
            snippet: detail.snippet || "",
            subject,
            from,
            date,
          };
        } catch (e) {
          console.error("Error fetching message detail for id", msg.id, e);
          return null;
        }
      })
    );
    
    return detailedMessages.filter((m): m is GmailMessage => m !== null);
  } catch (err) {
    console.error("Failed listing Gmail emails:", err);
    throw err;
  }
};
