import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { trpc } from '@/providers/trpc'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'
import {
  UserCog,
  Sparkles,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Lightbulb,
  TrendingUp,
  Target,
  Zap,
  Link2,
  FileText,
  Hash,
  Wand2,
} from 'lucide-react'

export default function ProfileOptimizer() {
  const { user } = useAuth()
  const userId = user?.id ?? 0
  const utils = trpc.useUtils()

  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const { data: profile, isLoading } = trpc.profile.get.useQuery(
    { userId },
    { enabled: userId > 0 }
  )

  const analyzeMutation = trpc.profile.analyze.useMutation({
    onSuccess: (data) => {
      toast.success('Profile analysis complete!')
      utils.profile.get.invalidate({ userId })
      setIsAnalyzing(false)
    },
    onError: (err) => {
      toast.error(err.message)
      setIsAnalyzing(false)
    },
  })

  const syncMutation = trpc.profile.syncLinkedIn.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success('Profile synced from LinkedIn!')
        utils.profile.get.invalidate({ userId })
      } else {
        toast.error(data.error || 'Sync failed')
      }
    },
  })

  const handleAnalyze = () => {
    setIsAnalyzing(true)
    analyzeMutation.mutate({
      userId,
      aiModel: (user?.preferredAiModel as any) || 'gemini',
    })
  }

  const analysis = profile?.analysis

  const headlineSuggestions = analysis?.headlineSuggestions
    ? JSON.parse(analysis.headlineSuggestions as string)
    : []
  const aboutSuggestions = analysis?.aboutSuggestions
    ? JSON.parse(analysis.aboutSuggestions as string)
    : []
  const skillGaps = analysis?.skillGaps
    ? JSON.parse(analysis.skillGaps as string)
    : []
  const seoKeywords = analysis?.seoKeywords
    ? JSON.parse(analysis.seoKeywords as string)
    : []
  const contentStrategy = analysis?.contentStrategy
    ? JSON.parse(analysis.contentStrategy as string)
    : []
  const industryTrends = analysis?.industryTrends
    ? JSON.parse(analysis.industryTrends as string)
    : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <UserCog size={24} className="text-[#0077B5]" />
            Profile Optimizer
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            AI-powered LinkedIn profile optimization
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => syncMutation.mutate({ userId })}
            disabled={syncMutation.isPending}
          >
            {syncMutation.isPending ? (
              <Loader2 size={14} className="animate-spin mr-2" />
            ) : (
              <RefreshCw size={14} className="mr-2" />
            )}
            Sync LinkedIn
          </Button>
          <Button
            size="sm"
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="bg-[#0077B5] hover:bg-[#005885]"
          >
            {isAnalyzing ? (
              <Loader2 size={14} className="animate-spin mr-2" />
            ) : (
              <Sparkles size={14} className="mr-2" />
            )}
            Analyze
          </Button>
        </div>
      </div>

      {/* Current Profile */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-full bg-[#0077B5] flex items-center justify-center flex-shrink-0">
              {profile?.avatar ? (
                <img src={profile.avatar} alt="" className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="text-white text-xl font-bold">
                  {profile?.name?.charAt(0) || 'U'}
                </span>
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {profile?.name || 'Your Profile'}
              </h2>
              <p className="text-sm text-gray-500">{profile?.headline || 'No headline set'}</p>
              {profile?.industry && (
                <Badge variant="outline" className="mt-2 text-xs">
                  {profile.industry}
                </Badge>
              )}
              {profile?.expertiseAreas && (
                <div className="flex gap-1 flex-wrap mt-2">
                  {JSON.parse(profile.expertiseAreas as string).map((area: string) => (
                    <Badge key={area} variant="secondary" className="text-xs">
                      {area}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : analysis ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Headline Suggestions */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Target size={16} className="text-[#0077B5]" />
                Headline Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {headlineSuggestions.length > 0 ? (
                headlineSuggestions.map((h: string, i: number) => (
                  <div key={i} className="p-2 rounded bg-blue-50 dark:bg-blue-900/20 text-sm text-gray-800 dark:text-gray-200">
                    <span className="text-[#0077B5] font-bold mr-2">{i + 1}.</span>
                    {h}
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-400">No suggestions yet. Run analysis.</p>
              )}
            </CardContent>
          </Card>

          {/* SEO Keywords */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Hash size={16} className="text-emerald-500" />
                SEO Keywords
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {seoKeywords.length > 0 ? (
                  seoKeywords.map((kw: string) => (
                    <Badge key={kw} variant="secondary" className="text-xs">
                      {kw}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-gray-400">No keywords yet. Run analysis.</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Content Strategy */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Lightbulb size={16} className="text-amber-500" />
                Content Strategy
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {contentStrategy.length > 0 ? (
                contentStrategy.map((s: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-300">{s}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-400">No strategy yet. Run analysis.</p>
              )}
            </CardContent>
          </Card>

          {/* Industry Trends */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp size={16} className="text-rose-500" />
                Industry Trends
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {industryTrends.length > 0 ? (
                industryTrends.map((t: string, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <TrendingUp size={14} className="text-rose-500 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-300">{t}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-400">No trends yet. Run analysis.</p>
              )}
            </CardContent>
          </Card>

          {/* Skill Gaps */}
          <Card className="border-0 shadow-sm md:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap size={16} className="text-purple-500" />
                Skill Gaps & Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {skillGaps.length > 0 ? (
                  skillGaps.map((skill: string) => (
                    <div
                      key={skill}
                      className="p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 text-sm text-purple-800 dark:text-purple-300"
                    >
                      {skill}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-400 col-span-full">No skill gaps identified yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-12 text-center">
            <Wand2 size={48} className="mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No analysis yet
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Run an AI analysis to get profile optimization suggestions
            </p>
            <Button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="bg-[#0077B5] hover:bg-[#005885]"
            >
              {isAnalyzing ? (
                <Loader2 size={16} className="animate-spin mr-2" />
              ) : (
                <Sparkles size={16} className="mr-2" />
              )}
              Run Analysis
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
