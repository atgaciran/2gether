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

export function getBuildTimeConfig(): RoomConfig | null {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  const roomSecret = import.meta.env.VITE_ROOM_SECRET?.trim();

  if (!supabaseUrl || !supabaseAnonKey || !roomSecret) {
    return null;
  }

  return { supabaseUrl, supabaseAnonKey, roomSecret };
}

export function createRoomClient(config: RoomConfig): SupabaseClient {
  return createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        "x-room-secret": config.roomSecret,
      },
    },
  });
}
