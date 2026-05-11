'use client';

import { useState } from 'react';

interface TaskActionsModalProps {
  mode: 'edit' | 'delete';
  taskName: string;
  dayNumber: number;
  onConfirmDelete: (scope: 'day' | 'all') => void;
  onConfirmRename: (newName: string) => void;
  onClose: () => void;
}

export function TaskActionsModal({
  mode, taskName, dayNumber, onConfirmDelete, onConfirmRename, onClose,
}: TaskActionsModalProps) {
  const [name, setName] = useState(taskName);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-sm p-6">
        {mode === 'edit' ? (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">Edit Task Name</h2>
              <p className="text-xs text-slate-400 mt-0.5">Changes apply across all days</p>
            </div>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && name.trim() && name.trim() !== taskName) {
                  onConfirmRename(name.trim());
                }
                if (e.key === 'Escape') onClose();
              }}
              autoFocus
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => { if (name.trim() && name.trim() !== taskName) onConfirmRename(name.trim()); }}
                disabled={!name.trim() || name.trim() === taskName}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800">Delete Task</h2>
                <p className="text-sm text-slate-500 mt-0.5 break-words">"{taskName}"</p>
              </div>
            </div>

            <p className="text-sm text-slate-600">Where should this task be removed?</p>

            <div className="space-y-2">
              <button
                onClick={() => onConfirmDelete('day')}
                className="w-full rounded-xl border border-amber-200 bg-amber-50 text-left px-4 py-3 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <span className="block text-sm font-semibold text-amber-800">Only from Day {dayNumber}</span>
                <span className="block text-xs text-amber-600 mt-0.5">Hides this task for today only</span>
              </button>
              <button
                onClick={() => onConfirmDelete('all')}
                className="w-full rounded-xl border border-red-200 bg-red-50 text-left px-4 py-3 hover:bg-red-100 transition-colors cursor-pointer"
              >
                <span className="block text-sm font-semibold text-red-800">Delete Forever</span>
                <span className="block text-xs text-red-500 mt-0.5">Removes from all days — cannot be undone</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full px-4 py-2 rounded-xl text-sm font-medium text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
