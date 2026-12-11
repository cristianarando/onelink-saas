"use client";

import React, { useState } from "react";
import { CheckSquare, Eye, EyeOff, Loader2, Trash2, X } from "lucide-react";

export interface BulkActionBarProps {
  selectedCount: number;
  totalCount: number;
  loading?: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onActivate: () => void;
  onPause: () => void;
  onDelete: () => void;
}

export function BulkActionBar({
  selectedCount,
  totalCount,
  loading = false,
  onSelectAll,
  onClearSelection,
  onActivate,
  onPause,
  onDelete,
}: BulkActionBarProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (selectedCount === 0) return null;

  return (
    <div className="sticky top-2 z-30 my-3 p-3 rounded-2xl bg-zinc-900/95 border border-emerald-500/40 backdrop-blur-md shadow-2xl flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-mono font-bold">
          <CheckSquare className="w-3.5 h-3.5" />
          <span>{selectedCount} selected</span>
        </span>
        {selectedCount < totalCount && (
          <button
            type="button"
            onClick={onSelectAll}
            disabled={loading}
            className="text-zinc-300 hover:text-white underline cursor-pointer disabled:opacity-40"
          >
            Select all ({totalCount})
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setConfirmingDelete(false);
            onClearSelection();
          }}
          disabled={loading}
          className="inline-flex items-center gap-1 text-zinc-400 hover:text-white cursor-pointer disabled:opacity-40"
        >
          <X className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setConfirmingDelete(false);
            onActivate();
          }}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold cursor-pointer disabled:opacity-40 transition-colors"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Eye className="w-3.5 h-3.5" />
          )}
          <span>Activate</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirmingDelete(false);
            onPause();
          }}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-200 text-xs font-medium cursor-pointer disabled:opacity-40 transition-colors"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>Pause</span>
        </button>

        {!confirmingDelete ? (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium cursor-pointer disabled:opacity-40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setConfirmingDelete(false);
                onDelete();
              }}
              disabled={loading}
              className="px-3 py-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
            >
              Confirm Delete ({selectedCount})
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              disabled={loading}
              className="px-2.5 py-1.5 rounded-full bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
