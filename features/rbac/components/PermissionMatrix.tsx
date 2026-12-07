"use client";

import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { PermissionMatrix as PermissionMatrixType } from "@/types/rbac";

function toCheckboxId(roleName: string, slug: string): string {
  return `perm-${roleName}-${slug}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}

/**
 * Single permission toggle-matrix for the whole app.
 *
 * `grants` maps slug -> granted. Entries missing from `grants` fall back
 * to the matrix's `is_default`. Every toggle reports up; saving is the
 * parent's job (it knows partner_id + role_id).
 */
export function PermissionMatrix({
  matrix,
  grants,
  onToggle,
  onBulkToggle,
  disabled = false,
  showRoleHeader = true,
  emptyTitle = "No permissions found",
  emptyDescription = "No action permissions are configured for this selection.",
}: {
  matrix: PermissionMatrixType;
  grants: Record<string, boolean>;
  onToggle: (slug: string, granted: boolean) => void;
  onBulkToggle?: (updates: Record<string, boolean>) => void;
  disabled?: boolean;
  showRoleHeader?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const roles = Object.keys(matrix);
  const hasCategories = roles.some((roleName) => Object.keys(matrix[roleName] ?? {}).length > 0);

  if (roles.length === 0 || !hasCategories) {
    return (
      <div className="rounded-xl border border-dashed border-stone-200/90 bg-stone-50/40 py-6">
        <Empty className="border-0 p-4">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="size-10 rounded-xl bg-stone-100 text-slate-500">
              <ShieldCheck className="size-5" />
            </EmptyMedia>
            <EmptyTitle className="text-sm font-semibold text-slate-800">{emptyTitle}</EmptyTitle>
            <EmptyDescription className="text-xs text-slate-500">
              {emptyDescription}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {roles.map((roleName) => {
        const categories = Object.entries(matrix[roleName] ?? {});
        if (categories.length === 0) return null;

        const roleStats = categories.reduce(
          (acc, [, perms]) => {
            const entries = Object.entries(perms);
            acc.total += entries.length;
            acc.granted += entries.filter(([slug, perm]) => grants[slug] ?? perm.is_default).length;
            return acc;
          },
          { granted: 0, total: 0 },
        );

        return (
          <Card key={roleName} className="gap-0 py-0">
            {showRoleHeader && (
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-stone-200/70 bg-stone-50/60 px-4 py-3">
                <CardTitle className="text-sm font-semibold text-slate-900">{roleName}</CardTitle>
                <Badge tone="brand" className="tabular-nums">
                  {roleStats.granted} / {roleStats.total} granted
                </Badge>
              </CardHeader>
            )}

            <CardContent className="space-y-5 p-4">
              {categories.map(([category, perms]) => {
                const entries = Object.entries(perms);
                const grantedCount = entries.filter(
                  ([slug, perm]) => grants[slug] ?? perm.is_default,
                ).length;

                const applyCategoryGrant = (nextGranted: boolean) => {
                  if (!onBulkToggle) return;
                  const updates: Record<string, boolean> = {};
                  for (const [slug] of entries) {
                    updates[slug] = nextGranted;
                  }
                  onBulkToggle(updates);
                };

                return (
                  <div key={category} className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                          {category}
                        </h4>
                        <Badge
                          tone={grantedCount > 0 ? "positive" : "neutral"}
                          className="tabular-nums"
                        >
                          {grantedCount} / {entries.length}
                        </Badge>
                      </div>

                      {!disabled && onBulkToggle && entries.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          {grantedCount < entries.length && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              className="text-brand-700 hover:bg-brand-50 hover:text-brand-800"
                              onClick={() => applyCategoryGrant(true)}
                            >
                              Enable all
                            </Button>
                          )}
                          {grantedCount > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              className="text-slate-600 hover:bg-stone-100 hover:text-slate-900"
                              onClick={() => applyCategoryGrant(false)}
                            >
                              Disable all
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    <ul className="divide-y divide-stone-200/70 overflow-hidden rounded-xl border border-stone-200/80 bg-stone-50/40">
                      {entries.map(([slug, perm]) => {
                        const granted = grants[slug] ?? perm.is_default;
                        const isModified =
                          grants[slug] !== undefined && grants[slug] !== perm.is_default;
                        const checkboxId = toCheckboxId(roleName, slug);
                        return (
                          <li key={slug}>
                            <Label
                              htmlFor={checkboxId}
                              className={cn(
                                "flex w-full items-start gap-3 px-3.5 py-2.5 text-sm font-normal transition-colors",
                                disabled ? "cursor-default" : "cursor-pointer hover:bg-white/90",
                              )}
                            >
                              <Checkbox
                                id={checkboxId}
                                checked={granted}
                                disabled={disabled}
                                onCheckedChange={(checked) => onToggle(slug, checked === true)}
                                className="mt-0.5 border-stone-300 data-checked:border-brand-600 data-checked:bg-brand-600"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-medium text-slate-800">
                                    {slug}
                                  </span>
                                  {perm.display_text && (
                                    <span className="text-xs text-slate-500">
                                      — {perm.display_text}
                                    </span>
                                  )}
                                  {isModified && (
                                    <Badge tone="caution" className="h-4 px-1.5 text-[10px]">
                                      Modified
                                    </Badge>
                                  )}
                                </div>
                                {perm.description && (
                                  <p className="text-[11px] leading-relaxed text-slate-500">
                                    {perm.description}
                                  </p>
                                )}
                              </div>
                            </Label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
