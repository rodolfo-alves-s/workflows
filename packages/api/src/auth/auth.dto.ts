export interface RegisterDto {
  tenantSecret: string; // secret identifying tenant (signup_secret)
  email: string;
  name?: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthToken {
  token: string;
}
