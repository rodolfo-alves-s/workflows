export interface CreateWebhookDto {
  displayName: string;
  targetUrl: string;
  authConfig: Record<string, any> | null; // plaintext JSON auth settings
}

export interface UpdateWebhookDto {
  displayName?: string;
  targetUrl?: string;
  authConfig?: Record<string, any> | null;
}

