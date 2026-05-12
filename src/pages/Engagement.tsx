import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { trpc } from '@/providers/trpc'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import {
  HeartHandshake,
  ThumbsUp,
  MessageCircle,
  Zap,
  Search,
  Loader2,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Hash,
  Send,
} from 'lucide-react'

export default function Engagement() {
  const { user } = useAuth()
  const userId = user?.id ?? 0
  const utils = trpc.useUtils()

  const [hashtag, setHashtag] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const { data: engagementData, isLoading } = trpc.engagement.list.useQuery(
    { userId, limit: 50 },
    { enabled: userId > 0 }
  )

  const { data: stats } = trpc.engagement.stats.useQuery(
    { userId },
    { enabled: userId > 0, refetchInterval: 30000 }
  )

  const createMutation = trpc.engagement.create.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`Engagement action created!`)
        utils.engagement.list.invalidate({ userId })
      } else {
        toast.warning(data.reason || 'Limit reached')
      }
      setIsCreating(false)
    },
    onError: (err) => {
      toast.error(err.message)
      setIsCreating(false)
    },
  })

  const approveMutation = trpc.engagement.approve.useMutation({
    onSuccess: () => {
      toast.success('Engagement scheduled!')
      utils.engagement.list.invalidate({ userId })
      utils.engagement.stats.invalidate({ userId })
    },
  })

  const rejectMutation = trpc.engagement.reject.useMutation({
    onSuccess: () => {
      toast.success('Engagement rejected')
      utils.engagement.list.invalidate({ userId })
    },
  })

  const handleCreate = () => {
    if (!hashtag.trim()) {
      toast.error('Enter a hashtag or post URL')
      return
    }
    setIsCreating(true)

    const expertise = user?.expertiseAreas
      ? JSON.parse(user.expertiseAreas as string)
      : ['AI', 'Technology']

    createMutation.mutate({
      userId,
      actionType: 'comment',
      targetPostUrn: hashtag,
      context: `Post related to ${expertise.join(', ')}`,
      expertise,
      tone: user?.toneOfVoice || 'professional',
      aiModel: (user?.preferredAiModel as any) || 'minimax',
    })
  }

  const actions = engagementData?.items || []

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700',
    approved: 'bg-blue-50 text-blue-700',
    completed: 'bg-emerald-50 text-emerald-700',
    failed: 'bg-red-50 text-red-700',
    rejected: 'bg-gray-50 text-gray-700',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <HeartHandshake size={24} className="text-rose-500" />
            Engagement
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Compliant like and comment actions on LinkedIn
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Likes Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats?.likes ?? 0}
                </p>
              </div>
              <ThumbsUp size={24} className="text-rose-400" />
            </div>
            <Progress
              value={((stats?.likes || 0) / (stats?.remainingLikes ? stats.remainingLikes + stats.likes : 1)) * 100}
              className="mt-3 h-1.5"
            />
            <p className="text-xs text-gray-400 mt-1">
              {stats?.remainingLikes ?? 0} remaining
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Comments Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats?.comments ?? 0}
                </p>
              </div>
              <MessageCircle size={24} className="text-blue-400" />
            </div>
            <Progress
              value={((stats?.comments || 0) / (stats?.remainingComments ? stats.remainingComments + stats.comments : 1)) * 100}
              className="mt-3 h-1.5"
            />
            <p className="text-xs text-gray-400 mt-1">
              {stats?.remainingComments ?? 0} remaining
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Posts Today</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats?.publishes ?? 0}
                </p>
              </div>
              <Send size={24} className="text-emerald-400" />
            </div>
            <Progress
              value={((stats?.publishes || 0) / (stats?.remainingPublishes ? stats.remainingPublishes + stats.publishes : 1)) * 100}
              className="mt-3 h-1.5"
            />
            <p className="text-xs text-gray-400 mt-1">
              {stats?.remainingPublishes ?? 0} remaining
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Create Engagement */}
      <Card className="border-0 shadow-sm bg-gradient-to-r from-rose-50/50 to-transparent">
        <CardContent className="p-5">
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Zap size={14} className="text-rose-500" />
            Quick Engagement
          </h3>
          <div className="flex gap-2">
            <Input
              placeholder="Enter hashtag, keyword, or LinkedIn post URL..."
              value={hashtag}
              onChange={(e) => setHashtag(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
            <Button
              onClick={handleCreate}
              disabled={isCreating}
              className="bg-rose-500 hover:bg-rose-600"
            >
              {isCreating ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Zap size={16} />
              )}
              Create
            </Button>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            AI will generate a contextual comment based on your expertise. Max 15 comments/day.
          </p>
        </CardContent>
      </Card>

      {/* Actions List */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Engagement Queue</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : actions.length > 0 ? (
            <div className="space-y-3">
              {actions.map((action: any) => (
                <div
                  key={action.id}
                  className="p-4 rounded-lg border border-gray-100 dark:border-gray-800 hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {action.actionType === 'like' ? (
                        <ThumbsUp size={16} className="text-rose-500" />
                      ) : (
                        <MessageCircle size={16} className="text-blue-500" />
                      )}
                      <span className="text-sm font-medium capitalize text-gray-900 dark:text-white">
                        {action.actionType}
                      </span>
                    </div>
                    <Badge variant="outline" className={`text-xs ${statusColors[action.status] || ''}`}>
                      {action.status}
                    </Badge>
                  </div>

                  {action.content && (
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 p-2 rounded">
                      {action.content}
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-3 text-xs text-gray-400">
                    <span className="truncate max-w-[300px]">{action.targetPostUrl || action.targetPostUrn}</span>
                    {action.aiGenerated && (
                      <span className="flex items-center gap-1">
                        <Zap size={10} />
                        AI ({action.aiModelUsed})
                      </span>
                    )}
                  </div>

                  {action.status === 'pending' && (
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => approveMutation.mutate({ id: action.id, userId })}
                        disabled={approveMutation.isPending}
                        className="text-emerald-600 border-emerald-200"
                      >
                        <CheckCircle2 size={14} className="mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => rejectMutation.mutate({ id: action.id, userId })}
                        disabled={rejectMutation.isPending}
                        className="text-red-600 border-red-200"
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <HeartHandshake size={48} className="mx-auto mb-3 opacity-50" />
              <p className="text-sm">No engagement actions yet</p>
              <p className="text-xs mt-1">Create your first engagement above</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
