export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      organizations: {
        Row: {
          address: string;
          city: string;
          created_at: string;
          designation: string;
          email: string;
          gst_no: string;
          id: string;
          mobile: string;
          org_name: string;
          org_type: string;
          rep_name: string;
          state: string;
          updated_at: string;
          user_id: string;
          website: string;
        };
        Insert: {
          address: string;
          city: string;
          created_at?: string;
          designation: string;
          email: string;
          gst_no?: string;
          id?: string;
          mobile: string;
          org_name: string;
          org_type: string;
          rep_name: string;
          state: string;
          updated_at?: string;
          user_id: string;
          website?: string;
        };
        Update: {
          address?: string;
          city?: string;
          created_at?: string;
          designation?: string;
          email?: string;
          gst_no?: string;
          id?: string;
          mobile?: string;
          org_name?: string;
          org_type?: string;
          rep_name?: string;
          state?: string;
          updated_at?: string;
          user_id?: string;
          website?: string;
        };
        Relationships: [];
      };
      phase1_submissions: {
        Row: {
          co_applicants: Json;
          concept_briefing_file_name: string;
          concept_briefing_file_path: string;
          concept_summary: string;
          consent_given: boolean;
          created_at: string;
          declarations: Json;
          feasibility_file_name: string;
          feasibility_file_path: string;
          id: string;
          innovation_writeup: string;
          is_stage1_awardee: boolean;
          lead_applicant_name: string;
          organization_id: string;
          problem_statement: string;
          proposal_title: string;
          reference_no: string;
          scalability_file_name: string;
          scalability_file_path: string;
          schematic_files: Json;
          status: string;
          updated_at: string;
          version: number;
        };
        Insert: {
          co_applicants?: Json;
          concept_briefing_file_name: string;
          concept_briefing_file_path: string;
          concept_summary: string;
          consent_given?: boolean;
          created_at?: string;
          declarations?: Json;
          feasibility_file_name: string;
          feasibility_file_path: string;
          id?: string;
          innovation_writeup: string;
          is_stage1_awardee?: boolean;
          lead_applicant_name: string;
          organization_id: string;
          problem_statement: string;
          proposal_title: string;
          reference_no: string;
          scalability_file_name: string;
          scalability_file_path: string;
          schematic_files?: Json;
          status?: string;
          updated_at?: string;
          version?: number;
        };
        Update: {
          co_applicants?: Json;
          concept_briefing_file_name?: string;
          concept_briefing_file_path?: string;
          concept_summary?: string;
          consent_given?: boolean;
          created_at?: string;
          declarations?: Json;
          feasibility_file_name?: string;
          feasibility_file_path?: string;
          id?: string;
          innovation_writeup?: string;
          is_stage1_awardee?: boolean;
          lead_applicant_name?: string;
          organization_id?: string;
          problem_statement?: string;
          proposal_title?: string;
          reference_no?: string;
          scalability_file_name?: string;
          scalability_file_path?: string;
          schematic_files?: Json;
          status?: string;
          updated_at?: string;
          version?: number;
        };
        Relationships: [];
      };
      phase1_evaluations: {
        Row: {
          comments: string;
          concept_score: number | null;
          created_at: string;
          evaluator_id: string;
          feasibility_score: number | null;
          id: string;
          innovation_score: number | null;
          scalability_score: number | null;
          schematic_score: number | null;
          status: string;
          submission_id: string;
          updated_at: string;
          weighted_total: number | null;
        };
        Insert: {
          comments?: string;
          concept_score?: number | null;
          created_at?: string;
          evaluator_id: string;
          feasibility_score?: number | null;
          id?: string;
          innovation_score?: number | null;
          scalability_score?: number | null;
          schematic_score?: number | null;
          status?: string;
          submission_id: string;
          updated_at?: string;
        };
        Update: {
          comments?: string;
          concept_score?: number | null;
          created_at?: string;
          evaluator_id?: string;
          feasibility_score?: number | null;
          id?: string;
          innovation_score?: number | null;
          scalability_score?: number | null;
          schematic_score?: number | null;
          status?: string;
          submission_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      phase1_submission_versions: {
        Row: {
          archived_at: string;
          id: string;
          snapshot: Json;
          submission_id: string;
          version: number;
        };
        Insert: {
          archived_at?: string;
          id?: string;
          snapshot: Json;
          submission_id: string;
          version: number;
        };
        Update: {
          archived_at?: string;
          id?: string;
          snapshot?: Json;
          submission_id?: string;
          version?: number;
        };
        Relationships: [];
      };
      phase2_submissions: {
        Row: {
          created_at: string;
          detailed_intro_file_name: string;
          detailed_intro_file_path: string;
          drawings_file_name: string;
          drawings_file_path: string;
          final_dpr_file_name: string;
          final_dpr_file_path: string;
          id: string;
          innovation_description_file_name: string;
          innovation_description_file_path: string;
          lab_demo_file_name: string;
          lab_demo_file_path: string;
          methodology_file_name: string;
          methodology_file_path: string;
          organization_id: string;
          phase1_submission_id: string;
          presentation_file_name: string;
          presentation_file_path: string;
          problem_statement: string;
          reference_no: string;
          simulations_file_name: string;
          simulations_file_path: string;
          status: string;
          timeline_file_name: string;
          timeline_file_path: string;
          trl_level: string;
          trl_support_file_name: string;
          trl_support_file_path: string;
          updated_at: string;
          version: number;
        };
        Insert: {
          created_at?: string;
          detailed_intro_file_name: string;
          detailed_intro_file_path: string;
          drawings_file_name: string;
          drawings_file_path: string;
          final_dpr_file_name: string;
          final_dpr_file_path: string;
          id?: string;
          innovation_description_file_name: string;
          innovation_description_file_path: string;
          lab_demo_file_name: string;
          lab_demo_file_path: string;
          methodology_file_name: string;
          methodology_file_path: string;
          organization_id: string;
          phase1_submission_id: string;
          presentation_file_name: string;
          presentation_file_path: string;
          problem_statement: string;
          reference_no: string;
          simulations_file_name: string;
          simulations_file_path: string;
          status?: string;
          timeline_file_name: string;
          timeline_file_path: string;
          trl_level: string;
          trl_support_file_name: string;
          trl_support_file_path: string;
          updated_at?: string;
          version?: number;
        };
        Update: {
          created_at?: string;
          detailed_intro_file_name?: string;
          detailed_intro_file_path?: string;
          drawings_file_name?: string;
          drawings_file_path?: string;
          final_dpr_file_name?: string;
          final_dpr_file_path?: string;
          id?: string;
          innovation_description_file_name?: string;
          innovation_description_file_path?: string;
          lab_demo_file_name?: string;
          lab_demo_file_path?: string;
          methodology_file_name?: string;
          methodology_file_path?: string;
          organization_id?: string;
          phase1_submission_id?: string;
          presentation_file_name?: string;
          presentation_file_path?: string;
          problem_statement?: string;
          reference_no?: string;
          simulations_file_name?: string;
          simulations_file_path?: string;
          status?: string;
          timeline_file_name?: string;
          timeline_file_path?: string;
          trl_level?: string;
          trl_support_file_name?: string;
          trl_support_file_path?: string;
          updated_at?: string;
          version?: number;
        };
        Relationships: [];
      };
      phase2_submission_versions: {
        Row: {
          archived_at: string;
          id: string;
          snapshot: Json;
          submission_id: string;
          version: number;
        };
        Insert: {
          archived_at?: string;
          id?: string;
          snapshot: Json;
          submission_id: string;
          version: number;
        };
        Update: {
          archived_at?: string;
          id?: string;
          snapshot?: Json;
          submission_id?: string;
          version?: number;
        };
        Relationships: [];
      };
      registrations: {
        Row: {
          abstract_text: string;
          abstract_title: string;
          category: string;
          consent_given: boolean;
          created_at: string;
          declarations: Json;
          id: string;
          institution: string;
          leader_email: string;
          leader_name: string;
          leader_phone: string;
          members: Json;
          problem_statement: string;
          proposal_file_name: string;
          proposal_file_path: string;
          status: string;
          team_name: string;
        };
        Insert: {
          abstract_text: string;
          abstract_title: string;
          category: string;
          consent_given?: boolean;
          created_at?: string;
          declarations?: Json;
          id?: string;
          institution: string;
          leader_email: string;
          leader_name: string;
          leader_phone: string;
          members?: Json;
          problem_statement?: string;
          proposal_file_name?: string;
          proposal_file_path?: string;
          status?: string;
          team_name: string;
        };
        Update: {
          abstract_text?: string;
          abstract_title?: string;
          category?: string;
          consent_given?: boolean;
          created_at?: string;
          declarations?: Json;
          id?: string;
          institution?: string;
          leader_email?: string;
          leader_name?: string;
          leader_phone?: string;
          members?: Json;
          problem_statement?: string;
          proposal_file_name?: string;
          proposal_file_path?: string;
          status?: string;
          team_name?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      next_phase1_reference: {
        Args: {
          _ps: string;
        };
        Returns: string;
      };
      next_phase2_reference: {
        Args: {
          _ps: string;
        };
        Returns: string;
      };
    };
    Enums: {
      app_role: "admin" | "user" | "evaluator";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "evaluator"],
    },
  },
} as const;
