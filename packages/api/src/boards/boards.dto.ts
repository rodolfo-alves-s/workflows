export interface CreateBoardDto { name: string; scopeDomainId: string; description?: string }
export interface UpdateBoardDto { name?: string; scopeDomainId?: string; description?: string }
export interface CreateMembershipDto { userId: string; role: 'owner' | 'editor' | 'viewer' }
export interface UpdateMembershipDto { role: 'owner' | 'editor' | 'viewer' }
export interface CreatePhaseDto { name: string; order?: number; movementPolicy?: string; entry_conditions_json?: any }
export interface UpdatePhaseDto { name?: string; order?: number; movementPolicy?: string; entry_conditions_json?: any }
