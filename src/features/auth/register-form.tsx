"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { Field } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api-client";
import { apiFieldErrors, slugify, zodFieldErrors } from "@/lib/forms";
import { register } from "./api";

const schema = z
  .object({
    restaurant_name: z.string().trim().min(2, "At least 2 characters").max(100),
    slug: z
      .string()
      .min(3, "At least 3 characters")
      .max(50)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only"),
    currency: z.string().length(3),
    owner_name: z.string().trim().min(2, "At least 2 characters").max(100),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters").max(128),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

const CURRENCIES = ["LKR", "USD", "EUR", "GBP", "INR"];

export function RegisterForm() {
  const [values, setValues] = useState({
    restaurant_name: "",
    slug: "",
    currency: "LKR",
    owner_name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: register,
    onError: (error) => setErrors(apiFieldErrors(error)),
  });

  function setValue(key: keyof typeof values, value: string) {
    setValues((current) => {
      const next = { ...current, [key]: value };
      if (key === "restaurant_name" && !slugTouched) next.slug = slugify(value);
      return next;
    });
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    const { restaurant_name, slug, currency, owner_name, email, password } = parsed.data;
    mutation.mutate({ restaurant_name, slug, currency, owner_name, email, password });
  }

  if (mutation.isSuccess) {
    const active = mutation.data.status === "active";
    return (
      <Card>
        <CardHeader>
          <CardTitle>{active ? "Restaurant created" : "Registration received"}</CardTitle>
          <CardDescription>
            {active
              ? "Your account is ready. Sign in to continue."
              : "Your restaurant is awaiting approval. You will be able to sign in once it is approved."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button render={<Link href="/login" />} className="w-full">
            Go to sign in
          </Button>
        </CardContent>
      </Card>
    );
  }

  const formError =
    mutation.error instanceof ApiError && Object.keys(errors).length === 0
      ? mutation.error.message
      : mutation.error && !(mutation.error instanceof ApiError)
        ? "Something went wrong"
        : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your restaurant account</CardTitle>
        <CardDescription>You will be the Owner and can add staff afterwards.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <Field
            id="restaurant_name"
            label="Restaurant name"
            value={values.restaurant_name}
            onChange={(event) => setValue("restaurant_name", event.target.value)}
            error={errors.restaurant_name}
          />
          <Field
            id="slug"
            label="Restaurant URL name"
            value={values.slug}
            onChange={(event) => {
              setSlugTouched(true);
              setValue("slug", event.target.value);
            }}
            error={errors.slug}
          />
          <div className="space-y-1.5">
            <Label htmlFor="currency">Currency</Label>
            <select
              id="currency"
              name="currency"
              value={values.currency}
              onChange={(event) => setValue("currency", event.target.value)}
              className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            >
              {CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </div>
          <Field
            id="owner_name"
            label="Your name"
            value={values.owner_name}
            onChange={(event) => setValue("owner_name", event.target.value)}
            error={errors.owner_name}
          />
          <Field
            id="email"
            label="Email"
            type="email"
            autoComplete="username"
            value={values.email}
            onChange={(event) => setValue("email", event.target.value)}
            error={errors.email}
          />
          <Field
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(event) => setValue("password", event.target.value)}
            error={errors.password}
          />
          <Field
            id="confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            value={values.confirm}
            onChange={(event) => setValue("confirm", event.target.value)}
            error={errors.confirm}
          />
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? "Creating..." : "Create account"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="underline">
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
