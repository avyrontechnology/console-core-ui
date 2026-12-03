"use client";

import type { ReactNode } from "react";
import {
  ArrowUpRight,
  Copy,
  FileBadge2,
  Mail,
  MoreHorizontal,
  Phone,
  Power,
  Trash2,
} from "lucide-react";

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
import type { Partner } from "@/types/partner";

function getOrgInitials(name?: string | null, legalName?: string | null): string {
  const source = (name ?? legalName ?? "").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "P";
}

function getPartnerSubtitle(row: Partner): string | null {
  const desc = row.description?.trim();
  if (desc) return desc;
  const legal = row.company_legal_name?.trim();
  const name = row.name?.trim();
  if (legal && legal !== name) return legal;
  return null;
}

export function buildPartnerColumns(): Column<Partner>[] {
  return [
    {
      key: "name",
      header: "Partner",
      headerClassName: "min-w-[220px]",
      render: (row) => {
        const subtitle = getPartnerSubtitle(row);
        const statusTag = row.partner_status?.trim();
        return (
          <div className="flex items-center gap-3">
            <Avatar size="default" className="shrink-0">
              <AvatarFallback className="border border-brand-200/70 bg-brand-50 text-xs font-semibold text-brand-700">
                {getOrgInitials(row.name, row.company_legal_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate font-medium text-slate-900">
                  {row.name?.trim() || "—"}
                </span>
                {statusTag && (
                  <Badge tone="info" className="h-4 px-1.5 text-[10px]">
                    {statusTag}
                  </Badge>
                )}
              </div>
              {subtitle && (
                <p className="max-w-[240px] truncate text-xs text-slate-500">{subtitle}</p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "company_legal_name",
      header: "Legal name",
      headerClassName: "min-w-[180px]",
      render: (row) => {
        const legal = row.company_legal_name?.trim();
        return legal ? (
          <span className="block max-w-[220px] truncate text-slate-700" title={legal}>
            {legal}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        );
      },
    },
    {
      key: "gst_no",
      header: "GST / CIN",
      headerClassName: "min-w-[175px]",
      render: (row) => {
        const gst = row.gst_no?.trim();
        const cin = row.cin_no?.trim();
        if (!gst && !cin) {
          return <span className="text-slate-400">—</span>;
        }
        return (
          <div className="space-y-0.5">
            <p className="font-mono text-xs text-slate-700">{gst || "—"}</p>
            {cin && (
              <p className="font-mono text-[11px] text-slate-400" title={cin}>
                {cin}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "email",
      header: "Contact",
      headerClassName: "min-w-[180px]",
      render: (row) => {
        const email = row.email?.trim();
        const phone = row.phone_number?.trim();
        if (!email && !phone) {
          return <span className="text-slate-400">—</span>;
        }
        return (
          <div className="space-y-0.5 text-xs text-slate-600">
            {email && (
              <div className="flex items-center gap-1.5">
                <Mail className="size-3 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="max-w-[170px] truncate" title={email}>
                  {email}
                </span>
              </div>
            )}
            {phone && (
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                <Phone className="size-3 shrink-0 text-slate-400" aria-hidden="true" />
                <span>{phone}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "active_license",
      header: "Licenses",
      headerClassName: "min-w-[95px] text-right",
      cellClassName: "text-right",
      render: (row) =>
        row.active_license != null ? (
          <Badge tone="brand" className="tabular-nums">
            {row.active_license.toLocaleString()}
          </Badge>
        ) : (
          <span className="text-slate-400">—</span>
        ),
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

export const partnerColumns: Column<Partner>[] = buildPartnerColumns();

export function PartnerTable({
  partners,
  onSelect,
  onToggleStatus,
  onDelete,
  isLoading = false,
  emptyText = "No partners found",
  emptyDescription,
  emptyAction,
  embedded = false,
  heightClassName = FIXED_TABLE_HEIGHT_CLASS,
}: {
  partners: Partner[];
  onSelect?: (partner: Partner) => void;
  onToggleStatus?: (partner: Partner) => void;
  onDelete?: (partner: Partner) => void;
  isLoading?: boolean;
  emptyText?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  embedded?: boolean;
  heightClassName?: string;
}) {
  const baseColumns = buildPartnerColumns();
  const hasActions = Boolean(onSelect || onToggleStatus || onDelete);

  const columns: Column<Partner>[] = hasActions
    ? [
        ...baseColumns,
        {
          key: "actions",
          header: "Actions",
          headerClassName: "w-[120px] text-right",
          cellClassName: "text-right",
          render: (row) => {
            const gst = row.gst_no?.trim();
            return (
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
                      aria-label={`Actions for ${row.name ?? row.company_legal_name ?? "partner"}`}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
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
                      Copy Partner ID
                    </DropdownMenuItem>
                    {gst && (
                      <DropdownMenuItem
                        onClick={(event) => {
                          event.stopPropagation();
                          void navigator.clipboard?.writeText(gst);
                        }}
                      >
                        <FileBadge2 className="size-3.5" />
                        Copy GST
                      </DropdownMenuItem>
                    )}
                    {onToggleStatus && (
                      <DropdownMenuItem
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggleStatus(row);
                        }}
                      >
                        <Power className="size-3.5" />
                        {row.is_active ? "Deactivate partner" : "Activate partner"}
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
                          Delete partner
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            );
          },
        },
      ]
    : baseColumns;

  return (
    <DataTable
      columns={columns}
      rows={partners}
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
