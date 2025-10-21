export type Phase = { id: string; name: string; order: number };
export type BoardFieldOption = { id: string; value: string };
export type BoardFieldPreview = {
  id: string;
  display_name: string;
  data_type?: string;
  description?: string;
  options?: BoardFieldOption[];
  visibleInAllPhases?: boolean;
  visibilityId?: string;
};
export type UserRef = { id: string; email: string; name?: string };
export type Member = { id: string; user_id: string; role: 'owner'|'editor'|'viewer' };
export type DomainRef = { id: string; display_name: string };
export type PropertyRef = { id: string; display_name: string };
