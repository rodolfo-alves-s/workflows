"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { api } from '@/lib/api';
import { motion } from 'framer-motion';

type Phase = { id: string; name: string; order: number };
type Board = { id: string; name: string };

export default function BoardViewPage() {
  const params = useParams<{ boardId: string }>();
  const boardId = params.boardId;
  const [board, setBoard] = useState<Board | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const b = await api<Board>(`/boards/${boardId}`);
        setBoard(b);
        const p = await api<Phase[]>(`/boards/${boardId}/phases`);
        setPhases(p as any);
      } finally {
        setLoading(false);
      }
    })();
  }, [boardId]);

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-4">
        <h1 className="accent-text text-2xl font-semibold">{board?.name ?? 'Quadro'}</h1>
      </div>
      <div className="overflow-x-auto">
        <div className="flex gap-4 min-w-max pr-4">
          {phases.map((ph, i) => (
            <motion.div key={ph.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="w-72 shrink-0 rounded-xl border border-border/60 bg-card">
              <div className="px-3 py-2 border-b border-border/60">
                <div className="accent-text text-sm font-semibold">{ph.name}</div>
              </div>
              <div className="p-3 text-xs text-muted-foreground">Sem cards ainda.</div>
            </motion.div>
          ))}
          {phases.length === 0 && !loading ? (
            <div className="text-sm text-muted-foreground">Nenhuma fase. Crie fases para este quadro.</div>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}

