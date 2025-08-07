import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import { apiService } from "@/services/api";
import { ChallengeSubmission } from "@shared/types";
import "@/utils/storageTest"; // Import storage debugging utilities

export interface SubmissionFormData {
  shortDescription: string;
  technologies: string;
  sourceCodeUrl: string;
  hostedAppUrl: string;
  solutionFile: File;
  supportingDocs: File[];
  videoFile?: File;
}

interface SubmissionContextType {
  submissions: ChallengeSubmission[];
  submitSolution: (
    challengeId: string,
    formData: SubmissionFormData,
  ) => Promise<boolean>;
  hasUserSubmitted: (username: string, challengeId: string) => boolean;
  getUserSubmission: (
    username: string,
    challengeId: string,
  ) => ChallengeSubmission | null;
  getSubmissionCount: (challengeId: string) => number;
  updateSubmissionStatus?: (
    username: string,
    challengeId: string,
    status: ChallengeSubmission["status"],
  ) => void;
  removeSubmission: (username: string, challengeId: string) => void;
  downloadFile: (fileUrl: string) => void;
  cleanupOldFiles: (daysToKeep?: number) => {
    removed: number;
    freedSpace: number;
  };
}

const SubmissionContext = createContext<SubmissionContextType | undefined>(
  undefined,
);

// Helper function to convert File to base64 string with size validation
const fileToBase64 = (
  file: File,
  isVideo: boolean = false,
): Promise<string> => {
  return new Promise((resolve, reject) => {
    // Realistic localStorage limits: 2MB for regular files, 8MB max for videos due to base64 overhead
    const MAX_STORAGE_SIZE = isVideo ? 8 * 1024 * 1024 : 2 * 1024 * 1024;

    // Format file size for user-friendly display
    const formatFileSize = (bytes: number): string => {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    };

    // Check if file would exceed realistic storage limits (accounting for 33% base64 overhead)
    const estimatedStorageSize = file.size * 1.33;
    if (estimatedStorageSize > MAX_STORAGE_SIZE) {
      const maxSizeLabel = isVideo ? "8MB" : "2MB";
      reject(
        new Error(
          `File "${file.name}" is too large for browser storage (${formatFileSize(file.size)}). Maximum size is ${maxSizeLabel}. Please use cloud storage links for larger files.`,
        ),
      );
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read file as base64"));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

// Emergency cleanup function
const emergencyCleanupFiles = () => {
  const keysToRemove: string[] = [];
  let totalSize = 0;

  // Find all file entries
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("challengeHub_file_")) {
      const data = localStorage.getItem(key);
      if (data) {
        totalSize += data.length;
        keysToRemove.push(key);
      }
    }
  }

  // Remove oldest files first (keep only the most recent 3)
  keysToRemove.sort();
  const toRemove = keysToRemove.slice(0, -3); // Keep last 3 files

  let removedSize = 0;
  toRemove.forEach((key) => {
    const data = localStorage.getItem(key);
    if (data) removedSize += data.length;
    localStorage.removeItem(key);
  });

  return { removed: toRemove.length, freedSpace: removedSize };
};

// Helper function to safely store data with quota error handling
const safeLocalStorageSet = (key: string, value: string): boolean => {
  try {
    // Check available space before attempting to store
    const storageInfo = getLocalStorageUsage();
    const valueSize = value.length;

    if (valueSize > storageInfo.available) {
      console.error("❌ File too large for available storage:", {
        fileSize: `${(valueSize / 1024 / 1024).toFixed(1)}MB`,
        available: `${(storageInfo.available / 1024 / 1024).toFixed(1)}MB`,
      });
      return false;
    }

    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    if (error instanceof Error && error.name === "QuotaExceededError") {
      console.error("❌ localStorage quota exceeded for key:", key);
      console.error(
        "Available storage space exhausted. Attempting emergency cleanup...",
      );

      // Attempt emergency cleanup and retry once
      try {
        const cleanupResult = emergencyCleanupFiles();
        if (cleanupResult.removed > 0) {
          console.log(
            `🧹 Emergency cleanup freed ${(cleanupResult.freedSpace / 1024 / 1024).toFixed(1)}MB`,
          );
          localStorage.setItem(key, value);
          return true;
        }
      } catch (retryError) {
        console.error("❌ Emergency cleanup failed:", retryError);
      }

      return false;
    }
    console.error("❌ localStorage error:", error);
    return false;
  }
};

// Helper function to get available localStorage space estimate
const getLocalStorageUsage = (): { used: number; available: number } => {
  let used = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      used += localStorage[key].length + key.length;
    }
  }

  // Rough estimate - actual limits vary by browser
  const estimated_limit = 5 * 1024 * 1024; // 5MB estimate
  return {
    used,
    available: Math.max(0, estimated_limit - used),
  };
};

