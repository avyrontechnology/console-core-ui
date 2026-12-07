"use client";

import type { ReactNode } from "react";
import { ArrowUpRight, Copy, KeyRound, MoreHorizontal, Shield, Trash2 } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import type { Role } from "@/types/rbac";

function getRoleInitials(name?: string | null, slug?: string | null): string {
  const source = (name ?? slug ?? "").trim();
  const parts = source.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "R";
}

function getHierarchyHint(hierarchy: number): string | null {
  if (hierarchy < 0) return "System";
  if (hierarchy === 0) return "Root";
  return null;
}

export function buildRoleColumns(): Column<Role>[] {
  return [
    {
      key: "name",
      header: "Role",
      headerClassName: "min-w-[230px]",
      render: (row) => {
        const description = row.description?.trim();
        return (
          <div className="flex items-center gap-3">
            <Avatar size="default" className="shrink-0">
              <AvatarFallback className="border border-brand-200/70 bg-brand-50 text-xs font-semibold text-brand-700">
                {getRoleInitials(row.name, row.slug)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate font-medium text-slate-900">
                  {row.name?.trim() || "—"}
                </span>
                {row.is_internal && (
                  <Badge tone="info" className="h-4 px-1.5 text-[10px]">
                    <Shield className="size-2.5" />
                    Internal
                  </Badge>
                )}
              </div>
              {description && (
                <p className="max-w-[260px] truncate text-xs text-slate-500" title={description}>
                  {description}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "slug",
      header: "Slug",
      headerClassName: "min-w-[160px]",
      render: (row) => {
        const slug = row.slug?.trim();
        return slug ? (
          <span className="inline-flex rounded-md border border-stone-200/80 bg-stone-100/80 px-2 py-0.5 font-mono text-xs text-slate-700">
            {slug}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        );
      },
    },
    {
      key: "hierarchy",
      header: "Hierarchy",
      headerClassName: "min-w-[130px]",
      render: (row) => {
        if (row.hierarchy === null || row.hierarchy === undefined) {
          return <span className="text-slate-400">—</span>;
        }
        const hint = getHierarchyHint(row.hierarchy);
        return (
          <div className="flex items-center gap-1.5">
            <Badge
              tone={row.hierarchy <= 0 ? "brand" : "neutral"}
              className="font-mono tabular-nums"
            >
              {row.hierarchy}
            </Badge>
            {hint && <span className="text-[11px] font-medium text-slate-400">{hint}</span>}
          </div>
        );
      },
    },
    {
      key: "is_internal",
      header: "Scope",
      headerClassName: "min-w-[115px]",
      render: (row) => {
        if (row.is_internal === true) {
          return <Badge tone="info">Internal</Badge>;
        }
        if (row.is_internal === false) {
          return <Badge tone="neutral">Standard</Badge>;
        }
        return <span className="text-slate-400">—</span>;
      },
    },
    {
      key: "is_active",
      header: "Status",
      headerClassName: "min-w-[110px]",
      render: (row) => (
        <Badge tone={row.is_active ? "positive" : "neutral"}>
          <span
            className={cn(
              "size-1.5 rounded-full",
              row.is_active ? "bg-emerald-500" : "bg-stone-400",
            )}
            aria-hidden="true"
          />
          {row.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];
}

export const roleColumns: Column<Role>[] = buildRoleColumns();

export function RoleTable({
  roles,
  onSelect,
  onDelete,
  isLoading = false,
  emptyText = "No roles found",
  emptyDescription,
  emptyAction,
  embedded = false,
  heightClassName = FIXED_TABLE_HEIGHT_CLASS,
}: {
  roles: Role[];
  onSelect?: (role: Role) => void;
  onDelete?: (role: Role) => void;
  isLoading?: boolean;
  emptyText?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  embedded?: boolean;
  heightClassName?: string;
}) {
  const baseColumns = buildRoleColumns();
  const hasActions = Boolean(onSelect || onDelete);

  const columns: Column<Role>[] = hasActions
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
                    aria-label={`Actions for ${row.name ?? row.slug ?? "role"}`}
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
                      void navigator.clipboard?.writeText(row.id);
                    }}
                  >
                    <Copy className="size-3.5" />
                    Copy Role ID
                  </DropdownMenuItem>
                  {row.slug && (
                    <DropdownMenuItem
                      onClick={(event) => {
                        event.stopPropagation();
                        void navigator.clipboard?.writeText(row.slug);
                      }}
                    >
                      <KeyRound className="size-3.5" />
                      Copy slug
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
                        Delete role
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
      rows={roles}
      isLoading={isLoading}
      getRowKey={(row) => row.id}
      emptyText={emptyText}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
      onRowClick={onSelect}
      embedded={embedded}
      heightClassName={heightClassName}
    />
  );
}
