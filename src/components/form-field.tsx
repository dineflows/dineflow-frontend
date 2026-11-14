import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = { id: string; label: string; error?: string } & React.ComponentProps<typeof Input>;

export function Field({ id, label, error, ...props }: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
