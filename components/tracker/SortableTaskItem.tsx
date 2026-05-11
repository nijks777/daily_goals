'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { TaskRow } from './TaskRow';
import type { DayTaskRow } from '@/lib/types';

interface SortableTaskItemProps {
  task: DayTaskRow;
  serialNumber: number;
  onChange: (patch: Partial<Pick<DayTaskRow, 'status' | 'task_info' | 'description' | 'duration_minutes' | 'screen_time_hours'>>) => void;
  onEditClick: () => void;
  onDeleteClick: () => void;
}

export function SortableTaskItem({ task, serialNumber, onChange, onEditClick, onDeleteClick }: SortableTaskItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.task_template_id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : undefined,
    position: 'relative',
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TaskRow
        row={task}
        serialNumber={serialNumber}
        isDragging={isDragging}
        dragHandleProps={{ attributes, listeners }}
        onChange={onChange}
        onEditClick={onEditClick}
        onDeleteClick={onDeleteClick}
      />
    </div>
  );
}
