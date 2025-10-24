export interface CreatePropertyDto {
  displayName: string;
  dataName: string; // snake_case
  dataType: string; // e.g., string, number, reference
  referenceTargetDomainId?: string | null;
  referenceTargetPropertyId?: string | null;
  userVisible?: boolean;
}

export interface UpdatePropertyDto {
  displayName?: string;
  dataName?: string;
  dataType?: string;
  referenceTargetDomainId?: string | null;
  referenceTargetPropertyId?: string | null;
  userVisible?: boolean;
}
