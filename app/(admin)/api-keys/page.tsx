"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiKeysTable } from "@/features/api-keys/components/ApiKeysTable";
import { CreateKeyDialog } from "@/features/api-keys/components/CreateKeyDialog";
import { NewKeyDialog } from "@/features/api-keys/components/NewKeyDialog";
import { RevokeKeyDialog } from "@/features/api-keys/components/RevokeKeyDialog";
import { useApiKeys, useCreateApiKey, useRevokeApiKey } from "@/features/api-keys/hooks";
import { usePartners } from "@/features/partners/hooks";
import { usePermissionList } from "@/features/rbac/hooks";
import { usePermissions } from "@/hooks/usePermissions";
import type { ApiKey, CreateKeyInput } from "@/types/api-key";

function ApiKeysContent() {
  const { partners } = usePartners();
  const { permissions: granted } = usePermissions();
  const [partnerId, setPartnerId] = useState("");
  useEffect(() => {
    if (!partnerId && partners.length > 0) setPartnerId(partners[0].id);
  }, [partners, partnerId]);

  const { data: keys, isLoading, error, refresh } = useApiKeys(partnerId || undefined);
  const {
    create,
    isSaving: isCreating,
    error: createError,
  } = useCreateApiKey(partnerId || undefined);
  const {
    revoke,
    isSaving: isRevoking,
    error: revokeError,
  } = useRevokeApiKey(partnerId || undefined);
  const { data: permissionCatalog } = usePermissionList();

  const [creating, setCreating] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null);

  const canCreate = granted.includes("console:create_api_key");
  const canRevoke = granted.includes("console:revoke_api_key");

  const onCreate = async (input: CreateKeyInput) => {
    const created = await create(input);
    setCreating(false);
    setSecret(created.key);
    await refresh();
  };

  const onConfirmRevoke = async () => {
    if (!revokeTarget) return;
    await revoke(revokeTarget.id);
    setRevokeTarget(null);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="API keys"
        description="Keys let other systems call Talko and OtobaAI on a partner's behalf. Each key works only on the products and scopes you grant."
        actions={
          <>
            {partners.length > 1 && (
              <NativeSelect
                aria-label="Partner"
                value={partnerId}
                onChange={(event) => setPartnerId(event.target.value)}
              >
                {partners.map((partner) => (
                  <NativeSelectOption key={partner.id} value={partner.id}>
                    {partner.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
            <Button
              type="button"
              disabled={!canCreate}
              title={canCreate ? undefined : "You do not have permission to create keys"}
              onClick={() => setCreating(true)}
            >
              <Plus className="size-4" aria-hidden="true" />
              New key
            </Button>
          </>
        }
      />

      {(error || revokeError) && (
        <Alert variant="destructive">
          <AlertDescription>{error ?? revokeError}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Keys for this partner</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2" aria-label="Loading keys">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !keys || keys.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No API keys yet</EmptyTitle>
                <EmptyDescription>Create a key to let another system connect.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ApiKeysTable keys={keys} canManage={canRevoke} onRevoke={setRevokeTarget} />
          )}
        </CardContent>
      </Card>

      <CreateKeyDialog
        open={creating}
        permissions={permissionCatalog ?? []}
        isSaving={isCreating}
        error={createError}
        onCreate={onCreate}
        onClose={() => setCreating(false)}
      />
      <NewKeyDialog secret={secret} onClose={() => setSecret(null)} />
      <RevokeKeyDialog
        target={revokeTarget}
        isSaving={isRevoking}
        onConfirm={() => void onConfirmRevoke()}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
}

export default function ApiKeysPage() {
  return (
    <ProtectedRoute requiredPermission="console:list_api_keys">
      <ApiKeysContent />
    </ProtectedRoute>
  );
}
