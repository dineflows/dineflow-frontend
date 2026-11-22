"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useCan } from "@/features/auth/can";
import { errorMessage } from "@/lib/errors";
import type { Address } from "@/types/customer";
import { AddressDialog } from "./address-dialog";
import { CustomerDialog } from "./customer-dialog";
import { customerKeys, deleteAddress, deleteCustomer, getCustomer, updateAddress, updateCustomer } from "./api";

type AddressCardProps = {
  address: Address;
  canManage: boolean;
  busy: boolean;
  onMakeDefault: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function AddressCard({ address, canManage, busy, onMakeDefault, onEdit, onDelete }: AddressCardProps) {
  return (
    <li className="space-y-1 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-medium">{address.label}</span>
          {address.is_default && <Badge>Default</Badge>}
        </div>
        {canManage && (
          <div className="flex gap-1">
            {!address.is_default && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={onMakeDefault}>
                Make default
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onEdit}>
              Edit
            </Button>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={onDelete}>
              Delete
            </Button>
          </div>
        )}
      </div>
      <p className="text-sm">{[address.line1, address.line2, address.city, address.postal_code].filter(Boolean).join(", ")}</p>
      {address.instructions && <p className="text-xs text-muted-foreground">Note: {address.instructions}</p>}
    </li>
  );
}

type Props = { customerId: string | null; onOpenChange: (open: boolean) => void };

export function CustomerSheet({ customerId, onOpenChange }: Props) {
  const { can } = useCan();
  const canManage = can("customer.manage");
  const queryClient = useQueryClient();
  const detail = useQuery({
    queryKey: customerKeys.detail(customerId ?? ""),
    queryFn: () => getCustomer(customerId!),
    enabled: !!customerId,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: customerKeys.all });

  const [editing, setEditing] = useState(false);
  const [addressDialog, setAddressDialog] = useState<{ open: boolean; address: Address | null }>({ open: false, address: null });
  const [deletingAddress, setDeletingAddress] = useState<Address | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState(false);

  const toggleActive = useMutation({
    mutationFn: (active: boolean) => updateCustomer(customerId!, { is_active: active }),
    onSuccess: refresh,
    onError: (err) => toast.error(errorMessage(err)),
  });

  const makeDefault = useMutation({
    mutationFn: (a: Address) => updateAddress(customerId!, a.id, { is_default: true }),
    onSuccess: refresh,
    onError: (err) => toast.error(errorMessage(err)),
  });

  const removeAddress = useMutation({
    mutationFn: (a: Address) => deleteAddress(customerId!, a.id),
    onSuccess: () => {
      toast.success("Address deleted");
      setDeletingAddress(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeletingAddress(null);
    },
  });

  const removeCustomer = useMutation({
    mutationFn: () => deleteCustomer(customerId!),
    onSuccess: () => {
      toast.success("Customer deleted");
      setDeletingCustomer(false);
      onOpenChange(false);
      refresh();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeletingCustomer(false);
    },
  });

  const c = detail.data;

  return (
    <Sheet open={!!customerId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{c?.name ?? "Customer"}</SheetTitle>
          <SheetDescription>{c ? <a href={`tel:${c.phone}`} className="underline">{c.phone}</a> : "Loading..."}</SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-6">
          {detail.isLoading ? (
            <Skeleton className="h-40" />
          ) : detail.isError || !c ? (
            <Button variant="outline" onClick={() => detail.refetch()}>
              Could not load the customer. Try again
            </Button>
          ) : (
            <>
              <section className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span>{c.email ?? "–"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Customer since</span>
                  <span>{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                {c.notes && (
                  <p className="rounded-md bg-muted p-3 text-sm">
                    <span className="font-medium">Notes: </span>
                    {c.notes}
                  </p>
                )}
                {canManage && (
                  <div className="flex items-center justify-between rounded-md border p-3">
                    <Label htmlFor="customer_active">Active customer</Label>
                    <Switch
                      id="customer_active"
                      checked={c.is_active}
                      disabled={toggleActive.isPending}
                      onCheckedChange={(v) => toggleActive.mutate(v)}
                    />
                  </div>
                )}
                {!c.is_active && !canManage && <Badge variant="outline">Inactive</Badge>}
                {canManage && (
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                      Edit details
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeletingCustomer(true)}>
                      Delete customer
                    </Button>
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Addresses</h3>
                  {canManage && (
                    <Button size="sm" variant="outline" onClick={() => setAddressDialog({ open: true, address: null })}>
                      <Plus className="size-4" /> Add address
                    </Button>
                  )}
                </div>
                {c.addresses.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No addresses yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {c.addresses.map((a) => (
                      <AddressCard
                        key={a.id}
                        address={a}
                        canManage={canManage}
                        busy={makeDefault.isPending}
                        onMakeDefault={() => makeDefault.mutate(a)}
                        onEdit={() => setAddressDialog({ open: true, address: a })}
                        onDelete={() => setDeletingAddress(a)}
                      />
                    ))}
                  </ul>
                )}
              </section>

              <CustomerDialog open={editing} onOpenChange={setEditing} customer={c} />
              <AddressDialog
                open={addressDialog.open}
                onOpenChange={(open) => setAddressDialog((d) => ({ ...d, open }))}
                customerId={c.id}
                address={addressDialog.address}
                hasOthers={c.addresses.length > (addressDialog.address ? 1 : 0)}
              />
            </>
          )}
        </div>

        <AlertDialog open={!!deletingAddress} onOpenChange={(open) => !open && setDeletingAddress(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this address?</AlertDialogTitle>
              <AlertDialogDescription>
                {deletingAddress?.is_default
                  ? "This is the default address. The oldest remaining address becomes the default."
                  : "Past delivery orders keep their own copy of the address."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => deletingAddress && removeAddress.mutate(deletingAddress)}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={deletingCustomer} onOpenChange={setDeletingCustomer}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {c?.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Customers with order history cannot be deleted. Switch them to inactive instead.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => removeCustomer.mutate()}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}
