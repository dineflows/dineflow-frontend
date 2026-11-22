"use client";

import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBaseCurrency } from "@/features/profile/use-profile";
import type { MenuItem } from "@/types/menu";
import { getItemDetail, menuKeys } from "./api";
import { AddOnsTab } from "./addons-tab";
import { BranchesTab } from "./branches-tab";
import { VariantsTab } from "./variants-tab";

type Props = { item: MenuItem | null; onOpenChange: (open: boolean) => void };

export function ItemOptionsSheet({ item, onOpenChange }: Props) {
  const currency = useBaseCurrency();
  const detail = useQuery({
    queryKey: menuKeys.item(item?.id ?? ""),
    queryFn: () => getItemDetail(item!.id),
    enabled: !!item,
  });

  return (
    <Sheet open={!!item} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{item?.name}</SheetTitle>
          <SheetDescription>Variants, add-ons and branch settings</SheetDescription>
        </SheetHeader>

        {item && (
          <Tabs defaultValue="variants" className="px-4 pb-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="variants">Variants</TabsTrigger>
              <TabsTrigger value="addons">Add-ons</TabsTrigger>
              <TabsTrigger value="branches">Branches</TabsTrigger>
            </TabsList>

            <TabsContent value="variants" className="mt-4">
              {detail.isLoading ? (
                <Skeleton className="h-32" />
              ) : detail.isError ? (
                <Button variant="outline" onClick={() => detail.refetch()}>
                  Could not load. Try again
                </Button>
              ) : (
                <VariantsTab itemId={item.id} variants={detail.data?.variants ?? []} currency={currency} />
              )}
            </TabsContent>

            <TabsContent value="addons" className="mt-4">
              {detail.isLoading ? (
                <Skeleton className="h-32" />
              ) : detail.isError ? (
                <Button variant="outline" onClick={() => detail.refetch()}>
                  Could not load. Try again
                </Button>
              ) : (
                <AddOnsTab
                  key={`${item.id}:${(detail.data?.add_ons ?? []).map((a) => a.id).sort().join(",")}`}
                  itemId={item.id}
                  linked={detail.data?.add_ons ?? []}
                  currency={currency}
                />
              )}
            </TabsContent>

            <TabsContent value="branches" className="mt-4">
              <BranchesTab item={item} currency={currency} />
            </TabsContent>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}
