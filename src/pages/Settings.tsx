import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { trpc, trpcClient } from '@/providers/trpc'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  Settings,
  Linkedin,
  Brain,
  Shield,
  Clock,
  Target,
  Sparkles,
  Unlink,
  CheckCircle2,
  Loader2,
  Zap,
  Globe,
  MessageSquare,
  FileText,
  AlertTriangle,
  Bot,
} from 'lucide-react'

export default function SettingsPage() {
  const { user } = useAuth()
  const userId = user?.id ?? 0
  const utils = trpc.useUtils()

  const [expertiseInput, setExpertiseInput] = useState('')
  const [targetAudience, setTargetAudience] = useState(user?.targetAudience || '')
  const [tone, setTone] = useState(user?.toneOfVoice || 'professional')
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC')
  const [maxPosts, setMaxPosts] = useState(user?.maxPostsPerWeek?.toString() || '3')
  const [maxEngagement, setMaxEngagement] = useState(user?.maxEngagementPerDay?.toString() || '30')
  const [maxComments, setMaxComments] = useState(user?.maxCommentsPerDay?.toString() || '15')
  const [aiModel, setAiModel] = useState<'gemini' | 'minimax'>((user?.preferredAiModel as any) || 'gemini')

  const { data: linkedInStatus } = trpc.linkedin.status.useQuery(
    { userId },
    { enabled: userId > 0 }
  )

  const updateMutation = trpc.profile.update.useMutation({
    onSuccess: () => {
      toast.success('Settings saved!')
      utils.profile.get.invalidate({ userId })
    },
    onError: (err) => toast.error(err.message),
  })

  const disconnectMutation = trpc.linkedin.disconnect.useMutation({
    onSuccess: () => {
      toast.success('LinkedIn disconnected')
      utils.linkedin.status.invalidate({ userId })
    },
  })

  const handleSave = () => {
    const expertise = expertiseInput
      ? expertiseInput.split(',').map(s => s.trim()).filter(Boolean)
      : undefined

    updateMutation.mutate({
      userId,
      expertiseAreas: expertise,
      targetAudience: targetAudience || undefined,
      toneOfVoice: tone || undefined,
      timezone: timezone || undefined,
      maxPostsPerWeek: parseInt(maxPosts) || undefined,
      maxEngagementPerDay: parseInt(maxEngagement) || undefined,
      maxCommentsPerDay: parseInt(maxComments) || undefined,
      preferredAiModel: aiModel,
    })
  }

  const handleLinkedInConnect = () => {
    const redirectUri = `${window.location.origin}/api/auth/linkedin/callback`
    const state = btoa(JSON.stringify({ userId, redirect: '/settings' }))

    trpcClient.linkedin.authUrl
      .query({ redirectUri, state })
      .then((data: any) => {
        window.location.href = data.url
      })
      .catch((err: any) => toast.error(err.message))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Settings size={24} className="text-gray-500" />
          Settings
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Configure your LinkedPulse AI agent
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LinkedIn Connection */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Linkedin size={18} className="text-[#0077B5]" />
              LinkedIn Connection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {linkedInStatus?.connected ? (
              <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-emerald-600" />
                  <div>
                    <p className="font-medium text-emerald-800 dark:text-emerald-300">
                      Connected to LinkedIn
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      {linkedInStatus.isExpiring
                        ? 'Token expiring soon - refresh recommended'
                        : `Token expires: ${linkedInStatus.expiresAt ? new Date(linkedInStatus.expiresAt).toLocaleDateString() : 'N/A'}`}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => disconnectMutation.mutate({ userId })}
                  disabled={disconnectMutation.isPending}
                  className="mt-3 text-red-600 border-red-200 hover:bg-red-50"
                >
                  <Unlink size={14} className="mr-2" />
                  Disconnect
                </Button>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Connect your LinkedIn account to start posting and engaging
                </p>
                <Button
                  onClick={handleLinkedInConnect}
                  className="bg-[#0077B5] hover:bg-[#005885]"
                >
                  <Linkedin size={16} className="mr-2" />
                  Connect LinkedIn
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Model Selection */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Brain size={18} className="text-purple-500" />
              AI Model
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Primary AI Model</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setAiModel('gemini')}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    aiModel === 'gemini'
                      ? 'border-[#0077B5] bg-[#0077B5]/5'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles size={18} className="text-[#0077B5]" />
                    <span className="font-semibold">Gemini</span>
                    {aiModel === 'gemini' && (
                      <Badge variant="default" className="text-[10px] bg-[#0077B5]">Active</Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Best for research, content generation, image creation, and search grounding
                  </p>
                </button>

                <button
                  onClick={() => setAiModel('minimax')}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    aiModel === 'minimax'
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Bot size={18} className="text-purple-500" />
                    <span className="font-semibold">MiniMax</span>
                    {aiModel === 'minimax' && (
                      <Badge variant="default" className="text-[10px] bg-purple-500">Active</Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Best for planning, scheduling, and engagement tool-calling. Cost-effective.
                  </p>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Settings */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Target size={18} className="text-amber-500" />
              Profile & Expertise
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Expertise Areas (comma-separated)</Label>
              <Input
                placeholder="e.g., AI, Machine Learning, Marketing"
                value={expertiseInput || (user?.expertiseAreas ? JSON.parse(user.expertiseAreas as string).join(', ') : '')}
                onChange={(e) => setExpertiseInput(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Target Audience</Label>
              <Input
                placeholder="e.g., Tech professionals, Founders"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Tone of Voice</Label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full h-10 px-3 mt-1 rounded-md border border-input bg-background text-sm"
              >
                <option value="professional">Professional</option>
                <option value="casual">Casual</option>
                <option value="thoughtful">Thoughtful</option>
                <option value="enthusiastic">Enthusiastic</option>
                <option value="authoritative">Authoritative</option>
              </select>
            </div>
            <div>
              <Label>Timezone</Label>
              <Input
                placeholder="e.g., America/New_York"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1"
              />
            </div>
          </CardContent>
        </Card>

        {/* Safety Limits */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield size={18} className="text-emerald-500" />
              Safety Limits (LinkedIn Compliant)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="flex items-center justify-between">
                <span>Max Posts/Week</span>
                <span className="text-xs text-gray-400">Recommended: 3</span>
              </Label>
              <Input
                type="number"
                min={1}
                max={14}
                value={maxPosts}
                onChange={(e) => setMaxPosts(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="flex items-center justify-between">
                <span>Max Likes/Day</span>
                <span className="text-xs text-gray-400">Recommended: 30</span>
              </Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={maxEngagement}
                onChange={(e) => setMaxEngagement(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="flex items-center justify-between">
                <span>Max Comments/Day</span>
                <span className="text-xs text-gray-400">Recommended: 15</span>
              </Label>
              <Input
                type="number"
                min={0}
                max={50}
                value={maxComments}
                onChange={(e) => setMaxComments(e.target.value)}
                className="mt-1"
              />
            </div>

            <Separator />

            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} className="text-amber-600 mt-0.5" />
                <div className="text-xs text-amber-700 dark:text-amber-300">
                  <p className="font-medium mb-1">Compliance Notice</p>
                  <p>All actions are rate-limited to stay within LinkedIn's guidelines. The system enforces human-like delays between actions.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={updateMutation.isPending}
          className="bg-[#0077B5] hover:bg-[#005885]"
        >
          {updateMutation.isPending ? (
            <Loader2 size={16} className="animate-spin mr-2" />
          ) : (
            <CheckCircle2 size={16} className="mr-2" />
          )}
          Save Settings
        </Button>
      </div>
    </div>
  )
}
