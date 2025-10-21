"use client";
import { Reorder, motion } from 'framer-motion';
import { FIELD_TYPE_MAP, FieldKind } from '@/lib/field-types';
import { BoardFieldPreview } from '@/features/board/types';

export function FieldsPreview({ items, onReorder }: { items: BoardFieldPreview[]; onReorder: (next: BoardFieldPreview[]) => void }) {
  return (
    <Reorder.Group axis="y" values={items} onReorder={onReorder} className="space-y-2">
      {items.map((f, i) => {
        const meta = FIELD_TYPE_MAP[(f.data_type ?? 'text') as FieldKind];
        const Icon = meta?.Icon;
        return (
          <Reorder.Item value={f} key={f.id} className="rounded-md border border-border/60 bg-background p-3 text-sm cursor-grab active:cursor-grabbing select-none">
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <div className="flex items-center gap-2 mb-1">
                {Icon ? <Icon className="h-4 w-4" /> : null}
                <span className="font-medium">{f.display_name}</span>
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
                  <span>○ Sim</span>
                  <span>○ Não</span>
                </div>
              )}
            </motion.div>
          </Reorder.Item>
        );
      })}
    </Reorder.Group>
  );
}
