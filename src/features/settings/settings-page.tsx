"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCan } from "@/features/auth/can";
import { BranchSettingsTab } from "./branch-settings-tab";
import { ProfileTab } from "./profile-tab";
import { TaxRatesTab } from "./tax-rates-tab";

export function SettingsPage() {
  const { can } = useCan();

  const isOwner = can("tenant.manage");
  const canEditBranch = can("settings.manage");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Restaurant profile, branch hours and receipts, and taxes.
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="branches">Branches</TabsTrigger>
          <TabsTrigger value="taxes">Tax rates</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6">
          <ProfileTab canEdit={isOwner} />
        </TabsContent>

        <TabsContent value="branches" className="mt-6">
          <BranchSettingsTab canEdit={canEditBranch} />
        </TabsContent>

        <TabsContent value="taxes" className="mt-6">
          <TaxRatesTab canEdit={isOwner} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
