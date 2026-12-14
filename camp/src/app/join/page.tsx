import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { JoinRoomClient } from "@/components/join-room-client";

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFBFD]">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        </div>
      }
    >
      <JoinRoomClient />
    </Suspense>
  );
}
