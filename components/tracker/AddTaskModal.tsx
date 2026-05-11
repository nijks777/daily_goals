'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { SECTION_LABELS, SECTIONS, type Section } from '@/lib/types';

interface AddTaskModalProps {
  scope: 'all' | 'remaining' | number;
  currentDay: number | null;
  onConfirm: (name: string, section: Section) => void;
  onClose: () => void;
}

export function AddTaskModal({ scope, currentDay, onConfirm, onClose }: AddTaskModalProps) {
  const [name, setName] = useState('');
  const [section, setSection] = useState<Section>('diet_exercise');

  const scopeLabel =
    scope === 'all' ? 'all 100 days' :
    scope === 'remaining' ? `days ${currentDay ?? 1}–100` :
    `Day ${scope} only`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onConfirm(name.trim(), section);
    onClose();
  };

  return (
    <Modal isOpen onClose={onClose} title="Add New Task">
      <p className="text-sm text-slate-500 mb-4">
        This task will be added to <span className="font-medium text-slate-700">{scopeLabel}</span>.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Task Name</label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Meditated for 10 minutes"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Section</label>
          <select
            value={section}
            onChange={e => setSection(e.target.value as Section)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-white"
          >
            {SECTIONS.map(s => (
              <option key={s} value={s}>{SECTION_LABELS[s]}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Add Task
          </button>
        </div>
      </form>
    </Modal>
  );
}
