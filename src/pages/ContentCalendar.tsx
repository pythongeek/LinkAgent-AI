import { useState, useMemo } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { trpc } from '@/providers/trpc'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { toast } from 'sonner'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image,
  Video,
  FileUp,
  Link2,
  BarChart3,
  Clock,
  Plus,
  Type,
} from 'lucide-react'
import { Link } from 'react-router'

const typeIcons: Record<string, any> = {
  text: Type,
  image: Image,
  multi_image: Image,
  video: Video,
  document: FileUp,
  link: Link2,
  poll: BarChart3,
}

const typeColors: Record<string, string> = {
  text: 'bg-blue-50 text-blue-700 border-blue-200',
  image: 'bg-purple-50 text-purple-700 border-purple-200',
  multi_image: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  video: 'bg-red-50 text-red-700 border-red-200',
  document: 'bg-amber-50 text-amber-700 border-amber-200',
  link: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  poll: 'bg-cyan-50 text-cyan-700 border-cyan-200',
}

export default function ContentCalendar() {
  const { user } = useAuth()
  const userId = user?.id ?? 0

  const [currentDate, setCurrentDate] = useState(new Date())

  const { data: postsData, isLoading } = trpc.post.list.useQuery(
    { userId, status: 'scheduled', limit: 100 },
    { enabled: userId > 0 }
  )

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const calendar = useMemo(() => {
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDayOfWeek = firstDay.getDay()

    const days: Array<{
      date: number
      fullDate: Date
      isCurrentMonth: boolean
      posts: any[]
    }> = []

    // Previous month padding
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month, -i)
      days.push({ date: d.getDate(), fullDate: d, isCurrentMonth: false, posts: [] })
    }

    // Current month
    for (let d = 1; d <= lastDay.getDate(); d++) {
      days.push({ date: d, fullDate: new Date(year, month, d), isCurrentMonth: true, posts: [] })
    }

    // Next month padding
    const remaining = 7 - (days.length % 7)
    if (remaining < 7) {
      for (let i = 1; i <= remaining; i++) {
        const d = new Date(year, month + 1, i)
        days.push({ date: d.getDate(), fullDate: d, isCurrentMonth: false, posts: [] })
      }
    }

    // Assign posts to days
    const scheduled = postsData?.items || []
    scheduled.forEach((post: any) => {
      const postDate = new Date(post.scheduledAt)
      const dayEntry = days.find(
        (d) => d.isCurrentMonth && d.fullDate.getDate() === postDate.getDate()
      )
      if (dayEntry) {
        dayEntry.posts.push(post)
      }
    })

    return days
  }, [year, month, postsData])

  const monthLabel = currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })

  const goToPrevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const goToNextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <CalendarDays size={24} className="text-[#0077B5]" />
            Content Calendar
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Schedule and manage your LinkedIn posts
          </p>
        </div>
        <Link to="/studio">
          <Button className="bg-[#0077B5] hover:bg-[#005885]">
            <Plus size={16} className="mr-2" />
            New Post
          </Button>
        </Link>
      </div>

      {/* Calendar */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{monthLabel}</CardTitle>
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm" onClick={goToPrevMonth} aria-label="Previous month">
                    <ChevronLeft size={16} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Previous month</p>
                </TooltipContent>
              </Tooltip>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentDate(new Date())}
              >
                Today
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm" onClick={goToNextMonth} aria-label="Next month">
                    <ChevronRight size={16} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Next month</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Week headers */}
          <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700">
            {weekDays.map((day) => (
              <div
                key={day}
                className="py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 text-center uppercase"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          {isLoading ? (
            <div className="p-4">
              <Skeleton className="h-96" />
            </div>
          ) : (
            <div className="grid grid-cols-7">
              {calendar.map((day, i) => (
                <div
                  key={i}
                  className={`min-h-[120px] border-b border-r border-gray-200 dark:border-gray-700 p-1.5 ${
                    !day.isCurrentMonth ? 'bg-gray-50/50 dark:bg-gray-800/30' : ''
                  } ${
                    day.isCurrentMonth &&
                    day.fullDate.toDateString() === new Date().toDateString()
                      ? 'bg-[#0077B5]/5'
                      : ''
                  }`}
                >
                  <span
                    className={`text-xs font-medium ${
                      day.isCurrentMonth
                        ? 'text-gray-700 dark:text-gray-300'
                        : 'text-gray-400 dark:text-gray-600'
                    } ${
                      day.isCurrentMonth &&
                      day.fullDate.toDateString() === new Date().toDateString()
                        ? 'bg-[#0077B5] text-white rounded-full w-6 h-6 flex items-center justify-center'
                        : ''
                    }`}
                  >
                    {day.date}
                  </span>

                  <div className="mt-1 space-y-1">
                    {day.posts.map((post: any) => {
                      const Icon = typeIcons[post.contentType] || FileText
                      return (
                        <div
                          key={post.id}
                          className={`px-1.5 py-1 rounded text-[10px] font-medium border truncate cursor-pointer hover:opacity-80 ${
                            typeColors[post.contentType] || typeColors.text
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            <Icon size={10} />
                            {post.title
                              ? post.title.slice(0, 20)
                              : `${post.contentType} post`}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(typeColors).map(([type, color]) => {
          const Icon = typeIcons[type] || FileText
          return (
            <div key={type} className="flex items-center gap-1.5">
              <span className={`px-2 py-0.5 rounded border text-[10px] ${color} flex items-center gap-1`}>
                <Icon size={10} />
                {type.replace('_', ' ')}
              </span>
            </div>
          )
        })}
      </div>

      {/* Upcoming list */}
      {postsData?.items && postsData.items.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock size={16} className="text-[#0077B5]" />
              Scheduled Posts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {postsData.items.slice(0, 10).map((post: any) => {
              const Icon = typeIcons[post.contentType] || FileText
              return (
                <div
                  key={post.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className={`p-2 rounded-lg ${typeColors[post.contentType]}`}>
                    <Icon size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {post.title || `${post.contentType} post`}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(post.scheduledAt).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize text-xs">
                    {post.status}
                  </Badge>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
