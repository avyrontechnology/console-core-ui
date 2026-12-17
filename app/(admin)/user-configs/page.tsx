"use client";

import { useEffect, useMemo, useState } from "react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ConfigFlagList } from "@/features/user-configs/components/ConfigFlagList";
import { useUserConfigs } from "@/features/user-configs/hooks";
import { usePartners } from "@/features/partners/hooks";
import { usePartnerUsers } from "@/features/users/hooks";
import type { UserConfigFlags } from "@/types/user-config";

function UserConfigsContent() {
  const { partners } = usePartners();
  const [partnerId, setPartnerId] = useState("");
  useEffect(() => {
    if (!partnerId && partners.length > 0) setPartnerId(partners[0].id);
  }, [partners, partnerId]);

  const { users: partnerUsers, isLoading: isLoadingPartnerUsers } = usePartnerUsers(
    partnerId || null,
  );

  const [viewUserId, setViewUserId] = useState("");
  const [search, setSearch] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  // Toggling a flag below always applies to whichever users are selected
  // here. Default that to the user currently being viewed, so viewing
  // someone's config and flipping a flag edits their config by default;
  // other users can still be added (or the viewed user removed) via the
  // checklist for a bulk apply.
  useEffect(() => {
    setSelectedUserIds(viewUserId ? [viewUserId] : []);
  }, [viewUserId]);

  const { data, flags, isLoading, isSaving, error, save, refresh } = useUserConfigs(
    viewUserId || undefined,
  );

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return partnerUsers;
    return partnerUsers.filter((u) =>
      [u.name, u.email].some((field) => field?.toLowerCase().includes(query)),
    );
  }, [partnerUsers, search]);

  const toggleSelected = (userId: string, checked: boolean) => {
    setSelectedUserIds((prev) =>
      checked ? [...prev, userId] : prev.filter((id) => id !== userId),
    );
  };

  const apply = async (next: Partial<UserConfigFlags>) => {
    if (!partnerId || selectedUserIds.length === 0) return;
    await save(partnerId, selectedUserIds, next);
    await refresh();
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold">User configs</h1>

      <div className="space-y-1">
        <label htmlFor="user-config-partner" className="text-sm font-medium text-slate-700">
          Partner
        </label>
        <NativeSelect
          id="user-config-partner"
          value={partnerId}
          onChange={(e) => {
            setPartnerId(e.target.value);
            setSelectedUserIds([]);
            setViewUserId("");
          }}
          className="w-full"
        >
          <NativeSelectOption value="">Select a partner</NativeSelectOption>
          {partners.map((partner) => (
            <NativeSelectOption key={partner.id} value={partner.id}>
              {partner.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-1">
        <label htmlFor="user-config-view-user" className="text-sm font-medium text-slate-700">
          View config for
        </label>
        <NativeSelect
          id="user-config-view-user"
          value={viewUserId}
          onChange={(e) => setViewUserId(e.target.value)}
          disabled={!partnerId || isLoadingPartnerUsers}
          className="w-full"
        >
          <NativeSelectOption value="">Select a user</NativeSelectOption>
          {partnerUsers.map((user) => (
            <NativeSelectOption key={user.id} value={user.id}>
              {user.name} ({user.email})
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {isLoading && <p>Loading…</p>}
      {error && <p className="text-sm text-critical">{error}</p>}
      {!isLoading && data && <p className="text-sm text-slate-600">{data.length} config entries</p>}

      <div className="space-y-2">
        <label htmlFor="user-config-search" className="text-sm font-medium text-slate-700">
          Apply to users
        </label>
        <Input
          id="user-config-search"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          disabled={!partnerId}
        />
        <ul aria-label="Target users" className="max-h-56 divide-y overflow-y-auto rounded border">
          {!partnerId && (
            <li className="px-3 py-2 text-sm text-slate-500">Select a partner first</li>
          )}
          {partnerId && isLoadingPartnerUsers && (
            <li className="px-3 py-2 text-sm text-slate-500">Loading…</li>
          )}
          {partnerId && !isLoadingPartnerUsers && filteredUsers.length === 0 && (
            <li className="px-3 py-2 text-sm text-slate-500">No matching users</li>
          )}
          {filteredUsers.map((user) => (
            <li key={user.id} className="flex items-center justify-between px-3 py-2">
              <label className="text-sm" htmlFor={`target-user-${user.id}`}>
                {user.name} <span className="text-slate-500">({user.email})</span>
              </label>
              <input
                id={`target-user-${user.id}`}
                type="checkbox"
                checked={selectedUserIds.includes(user.id)}
                onChange={(e) => toggleSelected(user.id, e.target.checked)}
              />
            </li>
          ))}
        </ul>
        {selectedUserIds.length > 0 ? (
          <p className="text-xs text-slate-500">{selectedUserIds.length} user(s) selected</p>
        ) : (
          partnerId && (
            <p className="text-xs text-critical">
              Select at least one user above — flag changes below only save for selected users.
            </p>
          )
        )}
      </div>

      <ConfigFlagList
        flags={flags}
        isSaving={isSaving}
        disabled={selectedUserIds.length === 0}
        onToggle={(key, value) => void apply({ [key]: value })}
      />
    </div>
  );
}

export default function UserConfigsPage() {
  return (
    <ProtectedRoute requiredPermission="console:get_user_configs_by_user_id">
      <UserConfigsContent />
    </ProtectedRoute>
  );
}
