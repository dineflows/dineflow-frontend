"use client";

import { useState } from "react";
import { refreshSession } from "@/lib/auth-refresh";

/**
 * Images are private: the browser sends the session cookie to our proxy. If the access
 * token expired meanwhile the request fails once, so we refresh the session and retry.
 * Give it key={src} so state resets when the image changes.
 */
export function AuthImage({
  src,
  alt,
  className,
  fallback,
}: {
  src: string | null;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  if (!src || failed) return <>{fallback}</>;
  const url = attempt > 0 ? `${src}${src.includes("?") ? "&" : "?"}r=${attempt}` : src;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      className={className}
      loading="lazy"
      onError={async () => {
        if (attempt === 0 && (await refreshSession())) setAttempt(1);
        else setFailed(true);
      }}
    />
  );
}