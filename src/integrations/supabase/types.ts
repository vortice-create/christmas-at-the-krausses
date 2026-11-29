export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      dishes: {
        Row: {
          category: string
          created_at: string
          duplicate_confirmed: boolean
          event_id: string
          household_id: string
          id: string
          name: string
          normalized_name: string
          note: string | null
          quantity: string | null
          submission_key: string | null
          tags: string[]
        }
        Insert: {
          category: string
          created_at?: string
          duplicate_confirmed?: boolean
          event_id: string
          household_id: string
          id?: string
          name: string
          normalized_name: string
          note?: string | null
          quantity?: string | null
          submission_key?: string | null
          tags?: string[]
        }
        Update: {
          category?: string
          created_at?: string
          duplicate_confirmed?: boolean
          event_id?: string
          household_id?: string
          id?: string
          name?: string
          normalized_name?: string
          note?: string | null
          quantity?: string | null
          submission_key?: string | null
          tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "dishes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dishes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          arrival_time: string | null
          created_at: string
          end_time: string | null
          event_date: string
          id: string
          invite_code_hash: string | null
          is_active: boolean
          logo_path: string | null
          parking_notes: string | null
          playlist_url: string | null
          rsvp_deadline: string | null
          show_countdown: boolean
          show_playlist: boolean
          show_trivia: boolean
          thank_you_message: string | null
          timezone: string
          trivia_categories: string | null
          trivia_format: string | null
          trivia_rules: string | null
          trivia_time: string | null
          trophy_path: string | null
          welcome_message: string | null
          year: number
        }
        Insert: {
          address?: string | null
          arrival_time?: string | null
          created_at?: string
          end_time?: string | null
          event_date: string
          id?: string
          invite_code_hash?: string | null
          is_active?: boolean
          logo_path?: string | null
          parking_notes?: string | null
          playlist_url?: string | null
          rsvp_deadline?: string | null
          show_countdown?: boolean
          show_playlist?: boolean
          show_trivia?: boolean
          thank_you_message?: string | null
          timezone?: string
          trivia_categories?: string | null
          trivia_format?: string | null
          trivia_rules?: string | null
          trivia_time?: string | null
          trophy_path?: string | null
          welcome_message?: string | null
          year: number
        }
        Update: {
          address?: string | null
          arrival_time?: string | null
          created_at?: string
          end_time?: string | null
          event_date?: string
          id?: string
          invite_code_hash?: string | null
          is_active?: boolean
          logo_path?: string | null
          parking_notes?: string | null
          playlist_url?: string | null
          rsvp_deadline?: string | null
          show_countdown?: boolean
          show_playlist?: boolean
          show_trivia?: boolean
          thank_you_message?: string | null
          timezone?: string
          trivia_categories?: string | null
          trivia_format?: string | null
          trivia_rules?: string | null
          trivia_time?: string | null
          trophy_path?: string | null
          welcome_message?: string | null
          year?: number
        }
        Relationships: []
      }
      host_emails: {
        Row: {
          created_at: string
          email: string
        }
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      households: {
        Row: {
          adults: number
          children: number
          contact_name: string
          created_at: string
          edit_token_hash: string | null
          email: string | null
          event_id: string
          household_name: string
          id: string
          private_note: string | null
          status: string
          submission_key: string | null
          token_revoked: boolean
          updated_at: string
        }
        Insert: {
          adults?: number
          children?: number
          contact_name: string
          created_at?: string
          edit_token_hash?: string | null
          email?: string | null
          event_id: string
          household_name: string
          id?: string
          private_note?: string | null
          status: string
          submission_key?: string | null
          token_revoked?: boolean
          updated_at?: string
        }
        Update: {
          adults?: number
          children?: number
          contact_name?: string
          created_at?: string
          edit_token_hash?: string | null
          email?: string | null
          event_id?: string
          household_name?: string
          id?: string
          private_note?: string | null
          status?: string
          submission_key?: string | null
          token_revoked?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "households_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      song_requests: {
        Row: {
          artist: string | null
          created_at: string
          event_id: string
          household_id: string
          id: string
          normalized_key: string
          song: string
        }
        Insert: {
          artist?: string | null
          created_at?: string
          event_id: string
          household_id: string
          id?: string
          normalized_key: string
          song: string
        }
        Update: {
          artist?: string | null
          created_at?: string
          event_id?: string
          household_id?: string
          id?: string
          normalized_key?: string
          song?: string
        }
        Relationships: [
          {
            foreignKeyName: "song_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "song_requests_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      trivia_winners: {
        Row: {
          created_at: string
          event_id: string
          id: string
          photo_path: string | null
          winner_name: string
        }
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          photo_path?: string | null
          winner_name: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          photo_path?: string | null
          winner_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "trivia_winners_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      save_dish: {
        Args: {
          p_category: string
          p_confirm_duplicate: boolean
          p_dish_id: string
          p_event_id: string
          p_household_id: string
          p_name: string
          p_normalized_name: string
          p_note: string
          p_quantity: string
          p_similar_confirmed: boolean
          p_submission_key: string
          p_tags: string[]
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "host"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["host"],
    },
  },
} as const
