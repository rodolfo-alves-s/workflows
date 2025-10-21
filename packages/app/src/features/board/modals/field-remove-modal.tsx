"use client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export function FieldRemoveModal({
  open,
  onOpenChange,
  onDeleteField,
  onRemoveFromPhase,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDeleteField: () => void;
  onRemoveFromPhase: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Remover campo</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">Este campo está visível somente nesta fase. O que você deseja fazer?</p>
          <div className="grid gap-2">
            <Button className="bg-destructive hover:bg-destructive/90" onClick={onDeleteField}>Excluir campo (todas as fases)</Button>
            <Button variant="ghost" onClick={onRemoveFromPhase}>Remover apenas desta fase</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

