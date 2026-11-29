import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/features/auth/require-auth";
import { BranchProvider } from "@/features/branches/branch-context";
import { LiveUpdates } from "@/features/live/live-updates";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <BranchProvider>
        <LiveUpdates>
          <AppShell>{children}</AppShell>
        </LiveUpdates>
      </BranchProvider>
    </RequireAuth>
  );
}