// Mock initial submissions for testing
const INITIAL_SUBMISSIONS: ChallengeSubmission[] = [
  // Starting fresh - no submissions
];

interface SubmissionProviderProps {
  children: ReactNode;
}

export function SubmissionProvider({ children }: SubmissionProviderProps) {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<ChallengeSubmission[]>([]);

  // We'll use a ref to avoid circular dependency issues
  const updateAcceptanceStatusRef = useRef<
    | ((
        username: string,
        challengeId: string,
        newStatus: "Accepted" | "Submitted" | "Completed" | "Withdrawn",
      ) => void)
    | null
  >(null);

  // Listen for challenge deletion events to clean up submissions
  useEffect(() => {
    const handleChallengeDeleted = (event: CustomEvent) => {
      const { challengeId } = event.detail;
      console.log(`🧹 Cleaning up submissions for deleted challenge: ${challengeId}`);

      setSubmissions(prev => {
        const filtered = prev.filter(sub => sub.challengeId !== challengeId);
        localStorage.setItem('challengeHub_submissions', JSON.stringify(filtered));
        return filtered;
      });
    };

    window.addEventListener('challengeHub:challengeDeleted', handleChallengeDeleted as EventListener);
    return () => window.removeEventListener('challengeHub:challengeDeleted', handleChallengeDeleted as EventListener);
  }, []);

  // Load submissions from localStorage on mount and migrate old format
  useEffect(() => {
    const storedSubmissions = localStorage.getItem("challengeHub_submissions");
    if (storedSubmissions) {
      try {
        const loaded = JSON.parse(storedSubmissions);

        // Check if submissions have old ID format and need migration
        const needsMigration = loaded.some(
          (sub: ChallengeSubmission) =>
            sub.id && !sub.id.startsWith("sub") && sub.id.includes("-ch"),
        );

        if (needsMigration) {
          console.log(
            "🔄 Detected old submission format, clearing localStorage for re-sync",
          );
          localStorage.removeItem("challengeHub_submissions");
          setSubmissions(INITIAL_SUBMISSIONS);
        } else {
          setSubmissions(loaded);
          console.log(
            "✅ Loaded submissions from localStorage:",
            loaded.length,
            "records",
          );
          console.log("   Submissions details:", loaded);
        }
      } catch (error) {
        console.error("Error loading submissions:", error);
        setSubmissions(INITIAL_SUBMISSIONS);
      }
    } else {
      setSubmissions(INITIAL_SUBMISSIONS);
      console.log("📝 No existing submissions found, starting fresh");
    }
  }, []);

  // Fetch submissions from backend on mount
  useEffect(() => {
    const fetchBackendSubmissions = async () => {
      if (!user) return;

      try {
        console.log("🔄 Fetching submissions from backend...");
        const backendSubmissions = await apiService.getAllSubmissions();
        console.log(
          "✅ Backend submissions:",
          backendSubmissions.length,
          "records",
        );

        // Always use backend data as source of truth
        setSubmissions(backendSubmissions);

        // If we have submissions, save them to localStorage
        if (backendSubmissions.length > 0) {
          localStorage.setItem(
            "challengeHub_submissions",
            JSON.stringify(backendSubmissions),
          );
        }
      } catch (error) {
        console.warn("⚠️ Failed to fetch submissions from backend:", error);
        // If backend fails and we don't have any local submissions, clear localStorage
        const currentSubmissions = JSON.parse(
          localStorage.getItem("challengeHub_submissions") || "[]",
        );
        if (currentSubmissions.length === 0) {
          setSubmissions([]);
        }
      }
    };

    fetchBackendSubmissions();
  }, [user]);

  // Save submissions to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(
      "challengeHub_submissions",
      JSON.stringify(submissions),
    );
    console.log(
      "✅ Submissions saved to localStorage:",
      submissions.length,
      "records",
    );
  }, [submissions]);

  const submitSolution = async (
    challengeId: string,
    formData: SubmissionFormData,
  ): Promise<boolean> => {
    if (!user) return false;

    // Check if user has already submitted for this challenge
    if (hasUserSubmitted(user.username, challengeId)) {
      return false;
    }

    try {
      // Check available storage space first
      const storageInfo = getLocalStorageUsage();
      console.log("📊 localStorage usage:", {
        used: `${(storageInfo.used / 1024 / 1024).toFixed(1)}MB`,
        available: `${(storageInfo.available / 1024 / 1024).toFixed(1)}MB`,
      });

      // If storage is getting full (less than 1MB available), try cleanup
      if (storageInfo.available < 1024 * 1024) {
        // Less than 1MB
        console.log("⚠️ Storage space low, attempting cleanup...");
        const cleanupResult = cleanupOldFiles(3); // Keep files from last 3 days
        if (cleanupResult.removed > 0) {
          console.log(
            `🧹 Freed ${(cleanupResult.freedSpace / 1024 / 1024).toFixed(1)}MB by removing ${cleanupResult.removed} old files`,
          );
        } else {
          console.warn(
            "⚠️ No old files to clean up. Storage space is critically low.",
          );
        }
      }

      // Store the main solution file if provided
      let mainFileUrl = "";
      if (formData.solutionFile && formData.solutionFile.size > 0) {
        const timestamp = Date.now();
        const mainFileId = `${user.username}-${challengeId}-main-${timestamp}`;

        try {
          const base64Content = await fileToBase64(formData.solutionFile);
          const fileData = {
            id: mainFileId,
            content: base64Content,
            fileName: formData.solutionFile.name,
            fileSize: formData.solutionFile.size,
            mimeType: formData.solutionFile.type,
          };

          const success = safeLocalStorageSet(
            `challengeHub_file_${mainFileId}`,
            JSON.stringify(fileData),
          );
          if (success) {
            mainFileUrl = mainFileId;
            console.log(
              "✅ Stored main solution file:",
              formData.solutionFile.name,
            );
          } else {
            console.error(
              "❌ Failed to store main solution file due to storage quota",
            );
            // Try one more cleanup attempt
            const emergencyCleanup = cleanupOldFiles(1); // Keep only today's files
            if (emergencyCleanup.removed > 0) {
              console.log("🚨 Emergency cleanup freed some space, retrying...");
              const retrySuccess = safeLocalStorageSet(
                `challengeHub_file_${mainFileId}`,
                JSON.stringify(fileData),
              );
              if (retrySuccess) {
                mainFileUrl = mainFileId;
                console.log(
                  "✅ Stored main solution file after emergency cleanup:",
                  formData.solutionFile.name,
                );
              } else {
                throw new Error(
                  `Storage space exhausted. Cannot store "${formData.solutionFile.name}". Try uploading smaller files (max 5MB each) or delete old submissions.`,
                );
              }
            } else {
              throw new Error(
                `Storage space exhausted. Cannot store "${formData.solutionFile.name}". Try uploading smaller files (max 5MB each) or delete old submissions.`,
              );
            }
          }
        } catch (error) {
          console.error("Failed to store main solution file:", error);

          // Provide more helpful error messages for common issues
          if (error instanceof Error) {
            if (error.message.includes("too large")) {
              // File size error - suggest alternatives
              const fileSize = (
                formData.solutionFile.size /
                1024 /
                1024
              ).toFixed(1);
              throw new Error(
                `File "${formData.solutionFile.name}" (${fileSize}MB) exceeds the 5MB limit.\n\nSuggestions:\n• Compress your file using zip/rar\n• Upload to Google Drive/Dropbox and share the link\n• Split large files into smaller parts\n• Use images instead of videos for documentation`,
              );
            }
          }

          throw error; // Re-throw other errors as-is
        }
      }

      // Call the backend API to submit the solution
      const submissionRequest = {
        challengeId,
        shortDescription: formData.shortDescription,
        technologies: formData.technologies,
        sourceCodeUrl: formData.sourceCodeUrl,
        hostedAppUrl: formData.hostedAppUrl,
        fileName: formData.solutionFile.name,
        fileSize: formData.solutionFile.size,
      };

      // Use the real API service to submit
      const backendSubmission =
        await apiService.submitSolution(submissionRequest);

      // Handle video file - use alternative storage strategy for large files
      let videoFileData = undefined;
      if (formData.videoFile && formData.videoFile.size > 0) {
        const videoSizeMB = formData.videoFile.size / 1024 / 1024;

        // For files larger than 8MB, don't store in localStorage - provide guidance instead
        if (videoSizeMB > 8) {
          console.warn(
            `⚠️ Video file too large for storage (${videoSizeMB.toFixed(1)}MB). Recommending cloud storage.`,
          );

          // Create a placeholder video entry with instructions
          videoFileData = {
            fileUrl: "too-large",
            fileName: formData.videoFile.name,
            fileSize: formData.videoFile.size,
            mimeType: formData.videoFile.type,
            isPlaceholder: true,
            recommendedAction:
              "Please upload this video to YouTube, Vimeo, or Google Drive and share the link in your solution description.",
          };

          console.log(
            "📝 Created placeholder for large video file:",
            formData.videoFile.name,
          );
        } else {
          // Try to store smaller video files
          const timestamp = Date.now();
          const videoFileId = `${user.username}-${challengeId}-video-${timestamp}`;

          try {
            const base64Content = await fileToBase64(formData.videoFile, true);
            const fileData = {
              id: videoFileId,
              content: base64Content,
              fileName: formData.videoFile.name,
              fileSize: formData.videoFile.size,
              mimeType: formData.videoFile.type,
            };

            const success = safeLocalStorageSet(
              `challengeHub_file_${videoFileId}`,
              JSON.stringify(fileData),
            );
            if (success) {
              videoFileData = {
                fileUrl: videoFileId,
                fileName: formData.videoFile.name,
                fileSize: formData.videoFile.size,
                mimeType: formData.videoFile.type,
              };
              console.log("✅ Stored video file:", formData.videoFile.name);
            } else {
              console.warn(
                "⚠️ Could not store video file due to storage limits",
              );
              // Create placeholder instead of failing
              videoFileData = {
                fileUrl: "storage-failed",
                fileName: formData.videoFile.name,
                fileSize: formData.videoFile.size,
                mimeType: formData.videoFile.type,
                isPlaceholder: true,
                recommendedAction:
                  "Storage quota exceeded. Please upload to cloud storage and share the link.",
              };
            }
          } catch (error) {
            console.error("Failed to process video file:", error);
            // Create error placeholder
            videoFileData = {
              fileUrl: "processing-failed",
              fileName: formData.videoFile.name,
              fileSize: formData.videoFile.size,
              mimeType: formData.videoFile.type,
              isPlaceholder: true,
              recommendedAction: `Processing failed: ${error instanceof Error ? error.message : "Unknown error"}`,
            };
          }
        }
      }

      // Process supporting documents with actual file storage
      const timestamp = Date.now();
      const supportingDocs = [];

      for (let index = 0; index < formData.supportingDocs.length; index++) {
        const file = formData.supportingDocs[index];
        const fileId = `${user.username}-${challengeId}-${timestamp}-${index}`;

        try {
          const base64Content = await fileToBase64(file, false);
          const fileData = {
            id: fileId,
            content: base64Content,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
          };

          // Store in localStorage with quota safety
          const success = safeLocalStorageSet(
            `challengeHub_file_${fileId}`,
            JSON.stringify(fileData),
          );
          if (success) {
            console.log(
              "�� Stored supporting file:",
              file.name,
              "Size:",
              file.size,
              "bytes",
            );
            supportingDocs.push({
              fileUrl: fileId,
              fileName: file.name,
              fileSize: file.size,
            });
          } else {
            console.error(
              "❌ Failed to store supporting file due to storage quota:",
              file.name,
            );
            // Add error file entry but continue with others
            supportingDocs.push({
              fileUrl: `error-${fileId}`,
              fileName: `⚠️ ${file.name} (Storage Full)`,
              fileSize: file.size,
            });
          }
        } catch (error) {
          console.error("Failed to store supporting file:", file.name, error);
          supportingDocs.push({
            fileUrl: `error-${fileId}`,
            fileName: `❌ ${file.name} (Error: ${error instanceof Error ? error.message : "Unknown"})`,
            fileSize: file.size,
          });
        }
      }

      // Create the frontend submission object using the backend ID
      const newSubmission: ChallengeSubmission = {
        ...backendSubmission,
        fileUrl: mainFileUrl || backendSubmission.fileUrl, // Use stored file ID or fallback to backend URL
        supportingDocs: supportingDocs.length > 0 ? supportingDocs : undefined,
        videoFile: videoFileData,
      };

      setSubmissions((prev) => {
        const updated = [...prev, newSubmission];
        console.log("�� Submission stored:", newSubmission);
        return updated;
      });
      return true;
    } catch (error) {
      console.error("Error submitting solution:", error);
      return false;
    }
  };

  const hasUserSubmitted = (username: string, challengeId: string): boolean => {
    return submissions.some(
      (submission) =>
        submission.username === username &&
        submission.challengeId === challengeId &&
        submission.submitted,
    );
  };

  const getUserSubmission = (
    username: string,
    challengeId: string,
  ): ChallengeSubmission | null => {
    return (
      submissions.find(
        (submission) =>
          submission.username === username &&
          submission.challengeId === challengeId &&
          submission.submitted,
      ) || null
    );
  };

  const getSubmissionCount = (challengeId: string): number => {
    return submissions.filter(
      (submission) =>
        submission.challengeId === challengeId && submission.submitted,
    ).length;
  };

  const updateSubmissionStatus = (
    username: string,
    challengeId: string,
    status: ChallengeSubmission["status"],
  ) => {
    setSubmissions((prev) => {
      const updated = prev.map((submission) =>
        submission.username === username &&
        submission.challengeId === challengeId
          ? { ...submission, status }
          : submission,
      );
      console.log("✅ Submission status updated:", {
        username,
        challengeId,
        status,
      });
      return updated;
    });
  };

  const removeSubmission = (username: string, challengeId: string) => {
    setSubmissions((prev) => {
      const updated = prev.filter(
        (submission) =>
          !(
            submission.username === username &&
            submission.challengeId === challengeId
          ),
      );
      console.log("✅ Submission removed for withdrawn challenge:", {
        username,
        challengeId,
      });
      return updated;
    });
  };

  const downloadFile = (fileUrl: string) => {
    try {
      // Handle different types of file URLs

      // 1. Check if it's a localStorage-based file
      const fileData = localStorage.getItem(`challengeHub_file_${fileUrl}`);
      if (fileData) {
        const { content, fileName, mimeType } = JSON.parse(fileData);

        // Create download link using base64 data
        const link = document.createElement("a");
        link.href = content; // base64 data URL
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        console.log("✅ Downloaded file from localStorage:", fileName);
        return;
      }

      // 2. Handle mock URLs (e.g., /mock/submissions/...)
      if (fileUrl.startsWith("/mock/")) {
        // For mock files, create a simple text file with the URL info
        const mockContent = `This is a mock file reference.\n\nOriginal URL: ${fileUrl}\n\nIn a real application, this would download the actual file from the server.`;
        const blob = new Blob([mockContent], { type: "text/plain" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = fileUrl.split("/").pop() || "mock-file.txt";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the object URL
        URL.revokeObjectURL(url);

        console.log("✅ Downloaded mock file:", fileUrl);
        return;
      }

      // 3. Handle direct HTTP(S) URLs
      if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
        // For direct URLs, open in new tab or trigger download
        const link = document.createElement("a");
        link.href = fileUrl;
        link.target = "_blank";
        link.download = ""; // Let browser decide
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        console.log("✅ Opened/downloaded file from URL:", fileUrl);
        return;
      }

      // 4. Handle relative URLs or other formats
      console.warn("⚠️ Unknown file URL format:", fileUrl);

      // Try to download anyway by creating a link
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = fileUrl.split("/").pop() || "download";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log("✅ Attempted download of unknown URL format:", fileUrl);
    } catch (error) {
      console.error("Failed to download file:", error);

      // Show user-friendly error message
      alert(
        `Failed to download file: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const cleanupOldFiles = (daysToKeep: number = 7) => {
    try {
      const cutoffTime = Date.now() - daysToKeep * 24 * 60 * 60 * 1000;
      const keysToRemove: string[] = [];
      let totalSize = 0;

      // Find old file entries
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("challengeHub_file_")) {
          try {
            const data = localStorage.getItem(key);
            if (data) {
              totalSize += data.length;
              // Extract timestamp from file ID pattern
              const match = key.match(/-(\d+)-/);
              if (match) {
                const timestamp = parseInt(match[1]);
                if (timestamp < cutoffTime) {
                  keysToRemove.push(key);
                }
              }
            }
          } catch (error) {
            // If we can't parse, consider it for removal
            keysToRemove.push(key);
          }
        }
      }

      // Remove old files
      let removedSize = 0;
      keysToRemove.forEach((key) => {
        const data = localStorage.getItem(key);
        if (data) removedSize += data.length;
        localStorage.removeItem(key);
      });

      console.log(
        `🧹 Cleaned up ${keysToRemove.length} old files, freed ${(removedSize / 1024 / 1024).toFixed(1)}MB`,
      );
      console.log(
        `📊 Total file storage: ${(totalSize / 1024 / 1024).toFixed(1)}MB`,
      );

      return { removed: keysToRemove.length, freedSpace: removedSize };
    } catch (error) {
      console.error("Error during file cleanup:", error);
      return { removed: 0, freedSpace: 0 };
    }
  };

  const value: SubmissionContextType = {
    submissions,
    submitSolution,
    hasUserSubmitted,
    getUserSubmission,
    getSubmissionCount,
    updateSubmissionStatus,
    removeSubmission,
    downloadFile,
    cleanupOldFiles,
  };

  return (
    <SubmissionContext.Provider value={value}>
      {children}
    </SubmissionContext.Provider>
  );
}

export function useSubmission() {
  const context = useContext(SubmissionContext);
  if (context === undefined) {
    throw new Error("useSubmission must be used within a SubmissionProvider");
  }
  return context;
}

// Add storage management utilities to window for debugging
if (typeof window !== "undefined") {
  (window as any).storageUtils = {
    checkUsage: () => {
      const usage = getLocalStorageUsage();
      console.log("📊 Storage Usage:", {
        used: `${(usage.used / 1024 / 1024).toFixed(2)}MB`,
        available: `${(usage.available / 1024 / 1024).toFixed(2)}MB`,
        usedPercentage: `${((usage.used / (usage.used + usage.available)) * 100).toFixed(1)}%`,
      });
      return usage;
    },

    listFiles: () => {
      const files = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("challengeHub_file_")) {
          const data = localStorage.getItem(key);
          if (data) {
            try {
              const fileInfo = JSON.parse(data);
              files.push({
                key,
                fileName: fileInfo.fileName,
                size: `${(data.length / 1024).toFixed(1)}KB`,
                mimeType: fileInfo.mimeType,
              });
            } catch (e) {
              files.push({ key, error: "Invalid data" });
            }
          }
        }
      }
      console.table(files);
      return files;
    },

    emergencyCleanup: () => {
      console.log("🚨 Performing emergency cleanup...");
      let removed = 0;
      let freedSize = 0;

      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key.startsWith("challengeHub_file_")) {
          const data = localStorage.getItem(key);
          if (data) {
            freedSize += data.length;
            localStorage.removeItem(key);
            removed++;
          }
        }
      }

      console.log(
        `🧹 Emergency cleanup complete: ${removed} files removed, ${(freedSize / 1024 / 1024).toFixed(1)}MB freed`,
      );
      return { removed, freedSize };
    },
  };

  console.log(
    "💡 Storage utilities available: window.storageUtils.checkUsage(), .listFiles(), .emergencyCleanup()",
  );
}
