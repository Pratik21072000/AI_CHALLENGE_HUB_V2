import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Calendar, DollarSign, Target, FileText, Upload } from "lucide-react";
// import TechStackInput from "@/components/TechStackInput";
import { useChallenges } from "@/contexts/ChallengesContext";
import { toast } from "@/hooks/use-toast";

const challengeSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title must be less than 100 characters"),
  description: z.string().min(1, "Description is required").max(500, "Description must be less than 500 characters"),
  fullDescription: z.string().optional(),
  expectedOutcome: z.string().optional(),
  tags: z.array(z.string()).min(1, "At least one tag is required"),
  points: z.number().min(1, "Points must be at least 1").max(10000, "Points cannot exceed 10,000"),
  penaltyPoints: z.number().min(0, "Penalty points cannot be negative").max(1000, "Penalty points cannot exceed 1,000"),
  deadline: z.string().min(1, "Deadline is required"),
});

export default function EditChallengeDialog({ challenge, isOpen, onOpenChange }) {
  const { updateChallenge } = useChallenges();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [existingAttachments, setExistingAttachments] = useState([]);

  // Early return if challenge is null or undefined
  if (!challenge || !isOpen) {
    return null;
  }

  const form = useForm({
    resolver: zodResolver(challengeSchema),
    defaultValues: {
      title: challenge?.title || "",
      description: challenge?.description || "",
      fullDescription: challenge?.fullDescription || "",
      expectedOutcome: challenge?.expectedOutcome || "",
      tags: challenge?.tags || [],
      points: challenge?.points || 500,
      penaltyPoints: challenge?.penaltyPoints || 50,
      deadline: challenge?.deadline || "",
    },
  });

  // Reset form when challenge changes
  useEffect(() => {
    if (challenge) {
      form.reset({
        title: challenge.title || "",
        description: challenge.description || "",
        fullDescription: challenge.fullDescription || "",
        expectedOutcome: challenge.expectedOutcome || "",
        tags: challenge.tags || [],
        points: challenge.points || 500,
        penaltyPoints: challenge.penaltyPoints || 50,
        deadline: challenge.deadline || "",
      });
      setExistingAttachments(challenge.attachments || []);
    }
  }, [challenge, form]);

  const onSubmit = async (values) => {
    if (!challenge) return;

    try {
      setIsSubmitting(true);

      const updatedChallenge = {
        ...challenge,
        ...values,
        lastUpdated: new Date().toISOString(),
        attachments: [...existingAttachments, ...selectedFiles.map(f => f.name)]
      };

      await updateChallenge(challenge.id, updatedChallenge);

      // Dispatch custom event for real-time updates
      const event = new CustomEvent('challengeHub:challengeUpdated', {
        detail: {
          challengeId: challenge.id,
          message: `Challenge "${values.title}" updated successfully`
        }
      });
      window.dispatchEvent(event);

      toast({
        title: "Challenge Updated",
        description: `"${values.title}" has been updated successfully.`,
      });

      onOpenChange(false);
      form.reset();
      setSelectedFiles([]);
    } catch (error) {
      console.error('Error updating challenge:', error);
      toast({
        title: "Error",
        description: "Failed to update challenge. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addTag = () => {
    const currentTags = form.getValues("tags");
    form.setValue("tags", [...currentTags, ""]);
  };

  const removeTag = (index) => {
    const currentTags = form.getValues("tags");
    const newTags = currentTags.filter((_, i) => i !== index);
    form.setValue("tags", newTags);
  };

  const updateTag = (index, value) => {
    const currentTags = form.getValues("tags");
    const newTags = [...currentTags];
    newTags[index] = value;
    form.setValue("tags", newTags);
  };

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files || []);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index, isExisting = false) => {
    if (isExisting) {
      setExistingAttachments(prev => prev.filter((_, i) => i !== index));
    } else {
      setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Edit Challenge
          </DialogTitle>
          <DialogDescription>
            Update the challenge details. All fields are required unless marked optional.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Challenge Title
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter challenge title..."
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormDescription>
                    A clear, concise title that describes the challenge.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Short Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Brief description of the challenge..."
                      className="min-h-[80px]"
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormDescription>
                    A brief overview that will be shown on the challenge card.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Full Description */}
            <FormField
              control={form.control}
              name="fullDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Detailed Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Detailed description with requirements, constraints, and additional context..."
                      className="min-h-[120px]"
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormDescription>
                    Comprehensive details, requirements, and constraints for the challenge.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Expected Outcome */}
            <FormField
              control={form.control}
              name="expectedOutcome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expected Outcome (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What should the final solution achieve or demonstrate?"
                      className="min-h-[80px]"
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormDescription>
                    Clear definition of what constitutes a successful completion.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Tags */}
            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Technologies & Tags</FormLabel>
                  <div className="space-y-2">
                    {field.value.map((tag, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          value={tag}
                          onChange={(e) => updateTag(index, e.target.value)}
                          placeholder="Enter technology or tag..."
                          disabled={isSubmitting}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeTag(index)}
                          disabled={isSubmitting || field.value.length <= 1}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addTag}
                      disabled={isSubmitting}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Technology/Tag
                    </Button>
                  </div>
                  <FormDescription>
                    Technologies, frameworks, or categories related to this challenge.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Points and Deadline Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="points"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      Points
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        max="10000"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="penaltyPoints"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Penalty Points</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        max="1000"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="deadline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Deadline
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* File Attachments */}
            <div>
              <FormLabel className="flex items-center gap-2 mb-2">
                <Upload className="h-4 w-4" />
                Attachments (Optional)
              </FormLabel>

              {/* Existing Attachments */}
              {existingAttachments.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-2">Existing Attachments:</p>
                  <div className="space-y-2">
                    {existingAttachments.map((attachment, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span className="text-sm">{attachment}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(index, true)}
                          disabled={isSubmitting}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New File Upload */}
              <Input
                type="file"
                multiple
                onChange={handleFileSelect}
                disabled={isSubmitting}
                accept=".pdf,.doc,.docx,.txt,.md,.zip,.tar.gz"
              />

              {/* Selected Files Display */}
              {selectedFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm text-gray-600">New Files to Upload:</p>
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-blue-50 rounded">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{file.name}</span>
                        <span className="text-xs text-gray-500">{formatFileSize(file.size)}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index, false)}
                        disabled={isSubmitting}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <FormDescription>
                Upload supporting documents, specifications, or resources for this challenge.
              </FormDescription>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Updating..." : "Update Challenge"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
