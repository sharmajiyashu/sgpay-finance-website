"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  IconArrowRight,
  IconHierarchy,
  IconPlus,
  IconSearch,
  IconUsers,
} from "@tabler/icons-react";
import { twMerge } from "tailwind-merge";

export type VisualRoleTone =
  | "violet"
  | "sky"
  | "amber"
  | "emerald"
  | "orange"
  | "slate";

export interface VisualTreeNode {
  key: string;
  name: string;
  roleLabel: string;
  roleTone: VisualRoleTone;
  href?: string | null;
  subtitle?: string;
  meta?: string;
  isActive?: boolean;
  children: VisualTreeNode[];
}

export type TreeOrientation = "horizontal" | "vertical";

type TreePolicy = {
  version: number;
  mode: "expand-all" | "collapse-deep";
};

const TONE_STYLES: Record<
  VisualRoleTone,
  { border: string; avatar: string; badge: string }
> = {
  violet: {
    border: "border-l-violet-500 data-[dir=vertical]:border-l-border data-[dir=vertical]:border-t-violet-500",
    avatar: "bg-violet-100 text-violet-700",
    badge: "bg-violet-100 text-violet-800",
  },
  sky: {
    border: "border-l-sky-500 data-[dir=vertical]:border-l-border data-[dir=vertical]:border-t-sky-500",
    avatar: "bg-sky-100 text-sky-700",
    badge: "bg-sky-100 text-sky-800",
  },
  amber: {
    border: "border-l-amber-500 data-[dir=vertical]:border-l-border data-[dir=vertical]:border-t-amber-500",
    avatar: "bg-amber-100 text-amber-700",
    badge: "bg-amber-100 text-amber-800",
  },
  emerald: {
    border: "border-l-emerald-500 data-[dir=vertical]:border-l-border data-[dir=vertical]:border-t-emerald-500",
    avatar: "bg-emerald-100 text-emerald-700",
    badge: "bg-emerald-100 text-emerald-800",
  },
  orange: {
    border: "border-l-orange-500 data-[dir=vertical]:border-l-border data-[dir=vertical]:border-t-orange-500",
    avatar: "bg-orange-100 text-orange-700",
    badge: "bg-orange-100 text-orange-800",
  },
  slate: {
    border: "border-l-slate-400 data-[dir=vertical]:border-l-border data-[dir=vertical]:border-t-slate-400",
    avatar: "bg-slate-100 text-slate-700",
    badge: "bg-slate-100 text-slate-700",
  },
};

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
}

function countSubtree(node: VisualTreeNode): number {
  return node.children.reduce((sum, child) => sum + 1 + countSubtree(child), 0);
}

function countVisualNodes(nodes: VisualTreeNode[]): number {
  return nodes.reduce((sum, node) => sum + 1 + countSubtree(node), 0);
}

function filterVisualTree(
  nodes: VisualTreeNode[],
  query: string
): VisualTreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;

  const matchNode = (node: VisualTreeNode): VisualTreeNode | null => {
    const children = node.children
      .map(matchNode)
      .filter((child): child is VisualTreeNode => Boolean(child));

    const selfMatch = [node.name, node.roleLabel, node.subtitle, node.meta]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);

    if (!selfMatch && children.length === 0) return null;
    return { ...node, children };
  };

  return nodes
    .map(matchNode)
    .filter((node): node is VisualTreeNode => Boolean(node));
}

