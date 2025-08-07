import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  ExternalLink,
  Code,
  Globe,
  FileText,
  Calendar,
  User,
  Download,
  Video,
} from "lucide-react";
import { Challenge, ChallengeSubmission } from "@shared/types";
import { useSubmission } from "@/contexts/SubmissionContext";
import VideoPlayer from "@/components/VideoPlayer";

interface SubmissionOnlyDetailsDialogProps {
  challenge?: Challenge;
  submission?: ChallengeSubmission;
  submissionDetails?: any; // For backward compatibility with existing usage
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SubmissionOnlyDetailsDialog({
  challenge,
  submission,
  submissionDetails: passedSubmissionDetails,
  isOpen,
  onOpenChange,
}: SubmissionOnlyDetailsDialogProps) {
  const { downloadFile } = useSubmission();

  // Helper function to get video URL from localStorage
  const getVideoUrl = (fileId: string): string | null => {
    try {
      const fileData = localStorage.getItem(`challengeHub_file_${fileId}`);
      if (fileData) {
        const { content } = JSON.parse(fileData);
        return content; // base64 data URL
      }
    } catch (error) {
      console.error("Error retrieving video file:", error);
    }
    return null;
  };

  // Determine the source of submission details
  let submissionDetails: any = null;

  if (passedSubmissionDetails) {
    // Use passed submission details (for backward compatibility)
    submissionDetails = passedSubmissionDetails;
  } else if (challenge?.submissionDetails) {
    // Use challenge submission details
    submissionDetails = challenge.submissionDetails;
  } else if (submission) {
    // Create submission details from ChallengeSubmission object
    const files = [];

    // Add main solution file if it exists and has a stored file ID
    if (
      submission.fileUrl &&
      !submission.fileUrl.startsWith("/mock/") &&
      !submission.fileUrl.startsWith("http")
    ) {
      files.push({ fileName: submission.fileName, fileId: submission.fileUrl });
    }

    // Add supporting documents
    if (submission.supportingDocs) {
      files.push(
        ...submission.supportingDocs.map((doc) => ({
          fileName: doc.fileName,
          fileId: doc.fileUrl,
        })),
      );
    }

    // Add main solution file if it exists
    if (submission.fileName && submission.fileUrl) {
      files.push({
        fileName: submission.fileName,
        fileId: submission.fileUrl,
        isTextContent: false,
      });
    }

    // Also check for text content
    if (submission.solutionText && submission.fileName) {
      files.push({
        fileName: submission.fileName,
        fileId: submission.fileUrl || `text-content-${submission.id}`,
        isTextContent: true,
        content: submission.solutionText,
      });
    }

    submissionDetails = {
      description:
        submission.shortDescription ||
        submission.solutionText ||
        "No description provided",
      techStack: submission.technologies || "",
      sourceCodeUrl: submission.sourceCodeUrl || "",
      hostedAppUrl: submission.hostedAppUrl || "",
      additionalNotes: "", // Not available in ChallengeSubmission type
      files,
      videoFile: submission.videoFile,
    };
  }

  if (!submissionDetails) {
    return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>No Submission Details</DialogTitle>
            <DialogDescription>
              No submission details found for this challenge.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Submission Details
          </DialogTitle>
          <DialogDescription>
            Review the submitted solution details and deliverables
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Submission Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center text-sm text-gray-600">
              <Calendar className="w-4 h-4 mr-2" />
              <span>
                Submitted:{" "}
                {submission?.submittedAt ||
                  challenge?.submittedAt ||
                  new Date().toLocaleDateString()}
              </span>
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <User className="w-4 h-4 mr-2" />
              <span>
                Submitted by:{" "}
                {submission?.username ||
                  (Array.isArray(challenge?.acceptedBy)
                    ? challenge.acceptedBy.join(", ")
                    : challenge?.acceptedBy) ||
                  "Unknown User"}
              </span>
            </div>
          </div>

          {/* Solution Description */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Solution Description</h3>
            <div className="p-4 border rounded-lg bg-white">
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                {submissionDetails.description}
              </p>
            </div>
          </div>

          {/* Technologies Used */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Technologies Used</h3>
            <div className="flex flex-wrap gap-2">
              {(() => {
                // Handle both string and array formats for backward compatibility
                const techs = Array.isArray(submissionDetails.techStack)
                  ? submissionDetails.techStack
                  : submissionDetails.techStack
                      .split(",")
                      .map((tech) => tech.trim())
                      .filter((tech) => tech);

                return techs.map((tech) => (
                  <Badge key={tech} variant="outline" className="text-sm">
                    {tech}
                  </Badge>
                ));
              })()}
            </div>
          </div>

          {/* Links Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Source Code */}
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Code className="w-5 h-5" />
                Source Code
              </h3>
              <div className="p-4 border rounded-lg">
                <a
                  href={submissionDetails.sourceCodeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm"
                >
                  <ExternalLink className="w-4 h-4" />
                  {submissionDetails.sourceCodeUrl}
                </a>
              </div>
            </div>

            {/* Hosted Application */}
            {submissionDetails.hostedAppUrl && (
              <div>
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  Live Demo
                </h3>
                <div className="p-4 border rounded-lg">
                  <a
                    href={submissionDetails.hostedAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {submissionDetails.hostedAppUrl}
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Additional Notes */}
          {submissionDetails.additionalNotes && (
            <div>
              <h3 className="text-lg font-semibold mb-3">Additional Notes</h3>
              <div className="p-4 border rounded-lg bg-gray-50">
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {submissionDetails.additionalNotes}
                </p>
              </div>
            </div>
          )}

          {/* Demo Video */}
          {(submission?.videoFile || submissionDetails?.videoFile) && (
            <div>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Video className="w-5 h-5" />
                Demo Video
              </h3>
              <VideoPlayer
                videoUrl={
                  getVideoUrl(
                    (submission?.videoFile || submissionDetails?.videoFile)
                      ?.fileUrl,
                  ) ||
                  (submission?.videoFile || submissionDetails?.videoFile)
                    ?.fileUrl ||
                  ""
                }
                fileName={
                  (submission?.videoFile || submissionDetails?.videoFile)
                    ?.fileName || "demo-video"
                }
                showDownloadButton={
                  !(submission?.videoFile || submissionDetails?.videoFile)
                    ?.isPlaceholder
                }
                onDownload={() =>
                  downloadFile(
                    (submission?.videoFile || submissionDetails?.videoFile)!
                      .fileUrl,
                  )
                }
                className="mb-6"
                isPlaceholder={
                  (submission?.videoFile || submissionDetails?.videoFile)
                    ?.isPlaceholder
                }
                recommendedAction={
                  (submission?.videoFile || submissionDetails?.videoFile)
                    ?.recommendedAction
                }
                fileSize={
                  (submission?.videoFile || submissionDetails?.videoFile)
                    ?.fileSize
                }
              />
            </div>
          )}

          {/* Uploaded Files */}
          {submissionDetails.files && submissionDetails.files.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold mb-3">Uploaded Files</h3>
              <div className="space-y-2">
                {submissionDetails.files.map((file, index) => {
                  // Handle both old format (string) and new format (object)
                  const fileName =
                    typeof file === "string" ? file : file.fileName;
                  const fileId = typeof file === "object" ? file.fileId : file;
                  const isTextContent =
                    typeof file === "object" ? file.isTextContent : false;

                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center">
                        <FileText className="w-4 h-4 text-gray-400 mr-3" />
                        <div>
                          <span className="text-sm font-medium">
                            {fileName}
                          </span>
                          {isTextContent && (
                            <div className="text-xs text-gray-500">
                              Text content
                            </div>
                          )}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => downloadFile(fileId)}
                        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        {isTextContent ? "View" : "Download"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : submission &&
            (submission.fileName ||
              submission.fileUrl ||
              submission.supportingDocs?.length) ? (
            // Show individual files when submissionDetails.files is empty but submission has file data
            <div>
              <h3 className="text-lg font-semibold mb-3">Uploaded Files</h3>
              <div className="space-y-2">
                {/* Main solution file */}
                {submission.fileName && submission.fileUrl && (
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center">
                      <FileText className="w-4 h-4 text-gray-400 mr-3" />
                      <div>
                        <span className="text-sm font-medium">
                          {submission.fileName}
                        </span>
                        <div className="text-xs text-gray-500">
                          Main solution file
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => downloadFile(submission.fileUrl)}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Download
                    </Button>
                  </div>
                )}

                {/* Supporting documents */}
                {submission.supportingDocs?.map((doc, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center">
                      <FileText className="w-4 h-4 text-gray-400 mr-3" />
                      <div>
                        <span className="text-sm font-medium">
                          {doc.fileName}
                        </span>
                        <div className="text-xs text-gray-500">
                          Supporting document
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => downloadFile(doc.fileUrl)}
                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            // Show debug info only when genuinely no files are found
            <div className="text-center py-8">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Files Attached
              </h3>
              <p className="text-sm text-gray-600">
                No files were uploaded with this submission.
              </p>
            </div>
          )}

          <Separator />

          {/* Actions */}
          <div className="flex justify-end">
            <Button onClick={() => onOpenChange(false)} variant="outline">
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
