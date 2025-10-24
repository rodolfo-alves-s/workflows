export interface CreateDomainDto {
  displayName: string;
  dataName: string; // snake_case key
}

export interface UpdateDomainDto {
  displayName?: string;
  dataName?: string;
  primaryKeyPropertyId?: string | null;
}
