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
      access_requests: {
        Row: {
          assigned_role: Database["public"]["Enums"]["app_role"] | null
          created_at: string
          email: string
          id: string
          note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewed_by_email: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_role?: Database["public"]["Enums"]["app_role"] | null
          created_at?: string
          email: string
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewed_by_email?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_role?: Database["public"]["Enums"]["app_role"] | null
          created_at?: string
          email?: string
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewed_by_email?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      employee_history: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          employee_uuid: string
          id: string
          new_record: NonNullable<Json>
          old_record: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          employee_uuid: string
          id?: string
          new_record: NonNullable<Json>
          old_record?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          employee_uuid?: string
          id?: string
          new_record?: NonNullable<Json>
          old_record?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_history_employee_uuid_fkey"
            columns: ["employee_uuid"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          created_at: string
          department: string
          employee_id: string
          employment_status: string
          first_name: string
          hire_date: string
          id: string
          job_title: string
          last_name: string
          shift_assignment: string
          supervisor: string
          termination_date: string | null
          termination_department: string | null
          termination_notes: string | null
          termination_processed_by: string | null
          termination_processed_by_email: string | null
          termination_reason: string | null
          termination_recorded_at: string | null
          updated_at: string
          work_email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department: string
          employee_id: string
          employment_status?: string
          first_name: string
          hire_date: string
          id?: string
          job_title: string
          last_name: string
          shift_assignment?: string
          supervisor?: string
          termination_date?: string | null
          termination_department?: string | null
          termination_notes?: string | null
          termination_processed_by?: string | null
          termination_processed_by_email?: string | null
          termination_reason?: string | null
          termination_recorded_at?: string | null
          updated_at?: string
          work_email: string
        }
        Update: {
          created_at?: string
          department?: string
          employee_id?: string
          employment_status?: string
          first_name?: string
          hire_date?: string
          id?: string
          job_title?: string
          last_name?: string
          shift_assignment?: string
          supervisor?: string
          termination_date?: string | null
          termination_department?: string | null
          termination_notes?: string | null
          termination_processed_by?: string | null
          termination_processed_by_email?: string | null
          termination_reason?: string | null
          termination_recorded_at?: string | null
          updated_at?: string
          work_email?: string
        }
        Relationships: []
      }
      role_audit_log: {
        Row: {
          action: string
          actor_email: string
          actor_id: string
          created_at: string
          details: string | null
          id: string
          new_role: Database["public"]["Enums"]["app_role"] | null
          previous_role: Database["public"]["Enums"]["app_role"] | null
          target_email: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email: string
          actor_id: string
          created_at?: string
          details?: string | null
          id?: string
          new_role?: Database["public"]["Enums"]["app_role"] | null
          previous_role?: Database["public"]["Enums"]["app_role"] | null
          target_email: string
          target_user_id: string
        }
        Update: {
          action?: string
          actor_email?: string
          actor_id?: string
          created_at?: string
          details?: string | null
          id?: string
          new_role?: Database["public"]["Enums"]["app_role"] | null
          previous_role?: Database["public"]["Enums"]["app_role"] | null
          target_email?: string
          target_user_id?: string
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
      workforce_events: {
        Row: {
          created_at: string
          employee_uuid: string
          event_date: string
          event_type: string
          hours: number
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_uuid: string
          event_date: string
          event_type: string
          hours?: number
          id?: string
        }
        Update: {
          created_at?: string
          employee_uuid?: string
          event_date?: string
          event_type?: string
          hours?: number
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workforce_events_employee_uuid_fkey"
            columns: ["employee_uuid"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      department_summary: {
        Row: {
          department: string | null
          headcount: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      event_summary: {
        Row: {
          attendance_occurrences: number | null
          overtime_hours: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      termination_department_summary: {
        Row: {
          department: string | null
          terminations: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      termination_month_summary: {
        Row: {
          termination_month: string | null
          terminations: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      workforce_summary: {
        Row: {
          active: number | null
          inactive: number | null
          on_leave: number | null
          terminated: number | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      active_admin_count: {
        Args: { _exclude_user_id?: string }
        Returns: number
      }
      admin_assign_user_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _target_user_id: string
        }
        Returns: undefined
      }
      admin_review_access_request: {
        Args: {
          _decision: string
          _request_id: string
          _role?: Database["public"]["Enums"]["app_role"]
        }
        Returns: undefined
      }
      admin_revoke_user_role: {
        Args: { _target_user_id: string }
        Returns: undefined
      }
      can_admin_workforce: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_edit_workforce: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_read_workforce: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_terminate_workforce: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_termination_details: {
        Args: { _employee_id: string }
        Returns: {
          termination_date: string
          termination_notes: string
          termination_processed_by: string
          termination_processed_by_email: string
          termination_reason: string
          termination_recorded_at: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      submit_access_request: { Args: { _note?: string }; Returns: string }
      terminate_employee: {
        Args: {
          _employee_id: string
          _notes?: string
          _reason?: string
          _termination_date: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "viewer" | "hr"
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
      app_role: ["admin", "manager", "viewer", "hr"],
    },
  },
} as const
