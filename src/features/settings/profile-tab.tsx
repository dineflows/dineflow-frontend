"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useProfile, type Profile } from "@/features/profile/use-profile";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { apiFieldErrors, zodFieldErrors } from "@/lib/forms";
import { updateProfile } from "./api";
import { LogoField } from "./logo-field";

const schema = z.object({
  display_name: z.string().trim().max(100, "At most 100 characters"),
  phone: z.string().trim().max(30, "At most 30 characters"),
  email: z.string().trim().max(254, "At most 254 characters").refine(
    (v) => v === "" || z.string().email().safeParse(v).success,
    "Enter a valid email",
  ),
  address: z.string().trim().max(300, "At most 300 characters"),
  website: z.string().trim().max(200, "At most 200 characters").refine(
    (v) => v === "" || z.string().url().safeParse(v).success,
    "Enter a full web address like https://example.com",
  ),
});

export function ProfileTab({ canEdit }: { canEdit: boolean }) {
  const { data: profile, isLoading, isError, refetch } = useProfile();

  if (isLoading) return <Skeleton className="h-72" />;

  if (isError || !profile) {
    return (
      <Button variant="outline" onClick={() => refetch()}>
        Could not load the profile. Try again
      </Button>
    );
  }

  return <ProfileForm key={JSON.stringify(profile)} profile={profile} canEdit={canEdit} />;
}

function ProfileForm({ profile, canEdit }: { profile: Profile; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const saved = {
    display_name: profile.display_name ?? "",
    phone: profile.phone ?? "",
    email: profile.email ?? "",
    address: profile.address ?? "",
    website: profile.website ?? "",
  };
  const [values, setValues] = useState(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const dirty = (Object.keys(values) as (keyof typeof values)[]).some(
    (k) => values[k].trim() !== saved[k],
  );

  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof schema>) => updateProfile(v),
    onSuccess: () => {
      toast.success("Profile saved");
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (err) => {
      setErrors(apiFieldErrors(err));
      if (!(err instanceof ApiError)) toast.error(errorMessage(err));
    },
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }

    setErrors({});
    mutation.mutate(parsed.data);
  }

  const set = (key: keyof typeof values, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const serverMessage =
    mutation.error instanceof ApiError && Object.keys(errors).length === 0
      ? mutation.error.message
      : null;

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-6" noValidate>
      {serverMessage && (
        <Alert variant="destructive">
          <AlertDescription>{serverMessage}</AlertDescription>
        </Alert>
      )}

      <dl className="grid gap-3 rounded-md border p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Restaurant</dt>
          <dd className="font-medium">{profile.name}</dd>
        </div>

        <div>
          <dt className="text-muted-foreground">Account name</dt>
          <dd className="font-medium">{profile.slug}</dd>
        </div>

        <div>
          <dt className="text-muted-foreground">Base currency</dt>
          <dd className="font-medium">{profile.base_currency}</dd>
        </div>
      </dl>

      <LogoField logoUrl={profile.logo_url} canEdit={canEdit} />

      <fieldset disabled={!canEdit} className="m-0 min-w-0 space-y-4 border-0 p-0">
        <Field
          id="display_name"
          label="Display name"
          placeholder={profile.name}
          value={values.display_name}
          onChange={(e) => set("display_name", e.target.value)}
          error={errors.display_name}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="profile_phone"
            label="Phone"
            type="tel"
            value={values.phone}
            onChange={(e) => set("phone", e.target.value)}
            error={errors.phone}
          />

          <Field
            id="profile_email"
            label="Email"
            type="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            error={errors.email}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile_address">Address</Label>
          <Textarea
            id="profile_address"
            value={values.address}
            onChange={(e) => set("address", e.target.value)}
          />
          {errors.address && (
            <p className="text-sm text-destructive">{errors.address}</p>
          )}
        </div>

        <Field
          id="profile_website"
          label="Website"
          placeholder="https://example.com"
          value={values.website}
          onChange={(e) => set("website", e.target.value)}
          error={errors.website}
        />
      </fieldset>

      {canEdit ? (
        <Button type="submit" disabled={!dirty || mutation.isPending}>
          {mutation.isPending ? "Saving..." : "Save changes"}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only the Owner can change the restaurant profile.
        </p>
      )}
    </form>
  );
}
