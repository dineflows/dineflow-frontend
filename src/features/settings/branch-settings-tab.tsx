"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Field } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useBranch, type Branch } from "@/features/branches/branch-context";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import type { BranchSettings, Hours } from "@/types/settings";
import { getBranchSettings, putBranchSettings, settingsKeys } from "./api";
import { cleanHours, sameHours, validateHours } from "./hours";
import { HoursEditor } from "./hours-editor";

function ReceiptPreview({
  header,
  footer,
  width,
  showTax,
}: {
  header: string;
  footer: string;
  width: 58 | 80;
  showTax: boolean;
}) {
  return (
    <div
      className={cn(
        "w-full rounded-md border bg-white p-3 font-mono text-xs text-black shadow-sm",
        width === 58 ? "max-w-[230px]" : "max-w-[310px]",
      )}
      aria-label="Receipt preview"
    >
      <p className="whitespace-pre-wrap text-center font-semibold">
        {header || "Your restaurant"}
      </p>

      <hr className="my-2 border-dashed" />

      <div className="flex justify-between">
        <span>2 x Fried Rice</span>
        <span>1,900.00</span>
      </div>

      <div className="flex justify-between">
        <span>Fresh Lime</span>
        <span>350.00</span>
      </div>

      <hr className="my-2 border-dashed" />

      {showTax && (
        <div className="flex justify-between">
          <span>Tax</span>
          <span>337.50</span>
        </div>
      )}

      <div className="flex justify-between font-semibold">
        <span>Total</span>
        <span>2,587.50</span>
      </div>

      <hr className="my-2 border-dashed" />

      <p className="whitespace-pre-wrap text-center">
        {footer || "Thank you!"}
      </p>
    </div>
  );
}

