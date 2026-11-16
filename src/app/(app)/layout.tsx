import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/features/auth/require-auth";
import { BranchProvider } from "@/features/branches/branch-context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <BranchProvider>
        <AppShell>{children}</AppShell>
      </BranchProvider>
    </RequireAuth>
  );
}
