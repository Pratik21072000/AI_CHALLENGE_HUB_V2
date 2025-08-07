import { useState, useEffect } from 'react';
import { useChallenges } from '@/contexts/ChallengesContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Upload, FileText } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Challenge } from '@shared/types';


const challengeSchema = z.object({
  title: z.string().min(10, 'Title must be at least 10 characters'),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  acceptanceCriteria: z.string().min(30, 'Acceptance criteria must be at least 30 characters'),
  preferredTechnologies: z.string().optional().default('')
});

type ChallengeForm = z.infer<typeof challengeSchema>;

interface EditChallengeDialogProps {
  challenge: Challenge;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function EditChallengeDialog({ challenge, isOpen, onOpenChange }: EditChallengeDialogProps) {
  const { updateChallenge } = useChallenges();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<string[]>([]);

  const form = useForm<ChallengeForm>({
    resolver: zodResolver(challengeSchema),
    defaultValues: {
      title: challenge.title,
      description: challenge.description,
      acceptanceCriteria: challenge.expectedOutcome,
      preferredTechnologies: challenge.tags ? challenge.tags.join(', ') : ''
    }
  });

  // Reset form when challenge changes
  useEffect(() => {
    form.reset({
      title: challenge.title,
      description: challenge.description,
      acceptanceCriteria: challenge.expectedOutcome,
      preferredTechnologies: challenge.tags ? challenge.tags.join(', ') : ''
    });

    // Set existing attachments
    setExistingAttachments(challenge.attachments || []);
    setSelectedFiles([]);
  }, [challenge, form]);

  const onSubmit = async (data: ChallengeForm) => {
    setIsSubmitting(true);

    try {
      // Simulate submission
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Update challenge using context
      const techArray = data.preferredTechnologies
        ? data.preferredTechnologies.split(',').map(tech => tech.trim()).filter(tech => tech.length > 0)
        : [];

      updateChallenge(challenge.id, {
        title: data.title,
        description: data.description,
        fullDescription: data.description,
        expectedOutcome: data.acceptanceCriteria,
        tags: techArray,
        attachments: [...existingAttachments, ...selectedFiles.map(file => file.name)]
      });

      // Show success notification
      toast({
        title: "Challenge Updated Successfully!",
        description: `"${data.title}" has been updated.`,
        duration: 3000,
      });

      // Close dialog
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update challenge. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Challenge</DialogTitle>
          <DialogDescription>
            Update your challenge details, requirements, and expected outcomes.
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
                  <FormLabel>Challenge Title *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., AI-Powered Customer Support Chatbot"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    A clear, descriptive title for your challenge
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
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the challenge, requirements, and what participants should accomplish..."
                      className="min-h-32"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    A comprehensive description of the challenge (minimum 50 characters)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Acceptance Criteria */}
            <FormField
              control={form.control}
              name="acceptanceCriteria"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Acceptance Criteria *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What should the final solution achieve or deliver..."
                      className="min-h-20"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-sm text-gray-600">
                    Define what success looks like for this challenge (minimum 30 characters)
                  </FormDescription>
                  <div className="mt-1 text-right">
                    <span className={`text-xs font-medium ${field.value?.length < 30 ? 'text-red-500' : 'text-green-600'}`}>
                      {field.value?.length || 0} characters {field.value?.length >= 30 ? '✓' : `(need ${30 - (field.value?.length || 0)} more)`}
                    </span>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Preferred Technologies / Skills */}
            <FormField
              control={form.control}
              name="preferredTechnologies"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preferred Technologies / Skills</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., React, Node.js, Python, Docker..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Comma-separated list of preferred technologies or skills
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Supporting Documents */}
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium leading-none">Supporting Documents</label>
                <p className="text-sm text-muted-foreground">
                  Upload requirements, specifications, or reference materials
                </p>
              </div>

              {/* Existing Attachments */}
              {existingAttachments.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Current attachments:</p>
                  {existingAttachments.map((attachment, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-blue-50 rounded border border-blue-200">
                      <div className="flex items-center">
                        <FileText className="w-4 h-4 text-blue-600 mr-2" />
                        <span className="text-sm text-blue-800">{attachment}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setExistingAttachments(prev => prev.filter((_, i) => i !== index));
                        }}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <div className="text-center">
                  <Upload className="mx-auto h-8 w-8 text-gray-400" />
                  <div className="mt-2">
                    <label htmlFor="edit-challenge-file-upload" className="cursor-pointer">
                      <span className="mt-2 block text-sm font-medium text-gray-900">
                        Upload new files
                      </span>
                      <span className="mt-1 block text-xs text-gray-500">
                        PDF, DOC, PNG, JPG up to 10MB each
                      </span>
                    </label>
                    <input
                      id="edit-challenge-file-upload"
                      name="edit-challenge-file-upload"
                      type="file"
                      className="sr-only"
                      multiple
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                      onChange={(event) => {
                        const files = Array.from(event.target.files || []);
                        setSelectedFiles(prev => [...prev, ...files]);
                      }}
                    />
                  </div>
                </div>
              </div>

              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">New files to upload:</p>
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div className="flex items-center">
                        <FileText className="w-4 h-4 text-gray-400 mr-2" />
                        <span className="text-sm">{file.name}</span>
                        <span className="text-xs text-gray-500 ml-2">
                          ({(file.size / 1024 / 1024).toFixed(2)} MB)
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFiles(prev => prev.filter((_, i) => i !== index));
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-4 pt-6">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </>
                ) : (
                  'Update Challenge'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
