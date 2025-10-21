"use client";
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Member, UserRef } from '../types';
import { toast } from 'sonner';

export function useBoardMembers(boardId: string) {
  const [users, setUsers] = useState<UserRef[]>([]);
  const [members, setMembers] = useState<Member[]>([]);

  const reload = useCallback(async () => {
    try {
      setUsers(await api<UserRef[]>('/users'));
      setMembers(await api<Member[]>(`/boards/${boardId}/members`) as any);
    } catch (e: any) { toast.error(e.message); }
  }, [boardId]);

  useEffect(() => { void reload(); }, [reload]);

  const addMembers = async (userIds: string[], role: Member['role']) => {
    await Promise.all(userIds.map(uid => api(`/boards/${boardId}/members`, { method: 'POST', body: JSON.stringify({ userId: uid, role }) })));
    await reload();
  };
  const changeRole = async (membershipId: string, role: Member['role']) => {
    await api(`/boards/${boardId}/members/${membershipId}`, { method: 'PUT', body: JSON.stringify({ role }) });
    await reload();
  };
  const removeMember = async (membershipId: string) => {
    await api(`/boards/${boardId}/members/${membershipId}`, { method: 'DELETE' });
    await reload();
  };

  return { users, members, reload, addMembers, changeRole, removeMember };
}

