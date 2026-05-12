import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { trpc } from '@/providers/trpc'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import {
  Search,
  Sparkles,
  TrendingUp,
  Target,
  Zap,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ExternalLink,
  Loader2,
  Clock,
  Hash,
  FileText,
  ArrowRight,
} from 'lucide-react'

export default function TopicResearch() {
  const { user } = useAuth()
  const userId = user?.id ?? 0
  const utils = trpc.useUtils()

  const [query, setQuery] = useState('')
  const [isResearching, setIsResearching] = useState(false)
  const [selectedModel, setSelectedModel] = useState<'gemini' | 'minimax'>('gemini')

  const { data: topicsData, isLoading } = trpc.topic.list.useQuery(
    { userId, status: undefined, limit: 50 },
    { enabled: userId > 0 }
  )

  const researchMutation = trpc.topic.research.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.topicsGenerated} topics found!`)
      utils.topic.list.invalidate({ userId })
      utils.dashboard.overview.invalidate({ userId })
      setIsResearching(false)
    },
    onError: (err) => {
      toast.error(err.message)
      setIsResearching(false)
    },
  })

  const approveMutation = trpc.topic.approve.useMutation({
    onSuccess: () => {
      toast.success('Topic approved')
      utils.topic.list.invalidate({ userId })
    },
  })

  const rejectMutation = trpc.topic.reject.useMutation({
    onSuccess: () => {
      toast.success('Topic rejected')
      utils.topic.list.invalidate({ userId })
    },
  })

  const handleResearch = () => {
    const expertise = query
      ? query.split(',').map(s => s.trim())
      : user?.expertiseAreas
        ? JSON.parse(user.expertiseAreas as string)
        : ['AI', 'Technology']

    if (!expertise.length) {
      toast.error('Enter expertise areas or keywords')
      return
    }

    setIsResearching(true)
    researchMutation.mutate({
      userId,
      expertiseAreas: expertise,
      industry: user?.industry || undefined,
      count: 10,
      aiModel: selectedModel,
    })
  }

  const topics = topicsData?.items || []
  const newTopics = topics.filter(t => t.status === 'new')
  const approvedTopics = topics.filter(t => t.status === 'approved')

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20'
    if (score >= 60) return 'text-amber-600 bg-amber-50 dark:bg-amber-900/20'
    return 'text-red-600 bg-red-50 dark:bg-red-900/20'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Lightbulb size={24} className="text-amber-500" />
            Topic Research
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Discover trending topics with AI-powered research
          </p>
        </div>
      </div>

      {/* Research Input */}
      <Card className="border-0 shadow-sm bg-gradient-to-r from-[#0077B5]/5 to-transparent">
        <CardContent className="p-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Input
                  placeholder="Enter expertise areas or keywords (comma-separated)..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleResearch()}
                />
              </div>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value as 'gemini' | 'minimax')}
                className="h-10 px-3 rounded-md border border-input bg-background text-sm"
              >
                <option value="gemini">Gemini + Search</option>
                <option value="minimax">MiniMax</option>
              </select>
              <Button
                onClick={handleResearch}
                disabled={isResearching}
                className="bg-[#0077B5] hover:bg-[#005885]"
              >
                {isResearching ? (
                  <Loader2 size={16} className="animate-spin mr-2" />
                ) : (
                  <Sparkles size={16} className="mr-2" />
                )}
                Research
              </Button>
            </div>
            <p className="text-xs text-gray-500">
              Or leave empty to use your profile expertise:
              <span className="text-[#0077B5] ml-1">
                {user?.expertiseAreas
                  ? JSON.parse(user.expertiseAreas as string).join(', ')
                  : 'AI, Technology'}
              </span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="flex gap-4">
        <Badge variant="outline" className="px-3 py-1.5">
          <Clock size={12} className="mr-1" /> New: {newTopics.length}
        </Badge>
        <Badge variant="outline" className="px-3 py-1.5 text-emerald-600">
          <CheckCircle2 size={12} className="mr-1" /> Approved: {approvedTopics.length}
        </Badge>
        <Badge variant="outline" className="px-3 py-1.5">
          Total: {topics.length}
        </Badge>
      </div>

      {/* Topics Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* New Topics */}
          {newTopics.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Zap size={18} className="text-amber-500" />
                New Research Results
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {newTopics.map((topic) => (
                  <TopicCard
                    key={topic.id}
                    topic={topic}
                    scoreColor={getScoreColor}
                    onApprove={() => approveMutation.mutate({ id: topic.id, userId })}
                    onReject={() => rejectMutation.mutate({ id: topic.id, userId })}
                    isPending={approveMutation.isPending || rejectMutation.isPending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Approved Topics */}
          {approvedTopics.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-500" />
                Approved for Content
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {approvedTopics.map((topic) => (
                  <TopicCard
                    key={topic.id}
                    topic={topic}
                    scoreColor={getScoreColor}
                    onApprove={() => { }}
                    onReject={() => rejectMutation.mutate({ id: topic.id, userId })}
                    isPending={rejectMutation.isPending}
                    showActions={false}
                  />
                ))}
              </div>
            </div>
          )}

          {topics.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-12 text-center">
                <Lightbulb size={48} className="mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No topics yet
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  Start by researching trending topics in your industry
                </p>
                <Button onClick={handleResearch} disabled={isResearching} className="bg-[#0077B5]">
                  <Sparkles size={16} className="mr-2" />
                  Start Research
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

function TopicCard({
  topic,
  scoreColor,
  onApprove,
  onReject,
  isPending,
  showActions = true,
}: {
  topic: any
  scoreColor: (s: number) => string
  onApprove: () => void
  onReject: () => void
  isPending: boolean
  showActions?: boolean
}) {
  const hashtags = topic.hashtags ? JSON.parse(topic.hashtags as string) : []
  const sources = topic.sources ? JSON.parse(topic.sources as string) : []

  return (
    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm flex-1">
            {topic.title}
          </h3>
          <Badge variant="outline" className="capitalize text-xs flex-shrink-0">
            {topic.recommendedFormat}
          </Badge>
        </div>

        {topic.description && (
          <p className="text-xs text-gray-500 line-clamp-2">{topic.description}</p>
        )}

        {topic.contentAngle && (
          <p className="text-xs text-[#0077B5] bg-[#0077B5]/5 px-2 py-1 rounded">
            Angle: {topic.contentAngle}
          </p>
        )}

        {/* Scores */}
        <div className="flex gap-2 flex-wrap">
          {[
            { label: 'Trend', score: topic.trendScore },
            { label: 'Engagement', score: topic.engagementPrediction },
            { label: 'Relevance', score: topic.relevanceScore },
          ].map((s) => (
            <span
              key={s.label}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${scoreColor(s.score)}`}
            >
              {s.label}: {s.score}
            </span>
          ))}
        </div>

        {/* Hashtags */}
        {hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {hashtags.slice(0, 5).map((tag: string) => (
              <span key={tag} className="text-xs text-gray-400 flex items-center gap-0.5">
                <Hash size={10} />
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Sources */}
        {sources.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {sources.slice(0, 3).map((src: string, i: number) => (
              <a
                key={i}
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-[#0077B5] hover:underline flex items-center gap-0.5"
              >
                <ExternalLink size={8} />
                Source {i + 1}
              </a>
            ))}
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              onClick={onApprove}
              disabled={isPending}
              className="flex-1 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
            >
              <CheckCircle2 size={14} className="mr-1" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onReject}
              disabled={isPending}
              className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
            >
              <XCircle size={14} className="mr-1" />
              Reject
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
