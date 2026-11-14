"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/features/auth/use-session";

export default function HomePage() {
  const { data } = useSession();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Welcome{data ? `, ${data.full_name}` : ""}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex flex-wrap gap-2">
            {data?.roles.map((role) => (
              <Badge key={role} variant="secondary">{role}</Badge>
            ))}
          </div>
          <p className="text-muted-foreground">
            {data?.email} · {data?.permissions.length ?? 0} permissions
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
