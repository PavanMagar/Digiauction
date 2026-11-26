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
      auction_bids: {
        Row: {
          bid_amount: number
          created_at: string
          id: string
          player_id: string
          team_id: string
          tournament_id: string
        }
        Insert: {
          bid_amount: number
          created_at?: string
          id?: string
          player_id: string
          team_id: string
          tournament_id: string
        }
        Update: {
          bid_amount?: number
          created_at?: string
          id?: string
          player_id?: string
          team_id?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auction_bids_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auction_bids_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      auction_state: {
        Row: {
          created_at: string
          current_player_id: string | null
          highest_bid: number | null
          highest_bidder_team_id: string | null
          id: string
          is_active: boolean
          timer_duration: number
          timer_started_at: string | null
          tournament_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_player_id?: string | null
          highest_bid?: number | null
          highest_bidder_team_id?: string | null
          id?: string
          is_active?: boolean
          timer_duration?: number
          timer_started_at?: string | null
          tournament_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_player_id?: string | null
          highest_bid?: number | null
          highest_bidder_team_id?: string | null
          id?: string
          is_active?: boolean
          timer_duration?: number
          timer_started_at?: string | null
          tournament_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "auction_state_highest_bidder_team_id_fkey"
            columns: ["highest_bidder_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auction_state_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: true
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          base_price: number | null
          created_at: string
          email: string | null
          experience: string | null
          full_name: string
          id: string
          org_name: string | null
          player_code: string | null
          role: Database["public"]["Enums"]["app_role"]
          skill: string | null
          sports: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          age?: number | null
          avatar_url?: string | null
          base_price?: number | null
          created_at?: string
          email?: string | null
          experience?: string | null
          full_name: string
          id?: string
          org_name?: string | null
          player_code?: string | null
          role: Database["public"]["Enums"]["app_role"]
          skill?: string | null
          sports?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          base_price?: number | null
          created_at?: string
          email?: string | null
          experience?: string | null
          full_name?: string
          id?: string
          org_name?: string | null
          player_code?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          skill?: string | null
          sports?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      teams: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          owner_id: string
          remaining_purse: number | null
          sports_type: string
          status: Database["public"]["Enums"]["participation_status"]
          tournament_id: string
          unique_code: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          owner_id: string
          remaining_purse?: number | null
          sports_type: string
          status?: Database["public"]["Enums"]["participation_status"]
          tournament_id: string
          unique_code?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          owner_id?: string
          remaining_purse?: number | null
          sports_type?: string
          status?: Database["public"]["Enums"]["participation_status"]
          tournament_id?: string
          unique_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_players: {
        Row: {
          auction_status:
            | Database["public"]["Enums"]["player_auction_status"]
            | null
          base_price: number | null
          created_at: string
          id: string
          player_id: string
          skill: string | null
          sold_price: number | null
          sold_to_team_id: string | null
          status: Database["public"]["Enums"]["participation_status"]
          tournament_id: string
        }
        Insert: {
          auction_status?:
            | Database["public"]["Enums"]["player_auction_status"]
            | null
          base_price?: number | null
          created_at?: string
          id?: string
          player_id: string
          skill?: string | null
          sold_price?: number | null
          sold_to_team_id?: string | null
          status?: Database["public"]["Enums"]["participation_status"]
          tournament_id: string
        }
        Update: {
          auction_status?:
            | Database["public"]["Enums"]["player_auction_status"]
            | null
          base_price?: number | null
          created_at?: string
          id?: string
          player_id?: string
          skill?: string | null
          sold_price?: number | null
          sold_to_team_id?: string | null
          status?: Database["public"]["Enums"]["participation_status"]
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_players_sold_to_team_id_fkey"
            columns: ["sold_to_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_players_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          auction_date: string | null
          auction_time: string | null
          created_at: string
          end_date: string
          id: string
          location: string | null
          name: string
          organizer_id: string
          player_limit: number
          player_max_age: number | null
          player_min_age: number | null
          required_player_fields: Json | null
          sports_type: string
          squad_limit: number
          start_date: string
          status: Database["public"]["Enums"]["tournament_status"]
          team_limit: number
          team_purse: number
          unique_code: string
          updated_at: string
        }
        Insert: {
          auction_date?: string | null
          auction_time?: string | null
          created_at?: string
          end_date: string
          id?: string
          location?: string | null
          name: string
          organizer_id: string
          player_limit?: number
          player_max_age?: number | null
          player_min_age?: number | null
          required_player_fields?: Json | null
          sports_type: string
          squad_limit?: number
          start_date: string
          status?: Database["public"]["Enums"]["tournament_status"]
          team_limit?: number
          team_purse?: number
          unique_code?: string
          updated_at?: string
        }
        Update: {
          auction_date?: string | null
          auction_time?: string | null
          created_at?: string
          end_date?: string
          id?: string
          location?: string | null
          name?: string
          organizer_id?: string
          player_limit?: number
          player_max_age?: number | null
          player_min_age?: number | null
          required_player_fields?: Json | null
          sports_type?: string
          squad_limit?: number
          start_date?: string
          status?: Database["public"]["Enums"]["tournament_status"]
          team_limit?: number
          team_purse?: number
          unique_code?: string
          updated_at?: string
        }
        Relationships: []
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
      can_view_tournament_data: {
        Args: { _tournament_id: string }
        Returns: boolean
      }
      can_view_tournament_profile: {
        Args: { _profile_user_id: string }
        Returns: boolean
      }
      delete_user_account: { Args: never; Returns: undefined }
      get_profile_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_tournament_organizer: {
        Args: { _tournament_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "organizer" | "team_owner" | "player"
      participation_status: "pending" | "approved" | "rejected"
      player_auction_status: "unsold" | "sold"
      tournament_status:
        | "draft"
        | "registration"
        | "auction_live"
        | "auction_complete"
        | "completed"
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
      app_role: ["organizer", "team_owner", "player"],
      participation_status: ["pending", "approved", "rejected"],
      player_auction_status: ["unsold", "sold"],
      tournament_status: [
        "draft",
        "registration",
        "auction_live",
        "auction_complete",
        "completed",
      ],
    },
  },
} as const
