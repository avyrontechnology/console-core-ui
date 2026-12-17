"use client";

import type { ReactNode } from "react";
import { ArrowUpRight, Copy, Mail, MoreHorizontal, Power, Shield, Trash2 } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/DataTable";
import { DataTable, FIXED_TABLE_HEIGHT_CLASS } from "@/components/ui/DataTable";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { PartnerUser, Role, User } from "@/types/user";

function getInitials(name?: string | null, email?: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email?.[0] ?? "U").toUpperCase();
}

function getStatusMeta(user: User): { label: string; tone: Tone; dotClass: string } {
  if (user.is_suspended) {
    return { label: "Suspended", tone: "critical", dotClass: "bg-red-500" };
  }
  if (user.is_active) {
    return { label: "Active", tone: "positive", dotClass: "bg-emerald-500" };
  }
  return { label: "Inactive", tone: "neutral", dotClass: "bg-stone-400" };
}

export function buildUserColumns(rolesById?: Record<string, Role>): Column<User>[] {
  return [
    {
      key: "name",
      header: "User",
      headerClassName: "min-w-[220px]",
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar size="default" className="shrink-0">
            <AvatarFallback className="border border-brand-200/70 bg-brand-50 text-xs font-semibold text-brand-700">
              {getInitials(row.name, row.email)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate font-medium text-slate-900">{row.name ?? "—"}</span>
              {row.is_admin && (
                <Badge tone="brand" className="h-4 px-1.5 text-[10px]">
                  <Shield className="size-2.5" />
                  Admin
                </Badge>
              )}
              {!row.is_admin && row.is_staff && (
                <Badge tone="info" className="h-4 px-1.5 text-[10px]">
                  Staff
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-slate-500">
              {row.designation?.trim() || <span className="sm:hidden">{row.email ?? "—"}</span>}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      headerClassName: "min-w-[200px]",
      render: (row) => (
        <div className="flex items-center gap-2 text-slate-600">
          <Mail className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">{row.email ?? "—"}</span>
        </div>
      ),
    },
    {
      key: "phone_number",
      header: "Phone",
      headerClassName: "min-w-[130px]",
      render: (row) => (
        <span className="font-mono text-xs text-slate-600">{row.phone_number?.trim() || "—"}</span>
      ),
    },
    {
      key: "role_id",
      header: "Role",
      headerClassName: "min-w-[130px]",
      render: (row) => {
        const matchedRole = row.role_id ? rolesById?.[row.role_id] : undefined;
        if (matchedRole) {
          return <Badge tone="brand">{matchedRole.name}</Badge>;
        }
        if (row.role_id) {
          return (
            <span className="font-mono text-xs text-slate-500" title={row.role_id}>
              {row.role_id.slice(0, 8)}…
            </span>
          );
        }
        return <span className="text-slate-400">—</span>;
      },
    },
    {
      key: "is_active",
      header: "Status",
      headerClassName: "min-w-[110px]",
      render: (row) => {
        const status = getStatusMeta(row);
        return (
          <Badge tone={status.tone}>
            <span className={cn("size-1.5 rounded-full", status.dotClass)} aria-hidden="true" />
            {status.label}
          </Badge>
        );
      },
    },
  ];
}

export const userColumns: Column<User>[] = buildUserColumns();

export function UserTable({
  users,
  onSelect,
  onToggleStatus,
  onDelete,
  rolesById,
  isLoading = false,
  emptyText = "No users found",
  emptyDescription,
  emptyAction,
  embedded = false,
  heightClassName = FIXED_TABLE_HEIGHT_CLASS,
}: {
  users: User[];
  onSelect?: (user: User) => void;
  onToggleStatus?: (user: User) => void;
  onDelete?: (user: User) => void;
  rolesById?: Record<string, Role>;
  isLoading?: boolean;
  emptyText?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  embedded?: boolean;
  heightClassName?: string;
}) {
  const baseColumns = buildUserColumns(rolesById);
  const hasActions = Boolean(onSelect || onToggleStatus || onDelete);

  const columns: Column<User>[] = hasActions
    ? [
        ...baseColumns,
        {
          key: "actions",
          header: "Actions",
          headerClassName: "w-[120px] text-right",
          cellClassName: "text-right",
          render: (row) => (
            <div className="flex items-center justify-end gap-1">
              {onSelect && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-brand-700 hover:bg-brand-50 hover:text-brand-800"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(row);
                  }}
                >
                  View
                  <ArrowUpRight className="size-3.5" />
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-slate-500 hover:bg-stone-100 hover:text-slate-800"
                    aria-label={`Actions for ${row.name ?? row.email ?? "user"}`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  {onSelect && (
                    <DropdownMenuItem
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelect(row);
                      }}
                    >
                      <ArrowUpRight className="size-3.5" />
                      View &amp; edit
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={(event) => {
                      event.stopPropagation();
                      if (row.email) void navigator.clipboard?.writeText(row.email);
                    }}
                  >
                    <Copy className="size-3.5" />
                    Copy email
                  </DropdownMenuItem>
                  {onToggleStatus && (
                    <DropdownMenuItem
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggleStatus(row);
                      }}
                    >
                      <Power className="size-3.5" />
                      {row.is_active ? "Deactivate user" : "Activate user"}
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={(event) => {
                          event.stopPropagation();
                          onDelete(row);
                        }}
                      >
                        <Trash2 className="size-3.5" />
                        Delete user
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ),
        },
      ]
    : baseColumns;

  return (
    <DataTable
      columns={columns}
      rows={users}
      isLoading={isLoading}
      emptyText={emptyText}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      onRowClick={onSelect}
      embedded={embedded}
      heightClassName={heightClassName}
    />
  );
}

export const partnerUserColumns: Column<PartnerUser>[] = [
  { key: "name", header: "Name" },
  { key: "email", header: "Email" },
  { key: "phone_number", header: "Phone" },
  {
    key: "role",
    header: "Role",
    render: (row) => <Badge tone="neutral">{row.role}</Badge>,
  },
];

/** Partner-scoped roster (GET /get_users_by_partner) — every user that
 * partner has, not just the viewer's own hierarchy descendants. */
export function PartnerUserTable({
  users,
  onSelect,
}: {
  users: PartnerUser[];
  onSelect?: (user: PartnerUser) => void;
}) {
  const columns: Column<PartnerUser>[] = onSelect
    ? [
        ...partnerUserColumns,
        {
          key: "actions",
          header: "",
          render: (row) => (
            <button
              type="button"
              className="text-blue-600 hover:underline"
              onClick={() => onSelect(row)}
            >
              View
            </button>
          ),
        },
      ]
    : partnerUserColumns;
  return <DataTable columns={columns} rows={users} emptyText="No users found for this partner" />;
}