function TreeNodeCard({
  node,
  orientation,
}: {
  node: VisualTreeNode;
  orientation: TreeOrientation;
}) {
  const tone = TONE_STYLES[node.roleTone];
  const directCount = node.children.length;
  const totalBranch = countSubtree(node);

  return (
    <div
      data-dir={orientation}
      className={twMerge(
        "shrink-0 rounded-xl border border-border bg-white p-2.5 shadow-xs transition-shadow hover:shadow-md",
        orientation === "horizontal"
          ? "w-52 border-l-4"
          : "w-44 border-t-4",
        tone.border
      )}
    >
      <div className="flex items-start gap-2">
        <span
          className={twMerge(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
            tone.avatar
          )}
        >
          {initialsFor(node.name)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {node.href ? (
              <Link
                href={node.href}
                className="truncate text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
                title={node.name}
              >
                {node.name}
              </Link>
            ) : (
              <p
                className="truncate text-[13px] font-semibold text-foreground"
                title={node.name}
              >
                {node.name}
              </p>
            )}
            <span
              className={twMerge(
                "h-2 w-2 shrink-0 rounded-full",
                node.isActive === false ? "bg-rose-500" : "bg-emerald-500"
              )}
              title={node.isActive === false ? "Inactive" : "Active"}
            />
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1">
            <span
              className={twMerge(
                "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none",
                tone.badge
              )}
            >
              {node.roleLabel}
            </span>
            {node.meta && (
              <span className="truncate rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {node.meta}
              </span>
            )}
          </div>
        </div>
      </div>

      {node.subtitle && (
        <p
          className="mt-1.5 truncate text-[11px] text-muted-foreground"
          title={node.subtitle}
        >
          {node.subtitle}
        </p>
      )}

      {(directCount > 0 || node.href) && (
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-1.5 text-[11px]">
          <span className="text-muted-foreground">
            {directCount > 0
              ? `${directCount} direct · ${totalBranch} total`
              : "No reports"}
          </span>
          {node.href && (
            <Link
              href={node.href}
              className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
            >
              View
              <IconArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function ToggleStemButton({
  open,
  childCount,
  onToggle,
}: {
  open: boolean;
  childCount: number;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={open ? "Collapse branch" : `Expand ${childCount} direct branches`}
      title={open ? "Collapse branch" : `Expand (${childCount})`}
      className={twMerge(
        "flex h-5 min-w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border px-1 text-[10px] font-bold leading-none shadow-2xs transition-colors",
        open
          ? "border-slate-300 bg-white text-slate-600 hover:border-primary hover:text-primary"
          : "border-primary bg-primary text-primary-foreground"
      )}
    >
      {open ? "−" : `+${childCount}`}
    </button>
  );
}

function VisualTreeBranch({
  node,
  depth,
  orientation,
  treePolicy,
  searchActive,
}: {
  node: VisualTreeNode;
  depth: number;
  orientation: TreeOrientation;
  treePolicy: TreePolicy;
  searchActive: boolean;
}) {
  const [override, setOverride] = useState<{
    version: number;
    open: boolean;
  } | null>(null);

  const hasChildren = node.children.length > 0;
  const defaultOpen =
    treePolicy.mode === "collapse-deep" ? depth < 1 : true;
  const isOpen = searchActive
    ? true
    : override?.version === treePolicy.version
      ? override.open
      : defaultOpen;

  const toggle = () => {
    setOverride({ version: treePolicy.version, open: !isOpen });
  };

  if (orientation === "vertical") {
    return (
      <div className="flex flex-col items-center">
        <TreeNodeCard node={node} orientation="vertical" />

        {hasChildren && (
          <>
            <div className="flex flex-col items-center">
              <span className="h-4 w-[2px] bg-slate-300" />
              <ToggleStemButton
                open={isOpen}
                childCount={node.children.length}
                onToggle={toggle}
              />
              {isOpen && <span className="h-4 w-[2px] bg-slate-300" />}
            </div>

            {isOpen && (
              <div className="flex items-start justify-center">
                {node.children.map((child, idx) => {
                  const total = node.children.length;
                  const isFirst = idx === 0;
                  const isLast = idx === total - 1;

                  return (
                    <div
                      key={child.key}
                      className="relative flex flex-col items-center px-2 pt-5"
                    >
                      {total > 1 && (
                        <span
                          className={twMerge(
                            "absolute top-0 h-[2px] bg-slate-300",
                            isFirst && "left-1/2 right-0",
                            isLast && "left-0 right-1/2",
                            !isFirst && !isLast && "inset-x-0"
                          )}
                        />
                      )}
                      <span className="absolute left-1/2 top-0 h-5 w-[2px] -translate-x-1/2 bg-slate-300" />
                      <VisualTreeBranch
                        node={child}
                        depth={depth + 1}
                        orientation={orientation}
                        treePolicy={treePolicy}
                        searchActive={searchActive}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center">
      <TreeNodeCard node={node} orientation="horizontal" />

      {hasChildren && (
        <>
          <div className="flex shrink-0 items-center">
            <span className="h-[2px] w-4 bg-slate-300" />
            <ToggleStemButton
              open={isOpen}
              childCount={node.children.length}
              onToggle={toggle}
            />
            {isOpen && <span className="h-[2px] w-4 bg-slate-300" />}
          </div>

          {isOpen && (
            <div className="flex flex-col justify-center">
              {node.children.map((child, idx) => {
                const total = node.children.length;
                const isFirst = idx === 0;
                const isLast = idx === total - 1;

                return (
                  <div
                    key={child.key}
                    className="relative flex items-center py-1.5 pl-6"
                  >
                    {total > 1 && (
                      <span
                        className={twMerge(
                          "absolute left-0 w-[2px] bg-slate-300",
                          isFirst && "top-1/2 bottom-0",
                          isLast && "top-0 h-1/2",
                          !isFirst && !isLast && "inset-y-0"
                        )}
                      />
                    )}
                    <span className="absolute left-0 top-1/2 h-[2px] w-6 -translate-y-1/2 bg-slate-300" />
                    <VisualTreeBranch
                      node={child}
                      depth={depth + 1}
                      orientation={orientation}
                      treePolicy={treePolicy}
                      searchActive={searchActive}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function VisualOrgTree({
  nodes,
  totalCount,
  searchable = true,
  emptyMessage = "No hierarchy found.",
  defaultOrientation = "horizontal",
}: {
  nodes: VisualTreeNode[];
  totalCount?: number;
  searchable?: boolean;
  emptyMessage?: string;
  defaultOrientation?: TreeOrientation;
}) {
  const [search, setSearch] = useState("");
  const [orientation, setOrientation] =
    useState<TreeOrientation>(defaultOrientation);
  const [zoom, setZoom] = useState(1);
  const [treePolicy, setTreePolicy] = useState<TreePolicy>({
    version: 0,
    mode: "expand-all",
  });

  const filteredNodes = useMemo(
    () => (searchable ? filterVisualTree(nodes, search) : nodes),
    [nodes, search, searchable]
  );

  const visibleCount = totalCount ?? countVisualNodes(filteredNodes);
  const searchActive = search.trim().length > 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {searchable && (
          <div className="relative min-w-[200px] flex-1">
            <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, role, state..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm"
            />
          </div>
        )}

        <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setOrientation("horizontal")}
            className={twMerge(
              "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium transition-colors",
              orientation === "horizontal"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <IconHierarchy className="h-3.5 w-3.5 -rotate-90" />
            Left → Right
          </button>
          <button
            type="button"
            onClick={() => setOrientation("vertical")}
            className={twMerge(
              "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium transition-colors",
              orientation === "vertical"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <IconHierarchy className="h-3.5 w-3.5" />
            Top ↓ Down
          </button>
        </div>

        <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5 text-xs">
          <button
            type="button"
            onClick={() =>
              setTreePolicy((prev) => ({
                version: prev.version + 1,
                mode: "expand-all",
              }))
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <IconPlus className="h-3.5 w-3.5" />
            Expand all
          </button>
          <button
            type="button"
            onClick={() =>
              setTreePolicy((prev) => ({
                version: prev.version + 1,
                mode: "collapse-deep",
              }))
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            Collapse
          </button>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-1.5 py-0.5 text-xs">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(2))))}
            className="cursor-pointer rounded px-1.5 py-1 font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Zoom out"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="cursor-pointer rounded px-1.5 py-1 font-medium text-foreground hover:bg-muted"
            title="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
            className="cursor-pointer rounded px-1.5 py-1 font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Zoom in"
          >
            +
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground">
          <IconUsers className="h-3.5 w-3.5" />
          {visibleCount} in tree
        </div>
      </div>

      {filteredNodes.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </div>
      ) : (
        <div className="max-h-[72vh] min-h-[340px] overflow-auto rounded-2xl border border-border bg-slate-50/80 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px] p-5">
          <div
            style={{ zoom }}
            className={twMerge(
              "inline-flex min-w-full",
              orientation === "vertical"
                ? "flex-row items-start justify-start gap-8"
                : "flex-col items-start gap-6"
            )}
          >
            {filteredNodes.map((node) => (
              <VisualTreeBranch
                key={node.key}
                node={node}
                depth={0}
                orientation={orientation}
                treePolicy={treePolicy}
                searchActive={searchActive}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
