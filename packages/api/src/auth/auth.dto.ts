export interface RegisterDto {
  tenantName: string;
  email: string;
  name?: string;
}

export interface LoginDto {
  email: string;
}

export interface AuthToken {
  token: string;
}

