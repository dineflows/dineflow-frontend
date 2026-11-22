"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";

import { AuthImage } from "@/components/auth-image";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { IMAGE_TYPES, validateImage } from "./image";

type Props = {
  currentUrl: string | null; // saved image of the item (edit mode)
  file: File | null; // newly chosen file, uploaded when the form is saved
  removeCurrent: boolean;
  onFile: (file: File | null) => void;
  onRemoveCurrent: (remove: boolean) => void;
};

export function ImageField({ currentUrl, file, removeCurrent, onFile, onRemoveCurrent }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{ file: File; url: string } | null>(null);

  useEffect(() => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewState({ file, url: reader.result });
      }
    };
    reader.readAsDataURL(file);

    return () => reader.abort();
  }, [file]);

  const preview = previewState?.file === file ? previewState.url : null;
  const hasImage = !!file || (!!currentUrl && !removeCurrent);
  const placeholder = <ImageIcon className="size-6 text-muted-foreground" aria-hidden />;

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    e.target.value = ""; // allow choosing the same file again
    if (!picked) return;
    const problem = validateImage(picked);
    setError(problem);
    if (!problem) {
      onFile(picked);
      onRemoveCurrent(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label>Photo (optional)</Label>
      <div className="flex items-center gap-3">
        <div className="flex size-20 items-center justify-center overflow-hidden rounded-md border bg-muted">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Selected photo" className="size-full object-cover" />
          ) : currentUrl && !removeCurrent ? (
            <AuthImage key={currentUrl} src={currentUrl} alt="Current photo" className="size-full object-cover" fallback={placeholder} />
          ) : (
            placeholder
          )}
        </div>
        <div className="space-y-1">
          <input ref={inputRef} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" onChange={onPick} />
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
              {hasImage ? "Replace" : "Upload"}
            </Button>
            {hasImage && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  onFile(null);
                  onRemoveCurrent(true);
                  setError(null);
                }}
              >
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 5 MB</p>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      </div>
    </div>
  );
}