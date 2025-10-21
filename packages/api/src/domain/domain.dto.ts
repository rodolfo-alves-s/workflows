import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateDomainDto {
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  displayName!: string;

  @IsString()
  @Matches(/^[a-z][a-z0-9_]*$/)
  @MinLength(2)
  @MaxLength(64)
  dataName!: string;
}

export class UpdateDomainDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  displayName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-z][a-z0-9_]*$/)
  @MinLength(2)
  @MaxLength(64)
  dataName?: string;
}

