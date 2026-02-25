import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { contentApi } from '../services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { FileText, Calendar, BarChart3, Copy, Check } from 'lucide-react';

interface Content {
  id: string;
  contentType: string;
  status: string;
  engagementPrediction?: number;
  title?: string;
  body: string;
  content?: string;
  createdAt: string;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Content copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy content');
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" onClick={handleCopy} aria-label="Copy to clipboard">
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{copied ? 'Copied!' : 'Copy to clipboard'}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default function ContentHistory() {
  const { data: contents, isLoading } = useQuery({
    queryKey: ['contentHistory'],
    queryFn: () => contentApi.getAll({ limit: 50 }).then((res) => res.data.contents),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Content</h1>
        <p className="text-muted-foreground">View and manage your generated content</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex gap-2 mb-2">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : contents?.length > 0 ? (
        <div className="space-y-4">
          {contents.map((content: Content) => (
            <Card key={content.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 pr-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline">{content.contentType}</Badge>
                      <Badge
                        variant={content.status === 'published' ? 'default' : 'secondary'}
                      >
                        {content.status}
                      </Badge>
                      {content.engagementPrediction && (
                        <Badge variant="outline" className="gap-1">
                          <BarChart3 className="h-3 w-3" />
                          {content.engagementPrediction}/100
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-lg mb-1">
                      {content.title || 'Untitled Content'}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {content.body}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {new Date(content.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <CopyButton text={content.body || content.content || ''} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <CardContent>
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No content yet</h3>
            <p className="text-muted-foreground mb-4">
              Start creating content in the Content Studio
            </p>
            <Button asChild>
              <Link to="/content/studio">Create Content</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
