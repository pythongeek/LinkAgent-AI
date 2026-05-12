import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trpc } from "@/providers/trpc";
import { useState } from "react";

export default function Login() {
  const [loading, setLoading] = useState(false);
  const trpcUtils = trpc.useUtils();

  const handleLinkedInLogin = async () => {
    try {
      setLoading(true);
      const redirectUri = `${window.location.origin}/api/auth/linkedin/callback`;
      // Use a random string for state in production, but this works for now
      const state = btoa(redirectUri);
      
      const { url } = await trpcUtils.linkedin.authUrl.fetch({
        redirectUri,
        state
      });
      
      window.location.href = url;
    } catch (error) {
      console.error("Failed to get LinkedIn auth URL", error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle>Welcome</CardTitle>
        </CardHeader>
        <CardContent>
          <Button
            className="w-full"
            size="lg"
            onClick={handleLinkedInLogin}
            disabled={loading}
          >
            {loading ? "Connecting..." : "Sign in with LinkedIn"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
