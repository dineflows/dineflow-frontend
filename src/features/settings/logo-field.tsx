"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { AuthImage } from "@/components/auth-image";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { IMAGE_TYPES, validateImage } from "@/features/menu/image";
import { errorMessage } from "@/lib/errors";
import { deleteLogo, uploadLogo } from "./api";

export function LogoField({ logoUrl, canEdit }: { logoUrl: string | null; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["profile"] });

  const upload = useMutation({
    mutationFn: (file: File) => uploadLogo(file),
    onSuccess: () => {
      toast.success("Logo updated");
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: deleteLogo,
    onSuccess: () => {
      toast.success("Logo removed");
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!file) return;

    const problem = validateImage(file);
    setError(problem);

    if (!problem) upload.mutate(file);
  }

  const busy = upload.isPending || remove.isPending;

  return (
    <div className="space-y-2">
      <Label>Logo</Label>

      <div className="flex items-center gap-4">
        <div className="flex size-24 items-center justify-center overflow-hidden rounded-md border bg-muted">
          <AuthImage
            key={logoUrl}
            src={logoUrl}
            alt="Restaurant logo"
            className="size-full object-contain"
            fallback={<ImageIcon className="size-7 text-muted-foreground" aria-hidden />}
          />
        </div>

        {canEdit && (
          <div className="space-y-1">
            <input
              ref={inputRef}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              className="hidden"
              onChange={onPick}
            />

            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              >
                {upload.isPending ? "Uploading..." : logoUrl ? "Replace" : "Upload"}
              </Button>

              {logoUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => remove.mutate()}
                >
                  Remove
                </Button>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              JPEG, PNG or WebP, up to 5 MB. Saved immediately.
            </p>

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
