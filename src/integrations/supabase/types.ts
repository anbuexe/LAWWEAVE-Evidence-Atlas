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
      audit_events: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: number
          meta: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: never
          meta?: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: never
          meta?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      authorities: {
        Row: {
          created_at: string
          id: string
          jurisdiction_id: string
          name: string
          official_url: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          jurisdiction_id: string
          name: string
          official_url?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          jurisdiction_id?: string
          name?: string
          official_url?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "authorities_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "authorities_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      findings: {
        Row: {
          alternative_interpretations: string[]
          assigned_to: string | null
          classification: Database["public"]["Enums"]["finding_class"]
          code: string
          confidence: string
          created_at: string
          created_by: string
          explanation: string
          id: string
          missing_evidence: string[]
          obligation_a: string
          obligation_b: string
          origin: string
          reasoning: string | null
          stage: Database["public"]["Enums"]["finding_stage"]
          verified_at: string | null
          verified_by: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          alternative_interpretations?: string[]
          assigned_to?: string | null
          classification: Database["public"]["Enums"]["finding_class"]
          code?: string
          confidence?: string
          created_at?: string
          created_by?: string
          explanation: string
          id?: string
          missing_evidence?: string[]
          obligation_a: string
          obligation_b: string
          origin?: string
          reasoning?: string | null
          stage?: Database["public"]["Enums"]["finding_stage"]
          verified_at?: string | null
          verified_by?: string | null
          workspace_id: string
        }
        Update: {
          alternative_interpretations?: string[]
          assigned_to?: string | null
          classification?: Database["public"]["Enums"]["finding_class"]
          code?: string
          confidence?: string
          created_at?: string
          created_by?: string
          explanation?: string
          id?: string
          missing_evidence?: string[]
          obligation_a?: string
          obligation_b?: string
          origin?: string
          reasoning?: string | null
          stage?: Database["public"]["Enums"]["finding_stage"]
          verified_at?: string | null
          verified_by?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "findings_obligation_a_fkey"
            columns: ["obligation_a"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "findings_obligation_b_fkey"
            columns: ["obligation_b"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "findings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      jurisdictions: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jurisdictions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      obligations: {
        Row: {
          business_process: string | null
          clause_ref: string | null
          created_at: string
          created_by: string
          effective_from: string | null
          excerpt: string
          id: string
          source_id: string
          source_version_id: string | null
          subject: string
          title: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          business_process?: string | null
          clause_ref?: string | null
          created_at?: string
          created_by?: string
          effective_from?: string | null
          excerpt: string
          id?: string
          source_id: string
          source_version_id?: string | null
          subject: string
          title: string
          workspace_id: string
        }
        Update: {
          business_process?: string | null
          clause_ref?: string | null
          created_at?: string
          created_by?: string
          effective_from?: string | null
          excerpt?: string
          id?: string
          source_id?: string
          source_version_id?: string | null
          subject?: string
          title?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obligations_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obligations_source_version_id_fkey"
            columns: ["source_version_id"]
            isOneToOne: false
            referencedRelation: "source_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obligations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      relationships: {
        Row: {
          basis_excerpt: string | null
          created_at: string
          created_by: string
          from_obligation: string
          id: string
          kind: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["verif_status"]
          to_obligation: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          basis_excerpt?: string | null
          created_at?: string
          created_by?: string
          from_obligation: string
          id?: string
          kind: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verif_status"]
          to_obligation: string
          workspace_id: string
        }
        Update: {
          basis_excerpt?: string | null
          created_at?: string
          created_by?: string
          from_obligation?: string
          id?: string
          kind?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verif_status"]
          to_obligation?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationships_from_obligation_fkey"
            columns: ["from_obligation"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationships_to_obligation_fkey"
            columns: ["to_obligation"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationships_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      review_events: {
        Row: {
          actor: string
          body: string | null
          coi_declared: boolean | null
          created_at: string
          finding_id: string
          from_stage: Database["public"]["Enums"]["finding_stage"] | null
          id: string
          kind: string
          to_stage: Database["public"]["Enums"]["finding_stage"] | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          body?: string | null
          coi_declared?: boolean | null
          created_at?: string
          finding_id: string
          from_stage?: Database["public"]["Enums"]["finding_stage"] | null
          id?: string
          kind: string
          to_stage?: Database["public"]["Enums"]["finding_stage"] | null
          workspace_id: string
        }
        Update: {
          actor?: string
          body?: string | null
          coi_declared?: boolean | null
          created_at?: string
          finding_id?: string
          from_stage?: Database["public"]["Enums"]["finding_stage"] | null
          id?: string
          kind?: string
          to_stage?: Database["public"]["Enums"]["finding_stage"] | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_events_finding_id_fkey"
            columns: ["finding_id"]
            isOneToOne: false
            referencedRelation: "findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_events_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      source_versions: {
        Row: {
          effective_date: string | null
          extracted_text: string | null
          extraction_meta: NonNullable<Json>
          file_name: string
          id: string
          integrity_checked_at: string | null
          integrity_ok: boolean | null
          mime_type: string | null
          sha256: string
          size_bytes: number
          source_id: string
          storage_path: string
          uploaded_at: string
          uploaded_by: string
          version_no: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          effective_date?: string | null
          extracted_text?: string | null
          extraction_meta?: NonNullable<Json>
          file_name: string
          id?: string
          integrity_checked_at?: string | null
          integrity_ok?: boolean | null
          mime_type?: string | null
          sha256: string
          size_bytes: number
          source_id: string
          storage_path: string
          uploaded_at?: string
          uploaded_by?: string
          version_no: number
          workspace_id: string
        }
        Update: {
          effective_date?: string | null
          extracted_text?: string | null
          extraction_meta?: NonNullable<Json>
          file_name?: string
          id?: string
          integrity_checked_at?: string | null
          integrity_ok?: boolean | null
          mime_type?: string | null
          sha256?: string
          size_bytes?: number
          source_id?: string
          storage_path?: string
          uploaded_at?: string
          uploaded_by?: string
          version_no?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "source_versions_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_versions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      sources: {
        Row: {
          authority_id: string | null
          created_at: string
          created_by: string
          effective_date: string | null
          id: string
          jurisdiction_id: string
          official_publication: boolean
          provenance: string | null
          publication_date: string | null
          source_type: string
          source_url: string | null
          title: string
          verification_status: Database["public"]["Enums"]["verif_status"]
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          authority_id?: string | null
          created_at?: string
          created_by?: string
          effective_date?: string | null
          id?: string
          jurisdiction_id: string
          official_publication?: boolean
          provenance?: string | null
          publication_date?: string | null
          source_type?: string
          source_url?: string | null
          title: string
          verification_status?: Database["public"]["Enums"]["verif_status"]
          workspace_id: string
        }
        Update: {
          authority_id?: string | null
          created_at?: string
          created_by?: string
          effective_date?: string | null
          id?: string
          jurisdiction_id?: string
          official_publication?: boolean
          provenance?: string | null
          publication_date?: string | null
          source_type?: string
          source_url?: string | null
          title?: string
          verification_status?: Database["public"]["Enums"]["verif_status"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sources_authority_id_fkey"
            columns: ["authority_id"]
            isOneToOne: false
            referencedRelation: "authorities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sources_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sources_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["ws_role"]
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["ws_role"]
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["ws_role"]
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_workspace: { Args: { _name: string }; Returns: string }
      is_ws_member: { Args: { _ws: string }; Returns: boolean }
      list_members: {
        Args: { _ws: string }
        Returns: {
          created_at: string
          email: string
          role: Database["public"]["Enums"]["ws_role"]
          user_id: string
        }[]
      }
      log_event: {
        Args: {
          _action: string
          _entity_id: string
          _entity_type: string
          _meta?: Json
          _ws: string
        }
        Returns: undefined
      }
      remove_member: {
        Args: { _user: string; _ws: string }
        Returns: undefined
      }
      set_member: {
        Args: {
          _email: string
          _role: Database["public"]["Enums"]["ws_role"]
          _ws: string
        }
        Returns: undefined
      }
      set_source_verification: {
        Args: {
          _source: string
          _status: Database["public"]["Enums"]["verif_status"]
        }
        Returns: undefined
      }
      transition_finding: {
        Args: {
          _coi?: boolean
          _comment: string
          _finding: string
          _to: Database["public"]["Enums"]["finding_stage"]
        }
        Returns: undefined
      }
      ws_has_role: {
        Args: { _roles: Database["public"]["Enums"]["ws_role"][]; _ws: string }
        Returns: boolean
      }
    }
    Enums: {
      finding_class:
        | "confirmed_textual_inconsistency"
        | "potential_conflict"
        | "unresolved_interpretation"
      finding_stage:
        | "draft"
        | "automated_analysis"
        | "analyst_review"
        | "independent_review"
        | "legal_approval"
        | "verified"
        | "rejected"
        | "archived"
      verif_status: "unverified" | "verified" | "disputed"
      ws_role:
        | "owner"
        | "admin"
        | "analyst"
        | "reviewer"
        | "legal_approver"
        | "viewer"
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
      finding_class: [
        "confirmed_textual_inconsistency",
        "potential_conflict",
        "unresolved_interpretation",
      ],
      finding_stage: [
        "draft",
        "automated_analysis",
        "analyst_review",
        "independent_review",
        "legal_approval",
        "verified",
        "rejected",
        "archived",
      ],
      verif_status: ["unverified", "verified", "disputed"],
      ws_role: [
        "owner",
        "admin",
        "analyst",
        "reviewer",
        "legal_approver",
        "viewer",
      ],
    },
  },
} as const
