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
      admin_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          card_label: string
          description: string
          group_title: string
          id: string
          is_active: boolean
          label: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          card_label?: string
          description?: string
          group_title?: string
          id?: string
          is_active?: boolean
          label: string
          sort_order?: number
        }
        Update: {
          card_label?: string
          description?: string
          group_title?: string
          id?: string
          is_active?: boolean
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      kinguin_orders: {
        Row: {
          attempted_at: string | null
          cost_eur: number
          environment: string
          error_message: string | null
          exchange_rate: number
          order_id: string
          supplier_order_id: string | null
          supplier_product_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string | null
          cost_eur: number
          environment: string
          error_message?: string | null
          exchange_rate: number
          order_id: string
          supplier_order_id?: string | null
          supplier_product_id: string
          updated_at?: string
        }
        Update: {
          attempted_at?: string | null
          cost_eur?: number
          environment?: string
          error_message?: string | null
          exchange_rate?: number
          order_id?: string
          supplier_order_id?: string | null
          supplier_product_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kinguin_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      kinguin_products: {
        Row: {
          cost_eur: number
          environment: string
          kinguin_id: number
          kinguin_product_id: string
          product_id: string
          region: string
          supplier_stock: number
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          cost_eur: number
          environment: string
          kinguin_id: number
          kinguin_product_id: string
          product_id: string
          region: string
          supplier_stock?: number
          synced_at?: string
        }
        Update: {
          cost_eur?: number
          environment?: string
          kinguin_id?: number
          kinguin_product_id?: string
          product_id?: string
          region?: string
          supplier_stock?: number
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kinguin_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      kinguin_settings: {
        Row: {
          auto_order: boolean
          environment: string
          exchange_rate: number
          id: number
          profit_mode: string
          profit_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_order?: boolean
          environment?: string
          exchange_rate?: number
          id?: number
          profit_mode?: string
          profit_value?: number
          updated_at?: string
        }
        Update: {
          auto_order?: boolean
          environment?: string
          exchange_rate?: number
          id?: number
          profit_mode?: string
          profit_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          category: string
          created_at: string
          delivered_content: string
          delivery_updated_at: string | null
          delivery_updated_by: string | null
          id: string
          payment_method: string
          price: number
          product_id: string | null
          product_key_id: string | null
          product_title: string
          purchase_request_id: string | null
          slip_path: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          delivered_content: string
          delivery_updated_at?: string | null
          delivery_updated_by?: string | null
          id?: string
          payment_method?: string
          price: number
          product_id?: string | null
          product_key_id?: string | null
          product_title: string
          purchase_request_id?: string | null
          slip_path?: string | null
          status?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          delivered_content?: string
          delivery_updated_at?: string | null
          delivery_updated_by?: string | null
          id?: string
          payment_method?: string
          price?: number
          product_id?: string | null
          product_key_id?: string | null
          product_title?: string
          purchase_request_id?: string | null
          slip_path?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_product_key_id_fkey"
            columns: ["product_key_id"]
            isOneToOne: false
            referencedRelation: "product_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          created_at: string
          id: string
          image_path: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_path: string
          product_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_keys: {
        Row: {
          content: string
          created_at: string
          id: string
          product_id: string
          sold_at: string | null
          sold_to: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          product_id: string
          sold_at?: string | null
          sold_to?: string | null
          status?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          product_id?: string
          sold_at?: string | null
          sold_to?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_keys_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_videos: {
        Row: {
          created_at: string
          id: string
          product_id: string
          sort_order: number
          thumbnail_url: string | null
          title: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          video_url: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_videos_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          about_the_game: string
          category: string
          cover_url: string | null
          created_at: string
          description: string
          genres: string[]
          id: string
          is_active: boolean
          key_region: string
          original_price: number
          pc_requirements_minimum: string
          pc_requirements_recommended: string
          play_instructions: string | null
          price: number
          product_type: string
          steam_app_id: string | null
          steam_features: string[]
          thai_mod_info: string | null
          thailand_activation: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          about_the_game?: string
          category: string
          cover_url?: string | null
          created_at?: string
          description?: string
          genres?: string[]
          id?: string
          is_active?: boolean
          key_region?: string
          original_price: number
          pc_requirements_minimum?: string
          pc_requirements_recommended?: string
          play_instructions?: string | null
          price: number
          product_type?: string
          steam_app_id?: string | null
          steam_features?: string[]
          thai_mod_info?: string | null
          thailand_activation?: string
          title: string
          updated_at?: string
        }
        Update: {
          about_the_game?: string
          category?: string
          cover_url?: string | null
          created_at?: string
          description?: string
          genres?: string[]
          id?: string
          is_active?: boolean
          key_region?: string
          original_price?: number
          pc_requirements_minimum?: string
          pc_requirements_recommended?: string
          play_instructions?: string | null
          price?: number
          product_type?: string
          steam_app_id?: string | null
          steam_features?: string[]
          thai_mod_info?: string | null
          thailand_activation?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          balance: number
          created_at: string
          email: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          email?: string | null
          id: string
        }
        Update: {
          balance?: number
          created_at?: string
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          body: string
          created_at: string
          display_name: string
          id: string
          order_id: string
          rating: number
          scope: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          display_name: string
          id?: string
          order_id: string
          rating: number
          scope: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          display_name?: string
          id?: string
          order_id?: string
          rating?: number
          scope?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_banner: {
        Row: {
          description: string
          id: number
          image_path: string | null
          subtitle: string
          title: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          id?: number
          image_path?: string | null
          subtitle?: string
          title?: string
        }
        Update: {
          description?: string
          id?: number
          image_path?: string | null
          subtitle?: string
          title?: string
        }
        Relationships: []
      }
      store_contact: {
        Row: {
          email: string
          facebook_text: string
          facebook_url: string
          hours: string
          id: number
          line_text: string
          line_url: string
          show_email: boolean
          show_facebook: boolean
          show_hours: boolean
          show_line: boolean
        }
        ComputedFields: never
        Insert: {
          email?: string
          facebook_text?: string
          facebook_url?: string
          hours?: string
          id?: number
          line_text?: string
          line_url?: string
          show_email?: boolean
          show_facebook?: boolean
          show_hours?: boolean
          show_line?: boolean
        }
        Update: {
          email?: string
          facebook_text?: string
          facebook_url?: string
          hours?: string
          id?: number
          line_text?: string
          line_url?: string
          show_email?: boolean
          show_facebook?: boolean
          show_hours?: boolean
          show_line?: boolean
        }
        Relationships: []
      }
      topup_requests: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          method: string
          reference: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          slip_path: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          method: string
          reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slip_path?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          method?: string
          reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          slip_path?: string | null
          status?: string
          user_id?: string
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
      wallet_adjustments: {
        Row: {
          admin_id: string
          amount: number
          balance_after: number
          balance_before: number
          created_at: string
          id: string
          note: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          amount: number
          balance_after: number
          balance_before: number
          created_at?: string
          id?: string
          note: string
          user_id: string
        }
        Update: {
          admin_id?: string
          amount?: number
          balance_after?: number
          balance_before?: number
          created_at?: string
          id?: string
          note?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_adjustments_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_adjustments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_wallet: {
        Args: { _amount: number; _note: string; _user_id: string }
        Returns: number
      }
      admin_replace_order_delivery: {
        Args: { _content: string; _order_id: string }
        Returns: undefined
      }
      admin_sales_summary: {
        Args: { _from: string; _to: string }
        Returns: {
          order_count: number
          product_revenue: number
          product_title: string
          quantity: number
          revenue: number
        }[]
      }
      approve_topup: { Args: { _request_id: string }; Returns: undefined }
      claim_kinguin_order: { Args: { _order_id: string }; Returns: boolean }
      complete_kinguin_order: {
        Args: { _key: string; _order_id: string; _supplier_order_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      product_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          available: number
          product_id: string
          sold: number
        }[]
      }
      public_reviews: {
        Args: { _offset?: number; _product_id?: string }
        Returns: {
          body: string
          created_at: string
          display_name: string
          id: string
          product_title: string
          rating: number
          scope: string
        }[]
      }
      purchase_product: { Args: { _product_id: string }; Returns: string }
      refund_kinguin_order: { Args: { _order_id: string }; Returns: undefined }
      reject_topup: {
        Args: { _note?: string; _request_id: string }
        Returns: undefined
      }
      reserve_kinguin_order: {
        Args: {
          _expected_price: number
          _payment_method: string
          _product_id: string
          _request_id: string
          _slip_path?: string
        }
        Returns: string
      }
      review_summary: {
        Args: { _product_id?: string }
        Returns: {
          average: number
          total: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
