const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "DineFlow";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <div className="text-2xl font-semibold">{appName}</div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
