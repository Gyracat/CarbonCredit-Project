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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      carbon_credits: {
        Row: {
          certificate_no: string | null
          created_at: string
          id: string
          listed: boolean
          nft_token_id: string | null
          price_matic: number
          project_id: string
          remaining_cct: number
          standard: string | null
          status: Database["public"]["Enums"]["credit_status"]
          volume_cct: number
        }
        Insert: {
          certificate_no?: string | null
          created_at?: string
          id?: string
          listed?: boolean
          nft_token_id?: string | null
          price_matic: number
          project_id: string
          remaining_cct: number
          standard?: string | null
          status?: Database["public"]["Enums"]["credit_status"]
          volume_cct: number
        }
        Update: {
          certificate_no?: string | null
          created_at?: string
          id?: string
          listed?: boolean
          nft_token_id?: string | null
          price_matic?: number
          project_id?: string
          remaining_cct?: number
          standard?: string | null
          status?: Database["public"]["Enums"]["credit_status"]
          volume_cct?: number
        }
        Relationships: [
          {
            foreignKeyName: "carbon_credits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      disaster_alerts: {
        Row: {
          alert_type: string
          detected_at: string
          id: string
          lat: number | null
          lng: number | null
          project_id: string | null
          resolved: boolean
          severity: string | null
          source: string | null
        }
        Insert: {
          alert_type: string
          detected_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          project_id?: string | null
          resolved?: boolean
          severity?: string | null
          source?: string | null
        }
        Update: {
          alert_type?: string
          detected_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          project_id?: string | null
          resolved?: boolean
          severity?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "disaster_alerts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      donations: {
        Row: {
          amount_usd: number
          anonymous: boolean
          created_at: string
          donor_name: string
          email: string | null
          id: string
          message: string | null
          tier: string | null
          tx_hash: string | null
        }
        Insert: {
          amount_usd: number
          anonymous?: boolean
          created_at?: string
          donor_name: string
          email?: string | null
          id?: string
          message?: string | null
          tier?: string | null
          tx_hash?: string | null
        }
        Update: {
          amount_usd?: number
          anonymous?: boolean
          created_at?: string
          donor_name?: string
          email?: string | null
          id?: string
          message?: string | null
          tier?: string | null
          tx_hash?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          org: string | null
          wallet_address: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          org?: string | null
          wallet_address?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          org?: string | null
          wallet_address?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          area_ha: number
          banner_color: string | null
          carbon_ton: number
          co2e_ton: number
          country: string | null
          cover_emoji: string | null
          created_at: string
          description: string | null
          disaster_status: Database["public"]["Enums"]["disaster_status"]
          ecosystem: Database["public"]["Enums"]["ecosystem_type"]
          geojson: Json | null
          id: string
          last_scan_at: string | null
          lat: number | null
          lng: number | null
          name: string
          owner_id: string | null
          region: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
        }
        Insert: {
          area_ha: number
          banner_color?: string | null
          carbon_ton?: number
          co2e_ton?: number
          country?: string | null
          cover_emoji?: string | null
          created_at?: string
          description?: string | null
          disaster_status?: Database["public"]["Enums"]["disaster_status"]
          ecosystem: Database["public"]["Enums"]["ecosystem_type"]
          geojson?: Json | null
          id?: string
          last_scan_at?: string | null
          lat?: number | null
          lng?: number | null
          name: string
          owner_id?: string | null
          region?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Update: {
          area_ha?: number
          banner_color?: string | null
          carbon_ton?: number
          co2e_ton?: number
          country?: string | null
          cover_emoji?: string | null
          created_at?: string
          description?: string | null
          disaster_status?: Database["public"]["Enums"]["disaster_status"]
          ecosystem?: Database["public"]["Enums"]["ecosystem_type"]
          geojson?: Json | null
          id?: string
          last_scan_at?: string | null
          lat?: number | null
          lng?: number | null
          name?: string
          owner_id?: string | null
          region?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Relationships: []
      }
      retirements: {
        Row: {
          beneficiary_name: string | null
          buyer_id: string
          certificate_no: string
          created_at: string | null
          credit_id: string
          id: string
          project_id: string
          reason: string
          transaction_id: string
          volume_cct: number
        }
        Insert: {
          beneficiary_name?: string | null
          buyer_id: string
          certificate_no: string
          created_at?: string | null
          credit_id: string
          id?: string
          project_id: string
          reason: string
          transaction_id: string
          volume_cct: number
        }
        Update: {
          beneficiary_name?: string | null
          buyer_id?: string
          certificate_no?: string
          created_at?: string | null
          credit_id?: string
          id?: string
          project_id?: string
          reason?: string
          transaction_id?: string
          volume_cct?: number
        }
        Relationships: [
          {
            foreignKeyName: "retirements_credit_id_fkey"
            columns: ["credit_id"]
            isOneToOne: false
            referencedRelation: "carbon_credits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retirements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retirements_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          buyer_id: string
          buyer_wallet: string | null
          created_at: string
          credit_id: string
          id: string
          project_id: string
          retired_volume: number | null
          seller_id: string | null
          total_matic: number
          tx_hash: string
          unit_price_matic: number
          volume_cct: number
        }
        Insert: {
          buyer_id: string
          buyer_wallet?: string | null
          created_at?: string
          credit_id: string
          id?: string
          project_id: string
          retired_volume?: number | null
          seller_id?: string | null
          total_matic: number
          tx_hash: string
          unit_price_matic: number
          volume_cct: number
        }
        Update: {
          buyer_id?: string
          buyer_wallet?: string | null
          created_at?: string
          credit_id?: string
          id?: string
          project_id?: string
          retired_volume?: number | null
          seller_id?: string | null
          total_matic?: number
          tx_hash?: string
          unit_price_matic?: number
          volume_cct?: number
        }
        Relationships: [
          {
            foreignKeyName: "transactions_credit_id_fkey"
            columns: ["credit_id"]
            isOneToOne: false
            referencedRelation: "carbon_credits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      donations_public: {
        Row: {
          amount_usd: number | null
          anonymous: boolean | null
          created_at: string | null
          donor_name: string | null
          id: string | null
          message: string | null
          tier: string | null
        }
        Insert: {
          amount_usd?: number | null
          anonymous?: boolean | null
          created_at?: string | null
          donor_name?: string | null
          id?: string | null
          message?: string | null
          tier?: string | null
        }
        Update: {
          amount_usd?: number | null
          anonymous?: boolean | null
          created_at?: string | null
          donor_name?: string | null
          id?: string | null
          message?: string | null
          tier?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      buy_credit: {
        Args: { p_credit_id: string; p_volume: number; p_wallet: string }
        Returns: {
          created_at: string
          id: string
          total_matic: number
          tx_hash: string
          volume_cct: number
        }[]
      }
      retire_credit: {
        Args: {
          p_beneficiary?: string
          p_reason: string
          p_transaction_id: string
          p_volume: number
        }
        Returns: {
          certificate_no: string
          created_at: string
          id: string
          volume_cct: number
        }[]
      }
    }
    Enums: {
      app_role: "customer" | "consultant" | "admin"
      credit_status: "available" | "sold" | "locked"
      disaster_status: "secure" | "anomaly"
      ecosystem_type: "mangrove" | "seaweed" | "forest" | "peatland"
      project_status:
        | "draft"
        | "monitoring"
        | "verified"
        | "paused"
        | "rejected"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["customer", "consultant", "admin"],
      credit_status: ["available", "sold", "locked"],
      disaster_status: ["secure", "anomaly"],
      ecosystem_type: ["mangrove", "seaweed", "forest", "peatland"],
      project_status: ["draft", "monitoring", "verified", "paused", "rejected"],
    },
  },
} as const
