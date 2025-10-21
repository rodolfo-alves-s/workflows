import { Hash, SquareMousePointer, ToggleLeft, TextInitial } from 'lucide-react';

export type FieldKind = 'text' | 'number' | 'select' | 'boolean';

export type FieldTypeDef = {
  type: FieldKind;
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
};

export const FIELD_TYPES: FieldTypeDef[] = [
  { type: 'text', label: 'Texto', description: 'Campo de texto curto', Icon: TextInitial },
  { type: 'number', label: 'Numérico', description: 'Números e valores', Icon: Hash },
  {
    type: 'select',
    label: 'Seleção única',
    description: 'Escolha uma opção',
    Icon: SquareMousePointer,
  },
  { type: 'boolean', label: 'Sim/Não', description: 'Resposta binária', Icon: ToggleLeft },
];

export const FIELD_TYPE_MAP: Record<FieldKind, FieldTypeDef> = Object.fromEntries(
  FIELD_TYPES.map((t) => [t.type, t]),
) as Record<FieldKind, FieldTypeDef>;
