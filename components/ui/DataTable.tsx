import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export const FIXED_TABLE_HEIGHT_CLASS =
  "h-[360px] sm:h-[420px] lg:h-[calc(100vh-22rem)] lg:min-h-[360px] lg:max-h-[560px]";

export interface Column<T> {
  key: string;
  header: string;
  headerClassName?: string;
  cellClassName?: string;
  render?: (row: T) => ReactNode;
}

const SKELETON_ROW_INDICES = [0, 1, 2, 3, 4, 5];

/** Single generic fixed-height responsive table for list screens. */
export function DataTable<T extends object>({
  columns,
  rows,
  emptyText = "No records found",
  emptyDescription,
  emptyAction,
  isLoading = false,
  getRowKey,
  onRowClick,
  heightClassName = FIXED_TABLE_HEIGHT_CLASS,
  embedded = false,
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  emptyText?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  isLoading?: boolean;
  getRowKey?: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  heightClassName?: string;
  embedded?: boolean;
  className?: string;
}) {
  const shellClassName = cn(
    embedded
      ? "w-full overflow-hidden"
      : "overflow-hidden rounded-2xl border border-stone-200/80 bg-white/85 shadow-card backdrop-blur-md",
    className,
  );

  if (isLoading) {
    return (
      <div
        className={shellClassName}
        role="status"
        aria-busy="true"
        aria-label="Loading table data"
      >
        <div className={cn(heightClassName, "flex flex-col")}>
          <Table containerClassName="h-full overflow-auto" className="min-w-full text-sm">
            <TableHeader className="sticky top-0 z-10 bg-stone-50/95 backdrop-blur-sm shadow-[inset_0_-1px_0_0_rgba(226,232,240,0.9)]">
              <TableRow className="border-b-0 hover:bg-transparent">
                {columns.map((col) => (
                  <TableHead
                    key={col.key}
                    className={cn(
                      "h-10 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500",
                      col.headerClassName,
                    )}
                  >
                    {col.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {SKELETON_ROW_INDICES.map((idx) => (
                <TableRow key={idx} className="border-line hover:bg-transparent">
                  {columns.map((col) => (
                    <TableCell key={col.key} className={cn("px-4 py-3.5", col.cellClassName)}>
                      <Skeleton className="h-4 w-full max-w-[160px]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className={shellClassName}>
        <div className={cn(heightClassName, "flex items-center justify-center")}>
          <Empty className="h-full rounded-none border-0 p-6">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="size-10 rounded-xl bg-stone-100 text-slate-500">
                <Inbox className="size-5" />
              </EmptyMedia>
              <EmptyTitle className="text-sm font-semibold text-slate-800">{emptyText}</EmptyTitle>
              {emptyDescription && (
                <EmptyDescription className="text-xs text-slate-500">
                  {emptyDescription}
                </EmptyDescription>
              )}
            </EmptyHeader>
            {emptyAction && <EmptyContent>{emptyAction}</EmptyContent>}
          </Empty>
        </div>
      </div>
    );
  }

  return (
    <div className={shellClassName}>
      <div className={cn(heightClassName, "flex flex-col")}>
        <Table containerClassName="h-full overflow-auto" className="min-w-full text-sm">
          <TableHeader className="sticky top-0 z-10 bg-stone-50/95 backdrop-blur-sm shadow-[inset_0_-1px_0_0_rgba(226,232,240,0.9)]">
            <TableRow className="border-b-0 hover:bg-transparent">
              {columns.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn(
                    "h-10 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500",
                    col.headerClassName,
                  )}
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => {
              const rowKey = getRowKey
                ? getRowKey(row, index)
                : String((row as { id?: string }).id ?? index);
              return (
                <TableRow
                  key={rowKey}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "border-line transition-colors hover:bg-brand-50/40",
                    onRowClick && "cursor-pointer",
                  )}
                >
                  {columns.map((col) => (
                    <TableCell
                      key={col.key}
                      className={cn("px-4 py-3 text-slate-700", col.cellClassName)}
                    >
                      {col.render
                        ? col.render(row)
                        : String((row as Record<string, unknown>)[col.key] ?? "—")}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
