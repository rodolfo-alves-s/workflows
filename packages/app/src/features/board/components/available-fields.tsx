"use client";
import { useMemo, useState } from 'react';
import { FIELD_TYPE_MAP, FieldKind } from '@/lib/field-types';
import { BoardFieldPreview } from '@/features/board/types';

export function AvailableFields({
  items,
  onAdd,
}: {
  items: Array<BoardFieldPreview & { data_type?: string }>;
  onAdd: (fieldId: string) => void;
}) {
  const [q, setQ] = useState('');
  const filtered = useMemo(
    () =>
      items.filter(
        (f) =>
          f.display_name.toLowerCase().includes(q.toLowerCase()) ||
          (f.description ?? '').toLowerCase().includes(q.toLowerCase())
      ),
    [items, q]
  );

  const onDragStart = (e: React.DragEvent<HTMLDivElement>, id: string) => {
    e.dataTransfer.setData('text/plain', id);
  };

  return (
    <div className="rounded-lg border border-border/60 bg-card p-3 space-y-3">
      <input
        placeholder="Buscar campos"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <div className="space-y-2 max-h-[50vh] overflow-auto">
        {filtered.map((f) => {
          const meta = FIELD_TYPE_MAP[(f.data_type ?? 'text') as FieldKind];
          const Icon = meta?.Icon;
          return (
            <div
              key={f.id}
              draggable
              onDragStart={(e) => onDragStart(e, f.id)}
              className="rounded-md border border-border/60 bg-background p-3 text-sm cursor-grab active:cursor-grabbing"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {Icon ? <Icon className="h-4 w-4" /> : null}
                  <span className="font-medium">{f.display_name}</span>
                </div>
                <button
                  className="text-xs text-brand hover:underline"
                  onClick={() => onAdd(f.id)}
                >
                  Adicionar
                </button>
              </div>
              {f.description ? (
                <div className="text-xs text-muted-foreground mt-1">{f.description}</div>
              ) : null}
            </div>
          );
        })}
        {filtered.length === 0 ? (
          <div className="text-xs text-muted-foreground">Nenhum campo disponível</div>
        ) : null}
      </div>
    </div>
  );
}

