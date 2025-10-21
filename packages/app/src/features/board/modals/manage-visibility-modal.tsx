"use client";
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Phase } from '@/features/board/types';

export function ManageVisibilityModal({
  open,
  onOpenChange,
  phases,
  selectedPhaseIds,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  phases: Phase[];
  selectedPhaseIds: string[];
  onSave: (ids: string[]) => void;
}) {
  const [ids, setIds] = useState<string[]>(selectedPhaseIds);
  useEffect(() => setIds(selectedPhaseIds), [selectedPhaseIds, open]);

  const toggle = (id: string) =>
    setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Exibir campo em</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="max-h-[50vh] overflow-auto space-y-1">
            {phases.map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-[var(--brand)]" checked={ids.includes(p.id)} onChange={() => toggle(p.id)} />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={() => { onSave(ids); onOpenChange(false); }}>Salvar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

