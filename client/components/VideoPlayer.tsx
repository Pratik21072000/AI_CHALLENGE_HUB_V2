import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Download,
  AlertTriangle,
  Loader2,
} from "lucide-react";

interface VideoPlayerProps {
  videoUrl: string;
  fileName: string;
  poster?: string;
  className?: string;
  showDownloadButton?: boolean;
  onDownload?: () => void;
  isPlaceholder?: boolean;
  recommendedAction?: string;
  fileSize?: number;
}

export default function VideoPlayer({
  videoUrl,
  fileName,
  poster,
  className = "",
  showDownloadButton = true,
  onDownload,
  isPlaceholder = false,
  recommendedAction,
  fileSize,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    const handleError = () => {
      setHasError(true);
      setIsLoading(false);
      setErrorMessage(
        "Unable to load video. The file may be corrupted or in an unsupported format.",
      );
    };

    const handleLoadStart = () => {
      setIsLoading(true);
      setHasError(false);
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("error", handleError);
    video.addEventListener("loadstart", handleLoadStart);

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("error", handleError);
      video.removeEventListener("loadstart", handleLoadStart);
    };
  }, [videoUrl]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch((error) => {
        console.error("Error playing video:", error);
        setHasError(true);
        setErrorMessage(
          "Unable to play video. Please try downloading the file.",
        );
      });
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newVolume = parseFloat(e.target.value);
    video.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newTime = parseFloat(e.target.value);
    video.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const toggleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;

    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      video.requestFullscreen().catch((error) => {
        console.error("Error entering fullscreen:", error);
      });
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
    }
  };

  // Handle placeholder videos (files too large or failed to store)
  if (
    isPlaceholder ||
    videoUrl === "too-large" ||
    videoUrl === "storage-failed" ||
    videoUrl === "processing-failed"
  ) {
    return (
      <Card className={`w-full ${className}`}>
        <CardContent className="p-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <AlertTriangle className="w-12 h-12 text-blue-500" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Video File Too Large
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                {recommendedAction ||
                  "This video file could not be stored due to size limitations."}
              </p>
              <p className="text-xs text-gray-500 mb-4">
                File: {fileName}{" "}
                {fileSize && `(${(fileSize / 1024 / 1024).toFixed(1)}MB)`}
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                <h4 className="font-semibold text-blue-800 mb-2">
                  Recommended Solutions:
                </h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Upload to YouTube and share the link</li>
                  <li>• Use Google Drive or Dropbox</li>
                  <li>• Compress the video file</li>
                  <li>• Include the link in your solution description</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (hasError) {
    return (
      <Card className={`w-full ${className}`}>
        <CardContent className="p-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <AlertTriangle className="w-12 h-12 text-amber-500" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Video Not Supported
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                {errorMessage ||
                  "This video format is not supported by your browser."}
              </p>
              <p className="text-xs text-gray-500 mb-4">File: {fileName}</p>
              {showDownloadButton && onDownload && (
                <Button onClick={handleDownload} variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Download Video
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full ${className}`}>
      <CardContent className="p-0">
        <div className="relative">
          {/* Video Element */}
          <video
            ref={videoRef}
            src={videoUrl}
            poster={poster}
            className="w-full h-auto max-h-96 md:max-h-[500px] object-contain bg-black"
            preload="metadata"
            onContextMenu={(e) => e.preventDefault()} // Disable right-click menu
            playsInline // Prevents fullscreen on iOS
          >
            <p className="text-white p-4">
              Your browser does not support the video tag.
              <button onClick={handleDownload} className="underline ml-1">
                Download the video
              </button>{" "}
              instead.
            </p>
          </video>

          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
              <div className="flex items-center space-x-2 text-white">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span>Loading video...</span>
              </div>
            </div>
          )}

          {/* Custom Controls */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-2 md:p-4">
            <div className="space-y-1 md:space-y-2">
              {/* Progress Bar */}
              <div className="flex items-center space-x-2">
                <span className="text-white text-xs min-w-[40px]">
                  {formatTime(currentTime)}
                </span>
                <input
                  type="range"
                  min="0"
                  max={duration}
                  value={currentTime}
                  onChange={handleSeek}
                  className="flex-1 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer"
                />
                <span className="text-white text-xs min-w-[40px]">
                  {formatTime(duration)}
                </span>
              </div>

              {/* Control Buttons */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {/* Play/Pause */}
                  <Button
                    onClick={togglePlay}
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </Button>

                  {/* Volume */}
                  <div className="flex items-center space-x-1">
                    <Button
                      onClick={toggleMute}
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </Button>
                    {/* Hide volume slider on mobile to save space */}
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="hidden sm:block w-16 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {/* Download Button */}
                  {showDownloadButton && onDownload && (
                    <Button
                      onClick={handleDownload}
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white hover:bg-opacity-20 h-8 px-2"
                    >
                      <Download className="w-4 h-4 md:mr-1" />
                      <span className="hidden md:inline text-xs">Download</span>
                    </Button>
                  )}

                  {/* Fullscreen */}
                  <Button
                    onClick={toggleFullscreen}
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0"
                  >
                    <Maximize className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Video Info */}
        <div className="p-3 border-t bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {fileName}
              </p>
              <p className="text-xs text-gray-500">
                {duration > 0 && `Duration: ${formatTime(duration)}`}
              </p>
            </div>
            {showDownloadButton && onDownload && (
              <Button
                onClick={handleDownload}
                variant="outline"
                size="sm"
                className="ml-3 flex-shrink-0"
              >
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
