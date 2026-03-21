import fs from 'fs';

let content = fs.readFileSync('src/layouts/DashboardLayout.tsx', 'utf-8');

// Add tooltip imports
if (!content.includes('Tooltip')) {
  content = content.replace(
    "import { Badge } from '@/components/ui/badge';",
    "import { Badge } from '@/components/ui/badge';\nimport { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';"
  );
}

// Wrap Menu button
content = content.replace(
  /<Button\s+variant="ghost"\s+size="icon"\s+onClick=\{\(\) => setSidebarOpen\(!sidebarOpen\)\}\s*>\s*<Menu className="h-5 w-5" \/>\s*<\/Button>/g,
  `<Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{sidebarOpen ? "Close sidebar" : "Open sidebar"}</p>
            </TooltipContent>
          </Tooltip>`
);

// Wrap Notifications button
content = content.replace(
  /<Button variant="ghost" size="icon" className="relative">\s*<Bell className="h-5 w-5" \/>\s*<Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center">\s*3\s*<\/Badge>\s*<\/Button>/g,
  `<Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" aria-label="View notifications">
                <Bell className="h-5 w-5" />
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center">
                  3
                </Badge>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>View notifications</p>
            </TooltipContent>
          </Tooltip>`
);

fs.writeFileSync('src/layouts/DashboardLayout.tsx', content);
