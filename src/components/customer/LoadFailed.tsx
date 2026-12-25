import { WifiOff } from "lucide-react";
import { Empty } from "@/components/Empty";

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <Empty
      icon={WifiOff}
      title="We couldn't load this"
      hint="Check your internet and try again."
      action={<button onClick={onRetry} className="btn-primary">Try again</button>}
    />
  );
}
