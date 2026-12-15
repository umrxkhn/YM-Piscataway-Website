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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      wrapped_attendance: {
        Row: {
          activity: string
          created_at: string
          event_date: string
          event_name: string
          hours: number
          id: string
          participant_id: string
        }
        ComputedFields: never
        Insert: {
          activity?: string
          created_at?: string
          event_date: string
          event_name: string
          hours?: number
          id?: string
          participant_id: string
        }
        Update: {
          activity?: string
          created_at?: string
          event_date?: string
          event_name?: string
          hours?: number
          id?: string
          participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wrapped_attendance_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "wrapped_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      wrapped_matches: {
        Row: {
          created_at: string
          id: string
          participant_a_id: string
          participant_b_id: string
          score: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          participant_a_id: string
          participant_b_id: string
          score: number
        }
        Update: {
          created_at?: string
          id?: string
          participant_a_id?: string
          participant_b_id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "wrapped_matches_participant_a_id_fkey"
            columns: ["participant_a_id"]
            isOneToOne: false
            referencedRelation: "wrapped_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wrapped_matches_participant_b_id_fkey"
            columns: ["participant_b_id"]
            isOneToOne: false
            referencedRelation: "wrapped_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      wrapped_member_summaries: {
        Row: {
          aliases: string[]
          attendance_count: number
          attendance_percentage: number
          attendance_rank: number
          created_at: string
          display_name: string
          id: string
          member_id: string
          nights_tracked: number
          personality: string | null
          roster_name: string
          top_percent: number
          year: number
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          attendance_count: number
          attendance_percentage: number
          attendance_rank: number
          created_at?: string
          display_name: string
          id?: string
          member_id: string
          nights_tracked?: number
          personality?: string | null
          roster_name: string
          top_percent: number
          year?: number
        }
        Update: {
          aliases?: string[]
          attendance_count?: number
          attendance_percentage?: number
          attendance_rank?: number
          created_at?: string
          display_name?: string
          id?: string
          member_id?: string
          nights_tracked?: number
          personality?: string | null
          roster_name?: string
          top_percent?: number
          year?: number
        }
        Relationships: []
      }
      wrapped_participants: {
        Row: {
          created_at: string
          display_name: string
          email: string
          id: string
          opted_into_matching: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          email: string
          id?: string
          opted_into_matching?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          opted_into_matching?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      wrapped_personalities: {
        Row: {
          activity_keyword: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          min_attendance: number
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          activity_keyword?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          min_attendance?: number
          name: string
          sort_order?: number
        }
        Update: {
          activity_keyword?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          min_attendance?: number
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      wrapped_settings: {
        Row: {
          chapter_name: string
          created_at: string
          id: string
          published: boolean
          sample_data: boolean
          story_duration_ms: number
          subtitle: string
          title: string
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          chapter_name?: string
          created_at?: string
          id?: string
          published?: boolean
          sample_data?: boolean
          story_duration_ms?: number
          subtitle?: string
          title?: string
          updated_at?: string
          year?: number
        }
        Update: {
          chapter_name?: string
          created_at?: string
          id?: string
          published?: boolean
          sample_data?: boolean
          story_duration_ms?: number
          subtitle?: string
          title?: string
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      wrapped_slides: {
        Row: {
          accent: string
          chart: Json | null
          created_at: string
          description: string
          eyebrow: string
          id: string
          image_key: string | null
          image_url: string | null
          is_sample: boolean
          is_visible: boolean
          metric: number | null
          metric_prefix: string
          metric_suffix: string
          slide_type: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string
          chart?: Json | null
          created_at?: string
          description?: string
          eyebrow?: string
          id?: string
          image_key?: string | null
          image_url?: string | null
          is_sample?: boolean
          is_visible?: boolean
          metric?: number | null
          metric_prefix?: string
          metric_suffix?: string
          slide_type?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          accent?: string
          chart?: Json | null
          created_at?: string
          description?: string
          eyebrow?: string
          id?: string
          image_key?: string | null
          image_url?: string | null
          is_sample?: boolean
          is_visible?: boolean
          metric?: number | null
          metric_prefix?: string
          metric_suffix?: string
          slide_type?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_personal_wrapped_by_name: { Args: { _name: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
