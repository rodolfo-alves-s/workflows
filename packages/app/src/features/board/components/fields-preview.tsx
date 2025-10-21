'use client';
import { Reorder, motion } from 'framer-motion';
import { FIELD_TYPE_MAP, FieldKind } from '@/lib/field-types';
import { BoardFieldPreview } from '@/features/board/types';
import { CircleIcon } from 'lucide-react';

export function FieldsPreview({
  items,
  onReorder,
  onRemove,
  onManage,
}: {
  items: BoardFieldPreview[];
  onReorder: (next: BoardFieldPreview[]) => void;
  onRemove?: (id: string) => void;
  onManage?: (id: string) => void;
}) {
  return (
    <Reorder.Group axis="y" values={items} onReorder={onReorder} className="space-y-2">
      {items.map((f, i) => {
        const meta = FIELD_TYPE_MAP[(f.data_type ?? 'text') as FieldKind];
        const Icon = meta?.Icon;
        return (
          <Reorder.Item
            value={f}
            key={f.id}
            className="rounded-md border border-border/60 bg-background p-3 text-sm cursor-grab active:cursor-grabbing select-none"
          >
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  {Icon ? <Icon className="h-4 w-4" /> : null}
                  <span className="font-medium">{f.display_name}</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {onManage ? (
                    <button
                      className="text-brand hover:underline cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onManage(f.id);
                      }}
                    >
                      Gerenciar
                    </button>
                  ) : null}
                  {onRemove ? (
                    <button
                      className="text-destructive hover:underline cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(f.id);
                      }}
                    >
                      Remover
                    </button>
                  ) : null}
                </div>
              </div>
              {f.description ? (
                <div className="text-xs text-muted-foreground mb-2">{f.description}</div>
              ) : null}
              {(f.data_type === 'text' || f.data_type === 'number') && (
                <div className="h-9 rounded-md bg-muted/50 border border-border/60" />
              )}
              {f.data_type === 'select' && (
                <div className="flex flex-wrap gap-2">
                  {(f.options ?? []).length > 0 ? (
                    (f.options ?? []).map((o) => (
                      <span key={o.id} className="px-2 py-1 rounded-full bg-accent text-xs">
                        {o.value}
                      </span>
                    ))
                  ) : (
                    <span className="text-muted-foreground">Sem opções</span>
                  )}
                </div>
              )}
              {f.data_type === 'boolean' && (
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <CircleIcon size={16} /> Sim
                  </div>
                  <div className="flex items-center gap-1">
                    <CircleIcon size={16} /> Não
                  </div>
                </div>
              )}
            </motion.div>
          </Reorder.Item>
        );
      })}
    </Reorder.Group>
  );
}
