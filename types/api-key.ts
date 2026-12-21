/** API key domain contracts (mirror of console-core api_key schemas). */

export interface ApiKey {
  id: string;
  key: string;
  description?: string | null;
  scopes?: string[] | null;
  user_context?: Record<string, unknown> | null;
  is_active: boolean;
  expires_at?: number | null;
  partner_id: string;
  /** Products the key works on (e.g. "talko", "obotaai"); empty/absent = legacy, any product. */
  audiences?: string[] | null;
  /** Non-secret identifier, safe to display. */
  key_prefix?: string | null;
  /** "console" = issued here; "engine" = view-only mirror of an OtobaAI key. */
  source?: "console" | "engine";
}

export interface CreateKeyInput {
  description?: string;
  scopes: string[];
  audiences: string[];
  expires_at?: number | null;
}

export interface RotateKeyInput {
  scopes?: string[];
  expires_at?: number | null;
}

export interface UpdateKeyInput {
  scopes?: string[] | null;
  expires_at?: number | null;
}
