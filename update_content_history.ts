import fs from 'fs';

let content = fs.readFileSync('src/pages/ContentHistory.tsx', 'utf-8');

// 1. Add imports
content = content.replace(
  "import { FileText, Calendar, BarChart3, ExternalLink } from 'lucide-react';",
  "import { FileText, Calendar, BarChart3, ExternalLink } from 'lucide-react';\nimport { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';"
);

// 2. Add tooltip around Button
content = content.replace(
  /<Button variant="ghost" size="icon">\s*<ExternalLink className="h-4 w-4" \/>\s*<\/Button>/g,
  `<Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="View original content">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>View original content</p>
                      </TooltipContent>
                    </Tooltip>`
);

fs.writeFileSync('src/pages/ContentHistory.tsx', content);
