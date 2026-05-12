import { useAuth } from '@/hooks/useAuth'
import { trpc } from '@/providers/trpc'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import {
  FileText,
  Lightbulb,
  Heart,
  MessageCircle,
  Eye,
  ThumbsUp,
  Share2,
  TrendingUp,
  Clock,
  AlertCircle,
  Zap,
  ArrowRight,
  Calendar,
} from 'lucide-react'
import { Link } from 'react-router'

function formatNumber(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K'
  return n.toString()
}

export default function Dashboard() {
  const { user } = useAuth()
  const userId = user?.id ?? 0

  const { data, isLoading } = trpc.dashboard.overview.useQuery(
    { userId },
    { enabled: userId > 0, refetchInterval: 30000 }
  )

  const { data: activityData } = trpc.dashboard.activity.useQuery(
    { userId, limit: 10 },
    { enabled: userId > 0 }
  )

  const quickActions = [
    { label: 'Create Post', icon: FileText, path: '/studio', color: 'bg-blue-500' },
    { label: 'Research Topics', icon: Lightbulb, path: '/topics', color: 'bg-amber-500' },
    { label: 'View Calendar', icon: Calendar, path: '/calendar', color: 'bg-emerald-500' },
    { label: 'Engagement', icon: Heart, path: '/engagement', color: 'bg-rose-500' },
  ]

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    )
  }

  const stats = [
    {
      title: 'Total Posts',
      value: data?.posts.total ?? 0,
      icon: FileText,
      color: 'text-blue-600',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      sub: `${data?.posts.byStatus?.published ?? 0} published`,
    },
    {
      title: 'Topics',
      value: data?.topics.total ?? 0,
      icon: Lightbulb,
      color: 'text-amber-600',
      bg: 'bg-amber-50 dark:bg-amber-900/20',
      sub: `${data?.topics.byStatus?.approved ?? 0} approved`,
    },
    {
      title: 'Engagements',
      value: data?.engagement.total ?? 0,
      icon: Heart,
      color: 'text-rose-600',
      bg: 'bg-rose-50 dark:bg-rose-900/20',
      sub: `${data?.engagement.byStatus?.completed ?? 0} completed`,
    },
    {
      title: 'Pending Jobs',
      value: data?.jobs.pending ?? 0,
      icon: Clock,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 dark:bg-emerald-900/20',
      sub: 'in queue',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            <Zap size={12} className="mr-1" />
            AI Ready
          </Badge>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {quickActions.map((action) => (
          <Link key={action.path} to={action.path}>
            <Button
              variant="outline"
              className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all hover:scale-[1.02]"
            >
              <div className={`w-10 h-10 rounded-lg ${action.color} flex items-center justify-center`}>
                <action.icon size={20} className="text-white" />
              </div>
              <span className="text-sm font-medium">{action.label}</span>
            </Button>
          </Link>
        ))}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="border-0 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    {formatNumber(stat.value)}
                  </p>
                  <p className="text-xs text-gray-400">{stat.sub}</p>
                </div>
                <div className={`p-2.5 rounded-lg ${stat.bg}`}>
                  <stat.icon size={20} className={stat.color} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two columns: Compliance & Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compliance Card */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle size={18} className="text-emerald-500" />
              Daily Limits (Compliance)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: 'Posts', used: data?.compliance?.publishes ?? 0, total: (data?.compliance?.remainingPublishes ?? 0) + (data?.compliance?.publishes ?? 0) || 1, color: 'bg-blue-500' },
              { label: 'Likes', used: data?.compliance?.likes ?? 0, total: (data?.compliance?.remainingLikes ?? 0) + (data?.compliance?.likes ?? 0) || 1, color: 'bg-rose-500' },
              { label: 'Comments', used: data?.compliance?.comments ?? 0, total: (data?.compliance?.remainingComments ?? 0) + (data?.compliance?.comments ?? 0) || 1, color: 'bg-amber-500' },
            ].map((limit) => (
              <div key={limit.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">{limit.label}</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {limit.used} / {limit.total}
                  </span>
                </div>
                <Progress value={(limit.used / limit.total) * 100} className="h-2" />
              </div>
            ))}
            <p className="text-xs text-gray-400 pt-1">
              LinkedIn-compliant pacing enforced automatically
            </p>
          </CardContent>
        </Card>

        {/* Analytics Card */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={18} className="text-[#0077B5]" />
              Performance Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Impressions', value: data?.analytics?.totalImpressions ?? 0, icon: Eye },
                { label: 'Likes', value: data?.analytics?.totalLikes ?? 0, icon: ThumbsUp },
                { label: 'Comments', value: data?.analytics?.totalComments ?? 0, icon: MessageCircle },
                { label: 'Shares', value: data?.analytics?.totalShares ?? 0, icon: Share2 },
              ].map((metric) => (
                <div key={metric.label} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <metric.icon size={16} className="text-[#0077B5]" />
                  <div>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {formatNumber(metric.value)}
                    </p>
                    <p className="text-xs text-gray-500">{metric.label}</p>
                  </div>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg. Engagement</p>
                <p className="text-xl font-bold text-[#0077B5]">
                  {data?.analytics?.avgEngagement ?? '0'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Published</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {data?.analytics?.publishedCount ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Posts & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar size={18} className="text-[#0077B5]" />
              Upcoming Posts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data?.posts?.upcoming && data.posts.upcoming.length > 0 ? (
              data.posts.upcoming.map((post: any) => (
                <div
                  key={post.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#0077B5]/10 flex items-center justify-center flex-shrink-0">
                    <FileText size={16} className="text-[#0077B5]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {post.title || `${post.contentType} post`}
                    </p>
                    <p className="text-xs text-gray-500">
                      {post.scheduledAt
                        ? new Date(post.scheduledAt).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                        : 'Not scheduled'}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs capitalize">
                    {post.contentType}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No upcoming posts</p>
                <Link to="/studio" className="text-[#0077B5] text-sm hover:underline mt-1 inline-block">
                  Create your first post
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap size={18} className="text-amber-500" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activityData?.items && activityData.items.length > 0 ? (
              activityData.items.map((item: any) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    item.type === 'post' ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-rose-100 dark:bg-rose-900/30'
                  }`}>
                    {item.type === 'post' ? (
                      <FileText size={14} className="text-blue-600" />
                    ) : (
                      <Heart size={14} className="text-rose-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {item.status} {item.meta && `· ${item.meta}`}
                    </p>
                  </div>
                  <ArrowRight size={14} className="text-gray-400" />
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Zap size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No recent activity</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
