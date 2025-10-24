export interface CreatePropertyDto {
  displayName: string;
  dataName: string; // snake_case
  dataType: string; // e.g., string, number, reference
  referenceTargetDomainId?: string | null;
  referenceTargetPropertyId?: string | null;
  userVisible?: boolean;
  referenceCardinality?: 'one_to_one' | 'one_to_many' | 'many_to_one' | 'many_to_many';
}

export interface UpdatePropertyDto {
  displayName?: string;
  dataName?: string;
  dataType?: string;
  referenceTargetDomainId?: string | null;
  referenceTargetPropertyId?: string | null;
  userVisible?: boolean;
  referenceCardinality?: 'one_to_one' | 'one_to_many' | 'many_to_one' | 'many_to_many';
}
