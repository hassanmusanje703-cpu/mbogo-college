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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      academic_years: {
        Row: {
          created_at: string
          end_date: string
          id: string
          is_current: boolean
          name: string
          start_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          is_current?: boolean
          name: string
          start_date: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          is_current?: boolean
          name?: string
          start_date?: string
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          attendance_date: string
          id: string
          recorded_by: string
          remarks: string
          status: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendance_date: string
          id?: string
          recorded_by?: string
          remarks?: string
          status: string
          student_id: string
          updated_at?: string
        }
        Update: {
          attendance_date?: string
          id?: string
          recorded_by?: string
          remarks?: string
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      fee_entries: {
        Row: {
          academic_year_id: string
          amount: number
          created_at: string
          id: string
          kind: string
          method: string
          recorded_by: string
          reference: string
          student_id: string
          term: string
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          amount: number
          created_at?: string
          id?: string
          kind: string
          method: string
          recorded_by?: string
          reference: string
          student_id: string
          term: string
        }
        Update: {
          academic_year_id?: string
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          method?: string
          recorded_by?: string
          reference?: string
          student_id?: string
          term?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_entries_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      guardian_contacts: {
        Row: {
          email: string | null
          guardian_name: string
          phone: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          guardian_name: string
          phone: string
          student_id: string
          updated_at?: string
        }
        Update: {
          email?: string | null
          guardian_name?: string
          phone?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardian_contacts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      guardian_links: {
        Row: {
          id: string
          parent_user_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          parent_user_id: string
          student_id: string
        }
        Update: {
          id?: string
          parent_user_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardian_links_parent_user_id_fkey"
            columns: ["parent_user_id"]
            isOneToOne: false
            referencedRelation: "portal_accounts"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "guardian_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_resources: {
        Row: {
          created_at: string
          description: string
          id: string
          is_published: boolean
          level: string
          resource_type: string
          subject: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          level: string
          resource_type: string
          subject: string
          title: string
          url: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          level?: string
          resource_type?: string
          subject?: string
          title?: string
          url?: string
        }
        Relationships: []
      }
      message_drafts: {
        Row: {
          audience: string
          body: string
          created_at: string
          created_by: string
          id: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          body: string
          created_at?: string
          created_by?: string
          id?: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          created_by?: string
          id?: string
        }
        Relationships: []
      }
      portal_accounts: {
        Row: {
          created_at: string
          email: string
          full_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          admission_number: string
          class: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          level: string
          photo_url: string | null
          stream: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admission_number: string
          class?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          level?: string
          photo_url?: string | null
          stream?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admission_number?: string
          class?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          level?: string
          photo_url?: string | null
          stream?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      results: {
        Row: {
          academic_year_id: string
          average: number | null
          biology: number | null
          chemistry: number | null
          created_at: string
          english: number | null
          expires_at: string | null
          geography: number | null
          grade: string | null
          history: number | null
          id: string
          ire: number | null
          is_published: boolean
          math: number | null
          physical_education: number | null
          physics: number | null
          points: number | null
          position: number | null
          published_at: string | null
          student_id: string
          term: string
          total: number | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          average?: number | null
          biology?: number | null
          chemistry?: number | null
          created_at?: string
          english?: number | null
          expires_at?: string | null
          geography?: number | null
          grade?: never
          history?: number | null
          id?: string
          ire?: number | null
          is_published?: boolean
          math?: number | null
          physical_education?: number | null
          physics?: number | null
          points?: number | null
          position?: number | null
          published_at?: string | null
          student_id: string
          term: string
          total?: never
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          academic_year_id?: string
          average?: number | null
          biology?: number | null
          chemistry?: number | null
          created_at?: string
          english?: number | null
          expires_at?: string | null
          geography?: number | null
          grade?: never
          history?: number | null
          id?: string
          ire?: number | null
          is_published?: boolean
          math?: number | null
          physical_education?: number | null
          physics?: number | null
          points?: number | null
          position?: number | null
          published_at?: string | null
          student_id?: string
          term?: string
          total?: never
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "results_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      school_enquiries: {
        Row: {
          created_at: string
          email: string
          id: string
          kind: string
          message: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          kind: string
          message?: string
          name: string
          phone?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          kind?: string
          message?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      school_posts: {
        Row: {
          body: string
          created_at: string
          id: string
          is_published: boolean
          kind: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_published?: boolean
          kind: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_published?: boolean
          kind?: string
          title?: string
        }
        Relationships: []
      }
      student_subjects: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          subject_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          subject_name: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          subject_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_subjects_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          code: string
          created_at: string
          id: string
          max_marks: number
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          max_marks?: number
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          max_marks?: number
          name?: string
        }
        Relationships: []
      }
      teacher_subjects: {
        Row: {
          created_at: string
          id: string
          subject_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          subject_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          subject_name?: string
          user_id?: string
        }
        Relationships: []
      }
      teachers: {
        Row: {
          classes: string[]
          created_at: string
          email: string
          full_name: string
          id: string
          level: string
          streams: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          classes?: string[]
          created_at?: string
          email: string
          full_name: string
          id?: string
          level?: string
          streams?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          classes?: string[]
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          level?: string
          streams?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      [_ in never]: never
    }
    Functions: {
      get_user_profile_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_student_guardian: { Args: { _student_id: string }; Returns: boolean }
      marks_to_grade_alevel: { Args: { _marks: number }; Returns: string }
      marks_to_grade_olevel: { Args: { _marks: number }; Returns: string }
      marks_to_points: { Args: { _marks: number }; Returns: number }
      save_subject_mark: {
        Args: {
          _academic_year_id: string
          _mark: number
          _student_id: string
          _subject: string
          _term: string
        }
        Returns: string
      }
      submit_school_enquiry: {
        Args: {
          _email: string
          _kind: string
          _message?: string
          _name: string
          _phone?: string
        }
        Returns: undefined
      }
      teacher_can_access_student: {
        Args: { _student_id: string; _user_id: string }
        Returns: boolean
      }
      teaches_subject: {
        Args: { _subject: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "student" | "teacher" | "parent" | "finance"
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
      app_role: ["admin", "student", "teacher", "parent", "finance"],
    },
  },
} as const
