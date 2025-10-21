"use client";
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { BoardFieldOption, BoardFieldPreview } from '../types';

export function usePhaseFields(boardId: string, phaseId?: string) {
  const [fields, setFields] = useState<BoardFieldPreview[]>([]);

  const load = useCallback(async () => {
    if (!boardId || !phaseId) return setFields([]);
    const all = await api<Array<{ id: string; display_name: string; data_type: string; visible_in_all_phases: boolean }>>(`/boards/${boardId}/fields`);
    const visible: BoardFieldPreview[] = [];
    for (const f of all) {
      const push = async () => {
        const entry: BoardFieldPreview = { id: f.id, display_name: f.display_name, data_type: f.data_type };
        if (f.data_type === 'select') entry.options = await api<BoardFieldOption[]>(`/boards/${boardId}/fields/${f.id}/options`).catch(() => []);
        visible.push(entry);
      };
      if (f.visible_in_all_phases) {
        await push();
      } else {
        const vis = await api<Array<{ id: string; phase_id: string }>>(`/boards/${boardId}/fields/${f.id}/visibility`).catch(() => []);
        if (vis.some(v => v.phase_id === phaseId)) await push();
      }
    }
    setFields(visible);
  }, [boardId, phaseId]);

  useEffect(() => { void load(); }, [load]);

  return { fields, reload: load };
}