function BranchSettingsForm({
  branch,
  initial,
  canEdit,
}: {
  branch: Branch;
  initial: BranchSettings;
  canEdit: boolean;
}) {
  const queryClient = useQueryClient();

  const [phone, setPhone] = useState(initial.phone ?? "");
  const [hours, setHours] = useState<Hours>(initial.business_hours ?? {});
  const [header, setHeader] = useState(initial.receipt_header ?? "");
  const [footer, setFooter] = useState(initial.receipt_footer ?? "");
  const [width, setWidth] = useState<58 | 80>(initial.receipt_paper_width);
  const [showTax, setShowTax] = useState(initial.receipt_show_tax_breakdown);

  const hourErrors = validateHours(hours);

  const dirty =
    phone.trim() !== (initial.phone ?? "") ||
    !sameHours(hours, initial.business_hours ?? {}) ||
    header !== (initial.receipt_header ?? "") ||
    footer !== (initial.receipt_footer ?? "") ||
    width !== initial.receipt_paper_width ||
    showTax !== initial.receipt_show_tax_breakdown;

  const mutation = useMutation({
    mutationFn: () =>
      putBranchSettings(branch.id, {
        phone: phone.trim() || undefined,
        business_hours: cleanHours(hours),
        receipt_header: header.trim() || undefined,
        receipt_footer: footer.trim() || undefined,
        receipt_paper_width: width,
        receipt_show_tax_breakdown: showTax,
      }),
    onSuccess: () => {
      toast.success(`Saved settings for ${branch.name}`);
      queryClient.invalidateQueries({
        queryKey: settingsKeys.branch(branch.id),
      });
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) toast.error(errorMessage(err));
    },
  });

  const hasHourErrors = Object.keys(hourErrors).length > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!hasHourErrors) mutation.mutate();
      }}
      className="space-y-8"
      noValidate
    >
      {mutation.error instanceof ApiError && (
        <Alert variant="destructive">
          <AlertDescription>{mutation.error.message}</AlertDescription>
        </Alert>
      )}

      <fieldset disabled={!canEdit} className="m-0 min-w-0 space-y-8 border-0 p-0">
        <section className="max-w-md space-y-4">
          <h3 className="font-medium">Branch phone</h3>

          <Field
            id="branch_phone"
            label="Phone shown on receipts"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </section>

        <section className="space-y-3">
          <div>
            <h3 className="font-medium">Business hours</h3>

            <p className="text-sm text-muted-foreground">
              Local branch time. A period cannot cross midnight: for late
              nights use 18:00 to 23:59, then the next day from 00:00.
            </p>
          </div>

          <HoursEditor value={hours} onChange={setHours} errors={hourErrors} />
        </section>

        <section className="grid gap-6 md:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <h3 className="font-medium">Receipt</h3>

            <div className="space-y-1.5">
              <Label htmlFor="receipt_header">Header</Label>

              <textarea
                id="receipt_header"
                maxLength={200}
                rows={2}
                className="w-full rounded-md border bg-transparent px-3 py-2 text-sm disabled:opacity-50"
                value={header}
                onChange={(e) => setHeader(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="receipt_footer">Footer</Label>

              <textarea
                id="receipt_footer"
                maxLength={200}
                rows={2}
                className="w-full rounded-md border bg-transparent px-3 py-2 text-sm disabled:opacity-50"
                value={footer}
                onChange={(e) => setFooter(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="paper_width">Paper width</Label>

              <Select
                value={String(width)}
                onValueChange={(v) => setWidth(Number(v) as 58 | 80)}
              >
                <SelectTrigger id="paper_width" className="w-40" aria-label="Paper width">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="58">58 mm</SelectItem>
                  <SelectItem value="80">80 mm</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex max-w-sm items-center justify-between rounded-md border p-3">
              <Label htmlFor="show_tax">Show tax breakdown</Label>
              <Switch
                id="show_tax"
                checked={showTax}
                onCheckedChange={setShowTax}
              />
            </div>
          </div>

          <ReceiptPreview
            header={header}
            footer={footer}
            width={width}
            showTax={showTax}
          />
        </section>
      </fieldset>

      {canEdit ? (
        <div className="flex items-center gap-3">
          <Button
            type="submit"
            disabled={!dirty || hasHourErrors || mutation.isPending}
          >
            {mutation.isPending ? "Saving..." : "Save changes"}
          </Button>

          {hasHourErrors && (
            <span className="text-sm text-destructive">
              Fix the opening hours first.
            </span>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only an Owner or Manager can change branch settings.
        </p>
      )}
    </form>
  );
}

export function BranchSettingsTab({ canEdit }: { canEdit: boolean }) {
  const { branches, branch: current, isLoading } = useBranch();
  const active = branches.filter((b) => b.is_active);

  const [chosenId, setChosenId] = useState<string | null>(null);

  const branch = active.find((b) => b.id === chosenId) ?? current;

  const settings = useQuery({
    queryKey: settingsKeys.branch(branch?.id ?? ""),
    queryFn: () => getBranchSettings(branch!.id),
    enabled: !!branch,
  });

  if (isLoading) return <Skeleton className="h-72" />;

  if (!branch) {
    return (
      <p className="text-sm text-muted-foreground">
        You do not have access to any branch.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {active.length > 1 && (
        <div className="flex items-center gap-3">
          <Label htmlFor="settings_branch">Branch</Label>

          <Select value={branch.id} onValueChange={setChosenId}>
            <SelectTrigger id="settings_branch" className="w-56" aria-label="Branch">
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              {active.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {settings.isLoading ? (
        <Skeleton className="h-72" />
      ) : settings.isError || !settings.data ? (
        <Button variant="outline" onClick={() => settings.refetch()}>
          Could not load branch settings. Try again
        </Button>
      ) : (
        <BranchSettingsForm
          key={`${branch.id}:${JSON.stringify(settings.data)}`}
          branch={branch}
          initial={settings.data}
          canEdit={canEdit}
        />
      )}
    </div>
  );
}
