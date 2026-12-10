import { useState } from "react";
import { Loader2, Mail, Phone, Save, Store, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  useCreateShopProfile,
  useShopProfile,
  useUpdateShopProfile,
} from "@/hooks/useKhataData";
import type { ShopRecord } from "@/types/khata";

interface SettingsPageProps {
  userEmail: string;
}

interface ShopProfileFormProps {
  shop: ShopRecord | null;
  userEmail: string;
}

export default function SettingsPage({ userEmail }: SettingsPageProps) {
  const { data: shop, isLoading, error } = useShopProfile();

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6">
        <h2 className="font-semibold">Unable to load shop profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : "Shop profile could not be loaded."}
        </p>
      </div>
    );
  }

  const formKey = shop
    ? JSON.stringify([shop.id, shop.name, shop.owner_name, shop.phone])
    : "new-shop";

  return <ShopProfileForm key={formKey} shop={shop ?? null} userEmail={userEmail} />;
}

function ShopProfileForm({ shop, userEmail }: ShopProfileFormProps) {
  const createMutation = useCreateShopProfile();
  const updateMutation = useUpdateShopProfile();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const [shopName, setShopName] = useState(shop?.name ?? "");
  const [ownerName, setOwnerName] = useState(shop?.owner_name ?? "");
  const [phone, setPhone] = useState(shop?.phone ?? "");

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedShopName = shopName.trim();
    if (!trimmedShopName) {
      toast.error("Shop name is required.");
      return;
    }

    try {
      const details = {
        name: trimmedShopName,
        owner_name: ownerName.trim() || null,
        phone: phone.trim() || null,
      };

      if (shop) {
        await updateMutation.mutateAsync({ shopId: shop.id, updates: details });
        toast.success("Shop profile updated successfully.");
      } else {
        await createMutation.mutateAsync(details);
        toast.success("Shop created successfully.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update shop profile.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          {shop ? "Shop Profile" : "Create Your Shop"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {shop
            ? "Manage your shop information and owner details."
            : "Choose a name for your shop to get started."}
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="overflow-hidden rounded-xl border bg-card"
      >
        <div className="space-y-6 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Store className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold">Business Information</h3>
              <p className="text-xs text-muted-foreground">
                Your shop&apos;s identity and contact details.
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="shopName">Shop Name *</Label>
            <Input
              id="shopName"
              placeholder="e.g. Ahmed General Store"
              value={shopName}
              onChange={(event) => setShopName(event.target.value)}
              required
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ownerName">Owner Name</Label>
            <div className="relative">
              <UserRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="ownerName"
                className="pl-9"
                placeholder="Your full name"
                value={ownerName}
                onChange={(event) => setOwnerName(event.target.value)}
                maxLength={100}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Shop Phone Number</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="phone"
                type="tel"
                className="pl-9"
                placeholder="e.g. 923001234567"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={20}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Include your country code, e.g. 92 for Pakistan.
            </p>
          </div>
        </div>

        <Separator />

        <div className="space-y-4 bg-muted/20 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Mail className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium">Account Email</p>
              <p className="truncate text-xs text-muted-foreground">
                {userEmail}
              </p>
            </div>
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              Read only
            </span>
          </div>
        </div>

        <div className="flex justify-end border-t p-5 sm:px-6">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            {isSaving
              ? shop
                ? "Saving..."
                : "Creating..."
              : shop
                ? "Save Changes"
                : "Create Shop"}
          </Button>
        </div>
      </form>
    </div>
  );
}
