import { supabaseClient } from './supabaseClient';

let memoryAccessToken: string | null = null;

export function setMemoryAccessToken(token: string | null): void {
  memoryAccessToken = token;
}

export async function getMemoryAccessToken(): Promise<string | null> {
  try {
    const { data } = await supabaseClient.auth.getSession();
    if (data.session?.access_token) {
      memoryAccessToken = data.session.access_token;
      return data.session.access_token;
    }
  } catch {
    // fall back to in-memory token
  }
  return memoryAccessToken;
}

export async function getAuthHeaders(
  extraHeaders: Record<string, string> = {},
): Promise<Record<string, string>> {
  const token = await getMemoryAccessToken();
  if (!token) {
    return { ...extraHeaders };
  }
  return {
    ...extraHeaders,
    Authorization: `Bearer ${token}`,
  };
}
