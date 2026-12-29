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
      account_security: {
        Row: {
          require_mfa: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          require_mfa?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          require_mfa?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message: string
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          amount: number
          buyer_id: string | null
          buyer_name: string
          created_at: string
          currency: string
          id: string
          order_code: string
          paid_at: string | null
          payment_reference: string | null
          payment_status: string
          product_id: string
          product_title: string
          seller_id: string
          seller_name: string
          status: string
          updated_at: string
          verified_at: string | null
        }
        Insert: {
          amount: number
          buyer_id?: string | null
          buyer_name?: string
          created_at?: string
          currency?: string
          id?: string
          order_code?: string
          paid_at?: string | null
          payment_reference?: string | null
          payment_status?: string
          product_id: string
          product_title: string
          seller_id: string
          seller_name: string
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          amount?: number
          buyer_id?: string | null
          buyer_name?: string
          created_at?: string
          currency?: string
          id?: string
          order_code?: string
          paid_at?: string | null
          payment_reference?: string | null
          payment_status?: string
          product_id?: string
          product_title?: string
          seller_id?: string
          seller_name?: string
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          created_at: string
          currency: string
          description: string
          id: string
          is_sold: boolean
          condition: string
          images: string[]
          price: number
          seller_id: string
          seller_name: string
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          currency?: string
          description?: string
          id: string
          is_sold?: boolean
          condition?: string
          images?: string[]
          price: number
          seller_id: string
          seller_name: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          currency?: string
          description?: string
          id?: string
          is_sold?: boolean
          condition?: string
          images?: string[]
          price?: number
          seller_id?: string
          seller_name?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          business_name: string
          created_at: string
          email: string
          full_name: string
          id: string
          rating_avg: number
          role: string
          university: string
          review_count: number
        }
        Insert: {
          business_name?: string
          created_at?: string
          email?: string
          full_name?: string
          id: string
          rating_avg?: number
          role?: string
          university?: string
          review_count?: number
        }
        Update: {
          business_name?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          rating_avg?: number
          role?: string
          university?: string
          review_count?: number
        }
        Relationships: []
      }
      seller_verifications: {
        Row: {
          created_at: string
          extracted_name: string | null
          extracted_student_number: string | null
          id: string
          id_back_path: string | null
          id_front_path: string
          ocr_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          extracted_name?: string | null
          extracted_student_number?: string | null
          id?: string
          id_back_path?: string | null
          id_front_path: string
          ocr_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          extracted_name?: string | null
          extracted_student_number?: string | null
          id?: string
          id_back_path?: string | null
          id_front_path?: string
          ocr_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          allow_messages: boolean
          avatar_url: string
          bio: string
          campus_location: string
          created_at: string
          distance_filter: string
          id: string
          language: string
          notification_item_sold: boolean
          notification_meetup_reminders: boolean
          notification_messages: boolean
          notification_new_listings: boolean
          notification_orders: boolean
          notification_price_drops: boolean
          notification_promotions: boolean
          notification_reviews: boolean
          phone_number: string
          preferred_categories: string[]
          price_alert_max: number | null
          price_alert_min: number | null
          show_online_status: boolean
          show_profile_public: boolean
          show_sold_items: boolean
          theme_preference: string
          two_factor_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_messages?: boolean
          avatar_url?: string
          bio?: string
          campus_location?: string
          created_at?: string
          distance_filter?: string
          id?: string
          language?: string
          notification_item_sold?: boolean
          notification_meetup_reminders?: boolean
          notification_messages?: boolean
          notification_new_listings?: boolean
          notification_orders?: boolean
          notification_price_drops?: boolean
          notification_promotions?: boolean
          notification_reviews?: boolean
          phone_number?: string
          preferred_categories?: string[]
          price_alert_max?: number | null
          price_alert_min?: number | null
          show_online_status?: boolean
          show_profile_public?: boolean
          show_sold_items?: boolean
          theme_preference?: string
          two_factor_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_messages?: boolean
          avatar_url?: string
          bio?: string
          campus_location?: string
          created_at?: string
          distance_filter?: string
          id?: string
          language?: string
          notification_item_sold?: boolean
          notification_meetup_reminders?: boolean
          notification_messages?: boolean
          notification_new_listings?: boolean
          notification_orders?: boolean
          notification_price_drops?: boolean
          notification_promotions?: boolean
          notification_reviews?: boolean
          phone_number?: string
          preferred_categories?: string[]
          price_alert_max?: number | null
          price_alert_min?: number | null
          show_online_status?: boolean
          show_profile_public?: boolean
          show_sold_items?: boolean
          theme_preference?: string
          two_factor_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_attempts: {
        Row: {
          attempt: number
          created_at: string
          duration_ms: number | null
          error_message: string | null
          event_type: string | null
          http_status: number | null
          id: string
          order_id: string | null
          outcome: string
          payload: Json | null
          reference: string | null
          request_id: string
          retried: boolean
        }
        Insert: {
          attempt?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event_type?: string | null
          http_status?: number | null
          id?: string
          order_id?: string | null
          outcome: string
          payload?: Json | null
          reference?: string | null
          request_id: string
          retried?: boolean
        }
        Update: {
          attempt?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          event_type?: string | null
          http_status?: number | null
          id?: string
          order_id?: string | null
          outcome?: string
          payload?: Json | null
          reference?: string | null
          request_id?: string
          retried?: boolean
        }
        Relationships: []
      }
      wishlists: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_seller_profiles: {
        Row: {
          business_name: string | null
          full_name: string | null
          id: string | null
          university: string | null
        }
        Insert: {
          business_name?: string | null
          full_name?: string | null
          id?: string | null
          university?: string | null
        }
        Update: {
          business_name?: string | null
          full_name?: string | null
          id?: string | null
          university?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      set_mfa_enforced: {
        Args: { _required: boolean }
        Returns: undefined
      }
      search_marketplace_products: {
        Args: {
          _category?: string | null
          _conditions?: string[] | null
          _cursor_created_at?: string | null
          _cursor_id?: string | null
          _cursor_price?: number | null
          _max_price?: number | null
          _min_price?: number | null
          _page_size?: number
          _search?: string | null
          _sort?: string
        }
        Returns: {
          category: string
          condition: string
          created_at: string
          currency: string
          description: string
          id: string
          images: string[]
          is_sold: boolean
          price: number
          seller_id: string
          seller_name: string
          title: string
          updated_at: string
        }[]
      }
      admin_list_orders: {
        Args: never
        Returns: {
          amount: number
          buyer_id: string | null
          buyer_name: string
          created_at: string
          currency: string
          id: string
          order_code: string
          paid_at: string | null
          payment_reference: string | null
          payment_status: string
          product_id: string
          product_title: string
          seller_id: string
          seller_name: string
          status: string
          updated_at: string
          verified_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_profiles: {
        Args: never
        Returns: {
          business_name: string
          created_at: string
          email: string
          full_name: string
          id: string
          role: string
          university: string
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_verifications: {
        Args: never
        Returns: {
          created_at: string
          extracted_name: string | null
          extracted_student_number: string | null
          id: string
          id_back_path: string | null
          id_front_path: string
          ocr_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "seller_verifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_list_webhook_attempts: {
        Args: { _limit?: number }
        Returns: {
          attempt: number
          created_at: string
          duration_ms: number | null
          error_message: string | null
          event_type: string | null
          http_status: number | null
          id: string
          order_id: string | null
          outcome: string
          payload: Json | null
          reference: string | null
          request_id: string
          retried: boolean
        }[]
        SetofOptions: {
          from: "*"
          to: "webhook_attempts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_review_verification: {
        Args: { _approve: boolean; _notes: string; _verification_id: string }
        Returns: {
          created_at: string
          extracted_name: string | null
          extracted_student_number: string | null
          id: string
          id_back_path: string | null
          id_front_path: string
          ocr_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "seller_verifications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_update_role: {
        Args: { _new_role: string; _user_id: string }
        Returns: undefined
      }
      buyer_cancel_order: { Args: { _order_id: string }; Returns: undefined }
      create_order: {
        Args: { _product_id: string }
        Returns: {
          amount: number
          buyer_id: string | null
          buyer_name: string
          created_at: string
          currency: string
          id: string
          order_code: string
          paid_at: string | null
          payment_reference: string | null
          payment_status: string
          product_id: string
          product_title: string
          seller_id: string
          seller_name: string
          status: string
          updated_at: string
          verified_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_pending_order: {
        Args: { _product_id: string }
        Returns: {
          amount: number
          buyer_id: string | null
          buyer_name: string
          created_at: string
          currency: string
          id: string
          order_code: string
          paid_at: string | null
          payment_reference: string | null
          payment_status: string
          product_id: string
          product_title: string
          seller_id: string
          seller_name: string
          status: string
          updated_at: string
          verified_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_own_role: { Args: { _user_id: string }; Returns: string }
      get_own_verification_status: { Args: never; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      mark_order_paid: {
        Args: { _order_id: string; _reference: string }
        Returns: {
          amount: number
          buyer_id: string | null
          buyer_name: string
          created_at: string
          currency: string
          id: string
          order_code: string
          paid_at: string | null
          payment_reference: string | null
          payment_status: string
          product_id: string
          product_title: string
          seller_id: string
          seller_name: string
          status: string
          updated_at: string
          verified_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      seller_confirm_order: { Args: { _order_id: string }; Returns: undefined }
      seller_dispute_order: { Args: { _order_id: string }; Returns: undefined }
      submit_seller_verification: {
        Args: { _back_path: string; _front_path: string }
        Returns: {
          created_at: string
          extracted_name: string | null
          extracted_student_number: string | null
          id: string
          id_back_path: string | null
          id_front_path: string
          ocr_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "seller_verifications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      verify_order_by_code: {
        Args: { _order_code?: string; _order_id?: string }
        Returns: {
          amount: number
          buyer_id: string | null
          buyer_name: string
          created_at: string
          currency: string
          id: string
          order_code: string
          paid_at: string | null
          payment_reference: string | null
          payment_status: string
          product_id: string
          product_title: string
          seller_id: string
          seller_name: string
          status: string
          updated_at: string
          verified_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
