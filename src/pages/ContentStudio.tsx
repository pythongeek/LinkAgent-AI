import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { trpc } from '@/providers/trpc'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { toast } from 'sonner'
import {
  FileText,
  Image,
  Video,
  FileUp,
  Link2,
  BarChart3,
  Sparkles,
  Calendar,
  Send,
  Loader2,
  Wand2,
  Clock,
  Eye,
  X,
  ChevronRight,
  Type,
  LayoutGrid,
  GripVertical,
  MessageSquare,
  Share2,
  HeartHandshake as HeartIcon,
} from 'lucide-react'

const contentTypes = [
  { value: 'text', label: 'Text Post', icon: Type },
  { value: 'image', label: 'Single Image', icon: Image },
  { value: 'multi_image', label: 'Multi-Image', icon: LayoutGrid },
  { value: 'video', label: 'Video', icon: Video },
  { value: 'document', label: 'PDF Carousel', icon: FileUp },
  { value: 'link', label: 'Link Share', icon: Link2 },
  { value: 'poll', label: 'Poll', icon: BarChart3 },
] as const

export default function ContentStudio() {
  const { user } = useAuth()
  const userId = user?.id ?? 0
  const utils = trpc.useUtils()

  const [contentType, setContentType] = useState<string>('text')
  const [title, setTitle] = useState('')
  const [commentary, setCommentary] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [scheduleDate, setScheduleDate] = useState('')
  const [aiPrompt, setAiPrompt] = useState('')
  const [generatedContent, setGeneratedContent] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [previewTab, setPreviewTab] = useState('edit')

  const generateMutation = trpc.post.generateContent.useMutation({
    onSuccess: (data) => {
      setGeneratedContent(data.content)
      setCommentary(data.content)
      if (data.imagePrompt) toast.success('Image prompt generated!')
      if (data.pollOptions?.length) setPollOptions(data.pollOptions)
      if (data.linkUrl) setLinkUrl(data.linkUrl)
      setIsGenerating(false)
    },
    onError: (err) => {
      toast.error(err.message)
      setIsGenerating(false)
    },
  })

  const createMutation = trpc.post.create.useMutation({
    onSuccess: () => {
      toast.success('Post saved!')
      utils.dashboard.overview.invalidate({ userId })
      // Reset form
      setTitle('')
      setCommentary('')
      setLinkUrl('')
      setPollOptions(['', ''])
      setGeneratedContent('')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleGenerate = () => {
    if (!aiPrompt.trim()) {
      toast.error('Enter a topic for AI generation')
      return
    }
    setIsGenerating(true)
    const expertise = user?.expertiseAreas
      ? JSON.parse(user.expertiseAreas as string)
      : ['AI', 'Technology']
    generateMutation.mutate({
      userId,
      topic: aiPrompt,
      contentType: contentType as any,
      tone: user?.toneOfVoice || 'professional',
      aiModel: (user?.preferredAiModel as any) || 'gemini',
      expertise,
    })
  }

  const handleSave = (status: 'draft' | 'scheduled' = 'draft') => {
    if (!commentary.trim()) {
      toast.error('Content cannot be empty')
      return
    }
    if (status === 'scheduled' && !scheduleDate) {
      toast.error('Select a schedule date')
      return
    }
    createMutation.mutate({
      userId,
      title: title || undefined,
      commentary,
      contentType: contentType as any,
      linkUrl: linkUrl || undefined,
      pollOptions: contentType === 'poll' ? pollOptions.filter(o => o) : undefined,
      scheduledAt: status === 'scheduled' ? scheduleDate : undefined,
      status,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Content Studio</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Create and schedule LinkedIn content with AI
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Composer */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Generation */}
          <Card className="border-0 shadow-sm bg-gradient-to-r from-[#0077B5]/5 to-transparent">
            <CardContent className="p-4">
              <Label className="text-sm font-medium flex items-center gap-2 mb-2">
                <Wand2 size={14} className="text-[#0077B5]" />
                AI Content Generation
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter topic or keywords (e.g., 'AI trends in healthcare 2026')"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !aiPrompt.trim()}
                  className="bg-[#0077B5] hover:bg-[#005885]"
                >
                  {isGenerating ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Sparkles size={16} />
                  )}
                  Generate
                </Button>
              </div>
              {generatedContent && (
                <p className="text-xs text-[#0077B5] mt-2">
                  AI generated content using {generateMutation.data?.modelUsed}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Content Type Selector */}
          <div className="flex gap-2 flex-wrap">
            {contentTypes.map((type) => (
              <Button
                key={type.value}
                variant={contentType === type.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setContentType(type.value)}
                className={contentType === type.value ? 'bg-[#0077B5] hover:bg-[#005885]' : ''}
              >
                <type.icon size={14} className="mr-1.5" />
                {type.label}
              </Button>
            ))}
          </div>

          {/* Editor */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-5 space-y-4">
              <div>
                <Label>Title (optional)</Label>
                <Input
                  placeholder="Post title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="flex items-center justify-between">
                  <span>Content</span>
                  <span className="text-xs text-gray-400">{commentary.length}/3000</span>
                </Label>
                <Textarea
                  placeholder="Write your LinkedIn post..."
                  value={commentary}
                  onChange={(e) => setCommentary(e.target.value.slice(0, 3000))}
                  className="mt-1 min-h-[180px] resize-none"
                />
              </div>

              {/* Type-specific fields */}
              {contentType === 'link' && (
                <div>
                  <Label>Link URL</Label>
                  <Input
                    placeholder="https://..."
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    className="mt-1"
                  />
                </div>
              )}

              {contentType === 'poll' && (
                <div className="space-y-2">
                  <Label>Poll Options</Label>
                  {pollOptions.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        placeholder={`Option ${i + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const newOpts = [...pollOptions]
                          newOpts[i] = e.target.value
                          setPollOptions(newOpts)
                        }}
                      />
                      {i >= 2 && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setPollOptions(pollOptions.filter((_, j) => j !== i))}
                              aria-label="Remove option"
                            >
                              <X size={14} />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Remove option</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  ))}
                  {pollOptions.length < 4 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPollOptions([...pollOptions, ''])}
                    >
                      + Add Option
                    </Button>
                  )}
                </div>
              )}

              <Separator />

              {/* Scheduling */}
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-gray-400" />
                  <Label className="text-sm">Schedule:</Label>
                  <Input
                    type="datetime-local"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-auto"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => handleSave('draft')} disabled={createMutation.isPending}>
              <FileText size={16} className="mr-2" />
              Save Draft
            </Button>
            <Button
              onClick={() => handleSave('scheduled')}
              disabled={createMutation.isPending || !scheduleDate}
              className="bg-[#0077B5] hover:bg-[#005885]"
            >
              {createMutation.isPending ? (
                <Loader2 size={16} className="animate-spin mr-2" />
              ) : (
                <Send size={16} className="mr-2" />
              )}
              Schedule Post
            </Button>
          </div>
        </div>

        {/* Right: Preview */}
        <div>
          <Card className="border-0 shadow-sm sticky top-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">LinkedIn Preview</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Mock LinkedIn post */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                {/* Post header */}
                <div className="p-4 flex items-start gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#0077B5] flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold">
                      {user?.name?.charAt(0) || 'U'}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-gray-900 dark:text-white">
                      {user?.name || 'Your Name'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {user?.headline || 'Your Headline'} · 1h
                    </p>
                  </div>
                </div>

                {/* Post content */}
                <div className="px-4 pb-3">
                  <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                    {commentary || 'Your content will appear here...'}
                  </p>
                  {linkUrl && (
                    <div className="mt-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
                      <Link2 size={14} className="text-gray-400 mb-1" />
                      <p className="text-xs text-blue-600 dark:text-blue-400 truncate">{linkUrl}</p>
                    </div>
                  )}
                  {contentType === 'poll' && pollOptions.filter(o => o).length >= 2 && (
                    <div className="mt-3 space-y-2">
                      {pollOptions.filter(o => o).map((opt, i) => (
                        <div key={i} className="p-2 border border-gray-200 dark:border-gray-700 rounded text-sm text-gray-600 dark:text-gray-400">
                          {opt}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Post footer */}
                <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-800 flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <HeartIcon size={14} /> Like
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare size={14} /> Comment
                  </span>
                  <span className="flex items-center gap-1">
                    <Share2 size={14} /> Share
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// MessageSquare and Share2 imported above
