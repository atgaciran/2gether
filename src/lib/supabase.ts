import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type PartnerRole = "partner_a" | "partner_b";

export interface RoomConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  roomSecret: string;
}

export interface EncryptedMessageRow {
  id: string;
  sender: PartnerRole;
  recipient: PartnerRole;
  ciphertext: string;
  iv: string;
  created_at: string;
  seen_at: string | null;
}

export function getRoomConfig(): RoomConfig {
  return {
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL?.trim() ?? "",
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? "",
    roomSecret: import.meta.env.VITE_ROOM_SECRET?.trim() ?? "",
  };
}

export function createRoomClient(config: RoomConfig): SupabaseClient {
  return createClient(
    config.supabaseUrl || "https://placeholder.supabase.co",
    config.supabaseAnonKey || "placeholder-anon-key",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          "x-room-secret": config.roomSecret,
        },
      },
    }
  );
}
