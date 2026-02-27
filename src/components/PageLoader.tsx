import { Spinner } from "@/components/ui/spinner";

export default function PageLoader() {
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center">
      <Spinner className="size-8 text-muted-foreground" />
    </div>
  );
}
