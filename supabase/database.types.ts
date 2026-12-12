// أنواع قاعدة البيانات، متولّدة من Supabase للمشروع bbufyzatmeuhjmkoqrmc.
// أعد توليدها بنفس الأمر بعد أي migration:
//   supabase gen types typescript --project-id bbufyzatmeuhjmkoqrmc --schema public > supabase/database.types.ts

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
      addresses: {
        Row: {
          address_text: string
          area_id: string | null
          created_at: string
          id: string
          is_default: boolean
          label: string
          lat: number | null
          lng: number | null
          notes: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_text: string
          area_id?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          lat?: number | null
          lng?: number | null
          notes?: string | null
          user_id: string
        }
        Update: {
          address_text?: string
          area_id?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          lat?: number | null
          lng?: number | null
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          note: string | null
          target_phone: string | null
          target_profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          target_phone?: string | null
          target_profile_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          note?: string | null
          target_phone?: string | null
          target_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_audit_target_profile_id_fkey"
            columns: ["target_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_configs: {
        Row: {
          agent_id: string
          config: NonNullable<Json>
          created_at: string
          id: string
          project_id: string | null
          secret_refs: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          project_id?: string | null
          secret_refs?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_id?: string
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          project_id?: string | null
          secret_refs?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_configs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_configs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_configs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_installations: {
        Row: {
          agent_id: string
          created_at: string
          environment_id: string | null
          id: string
          installed_at: string | null
          last_checked_at: string | null
          last_status: string
          updated_at: string
          user_id: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          environment_id?: string | null
          id?: string
          installed_at?: string | null
          last_checked_at?: string | null
          last_status?: string
          updated_at?: string
          user_id: string
          version?: string | null
        }
        Update: {
          agent_id?: string
          created_at?: string
          environment_id?: string | null
          id?: string
          installed_at?: string | null
          last_checked_at?: string | null
          last_status?: string
          updated_at?: string
          user_id?: string
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_installations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_installations_environment_id_fkey"
            columns: ["environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_installations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_mcp_servers: {
        Row: {
          agent_id: string
          created_at: string
          enabled: boolean
          id: string
          mcp_server_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          mcp_server_id: string
          user_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          mcp_server_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_mcp_servers_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_mcp_servers_mcp_server_id_fkey"
            columns: ["mcp_server_id"]
            isOneToOne: false
            referencedRelation: "mcp_servers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_mcp_servers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_memories: {
        Row: {
          agent_id: string
          archived: boolean
          content: string
          created_at: string
          id: string
          importance: number
          pinned: boolean
          project_id: string | null
          source: string | null
          tags: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          archived?: boolean
          content: string
          created_at?: string
          id?: string
          importance?: number
          pinned?: boolean
          project_id?: string | null
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_id?: string
          archived?: boolean
          content?: string
          created_at?: string
          id?: string
          importance?: number
          pinned?: boolean
          project_id?: string | null
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_memories_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_memories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_memories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_skills: {
        Row: {
          agent_id: string
          created_at: string
          enabled: boolean
          id: string
          skill_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          skill_id: string
          user_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          skill_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_skills_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_tools: {
        Row: {
          agent_id: string
          created_at: string
          enabled: boolean
          id: string
          tool_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          tool_id: string
          user_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          tool_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_tools_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_tools_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_tools_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          last_verified_at: string | null
          manifest: NonNullable<Json>
          name: string
          repository: string | null
          runtime_type: string
          status: string
          updated_at: string
          vendor: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id: string
          last_verified_at?: string | null
          manifest?: NonNullable<Json>
          name: string
          repository?: string | null
          runtime_type?: string
          status?: string
          updated_at?: string
          vendor: string
          website?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          last_verified_at?: string | null
          manifest?: NonNullable<Json>
          name?: string
          repository?: string | null
          runtime_type?: string
          status?: string
          updated_at?: string
          vendor?: string
          website?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          label: string | null
          unit: string | null
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          label?: string | null
          unit?: string | null
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          label?: string | null
          unit?: string | null
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      app_users: {
        Row: {
          created_at: string
          display_name: string | null
          github_avatar_url: string | null
          github_id: number
          github_login: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          github_avatar_url?: string | null
          github_id: number
          github_login: string
          id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          github_avatar_url?: string | null
          github_id?: number
          github_login?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      areas: {
        Row: {
          active: boolean
          aliases: string[] | null
          confidence: string | null
          created_at: string
          geometry: Json | null
          geometry_source: string | null
          id: string
          imported_at: string | null
          kind: string | null
          lat: number | null
          lng: number | null
          name: string
          parent: string | null
          source_name: string | null
          source_url: string | null
          verified: boolean
          zone: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          aliases?: string[] | null
          confidence?: string | null
          created_at?: string
          geometry?: Json | null
          geometry_source?: string | null
          id?: string
          imported_at?: string | null
          kind?: string | null
          lat?: number | null
          lng?: number | null
          name: string
          parent?: string | null
          source_name?: string | null
          source_url?: string | null
          verified?: boolean
          zone?: number
        }
        Update: {
          active?: boolean
          aliases?: string[] | null
          confidence?: string | null
          created_at?: string
          geometry?: Json | null
          geometry_source?: string | null
          id?: string
          imported_at?: string | null
          kind?: string | null
          lat?: number | null
          lng?: number | null
          name?: string
          parent?: string | null
          source_name?: string | null
          source_url?: string | null
          verified?: boolean
          zone?: number
        }
        Relationships: []
      }
      artifacts: {
        Row: {
          byte_size: number | null
          created_at: string
          durable: boolean
          id: string
          kind: string
          project_id: string | null
          session_id: string | null
          sha256: string | null
          storage_bucket: string | null
          storage_path: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          byte_size?: number | null
          created_at?: string
          durable?: boolean
          id?: string
          kind?: string
          project_id?: string | null
          session_id?: string | null
          sha256?: string | null
          storage_bucket?: string | null
          storage_path?: string | null
          user_id: string
        }
        Update: {
          byte_size?: number | null
          created_at?: string
          durable?: boolean
          id?: string
          kind?: string
          project_id?: string | null
          session_id?: string | null
          sha256?: string | null
          storage_bucket?: string | null
          storage_path?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artifacts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artifacts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artifacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_status: {
        Row: {
          heartbeat: string | null
          id: number
          info: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          heartbeat?: string | null
          id: number
          info?: NonNullable<Json>
        }
        Update: {
          heartbeat?: string | null
          id?: number
          info?: NonNullable<Json>
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          kind: string
          name: string
          price_indicative: boolean
          price_max: number | null
          price_min: number | null
          price_note: string | null
          price_source: string | null
          price_unit: string | null
          sort: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          kind: string
          name: string
          price_indicative?: boolean
          price_max?: number | null
          price_min?: number | null
          price_note?: string | null
          price_source?: string | null
          price_unit?: string | null
          sort?: number
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          kind?: string
          name?: string
          price_indicative?: boolean
          price_max?: number | null
          price_min?: number | null
          price_note?: string | null
          price_source?: string | null
          price_unit?: string | null
          sort?: number
        }
        Relationships: []
      }
      complaints: {
        Row: {
          admin_note: string | null
          admin_reply: string | null
          assigned_to: string | null
          body: string
          category: string | null
          close_reason: string | null
          created_at: string
          fixed_at: string | null
          id: string
          photo_url: string | null
          replied_at: string | null
          role: string
          screen: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          admin_reply?: string | null
          assigned_to?: string | null
          body: string
          category?: string | null
          close_reason?: string | null
          created_at?: string
          fixed_at?: string | null
          id?: string
          photo_url?: string | null
          replied_at?: string | null
          role?: string
          screen?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_note?: string | null
          admin_reply?: string | null
          assigned_to?: string | null
          body?: string
          category?: string | null
          close_reason?: string | null
          created_at?: string
          fixed_at?: string | null
          id?: string
          photo_url?: string | null
          replied_at?: string | null
          role?: string
          screen?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_summaries: {
        Row: {
          agent_id: string | null
          created_at: string
          id: string
          project_id: string | null
          session_id: string | null
          summary: string
          user_id: string
          work_done: string | null
          work_remaining: string | null
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          created_at?: string
          id?: string
          project_id?: string | null
          session_id?: string | null
          summary: string
          user_id: string
          work_done?: string | null
          work_remaining?: string | null
        }
        Update: {
          agent_id?: string | null
          created_at?: string
          id?: string
          project_id?: string | null
          session_id?: string | null
          summary?: string
          user_id?: string
          work_done?: string | null
          work_remaining?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_summaries_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_summaries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_summaries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      courier_offers: {
        Row: {
          accepted: boolean | null
          courier_id: string
          distance_m: number | null
          expires_at: string | null
          id: string
          note: string | null
          offered_at: string
          order_id: string
          responded_at: string | null
        }
        ComputedFields: never
        Insert: {
          accepted?: boolean | null
          courier_id: string
          distance_m?: number | null
          expires_at?: string | null
          id?: string
          note?: string | null
          offered_at?: string
          order_id: string
          responded_at?: string | null
        }
        Update: {
          accepted?: boolean | null
          courier_id?: string
          distance_m?: number | null
          expires_at?: string | null
          id?: string
          note?: string | null
          offered_at?: string
          order_id?: string
          responded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courier_offers_courier_id_fkey"
            columns: ["courier_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courier_offers_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      data_resets: {
        Row: {
          actor: string | null
          blocked_by: Json | null
          created_at: string
          deleted: NonNullable<Json>
          id: string
          kept: NonNullable<Json>
          scope: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          blocked_by?: Json | null
          created_at?: string
          deleted?: NonNullable<Json>
          id?: string
          kept?: NonNullable<Json>
          scope?: string
        }
        Update: {
          actor?: string | null
          blocked_by?: Json | null
          created_at?: string
          deleted?: NonNullable<Json>
          id?: string
          kept?: NonNullable<Json>
          scope?: string
        }
        Relationships: []
      }
      driver_documents: {
        Row: {
          id: string
          kind: string
          path: string
          provider_id: string
          reject_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          path: string
          provider_id: string
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          uploaded_at?: string
        }
        Update: {
          id?: string
          kind?: string
          path?: string
          provider_id?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_documents_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_locations: {
        Row: {
          driver_id: string
          heading: number | null
          is_online: boolean
          lat: number
          lng: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          driver_id: string
          heading?: number | null
          is_online?: boolean
          lat: number
          lng: number
          updated_at?: string
        }
        Update: {
          driver_id?: string
          heading?: number | null
          is_online?: boolean
          lat?: number
          lng?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_locations_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: true
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      environments: {
        Row: {
          architecture: string
          cost_class: string
          created_at: string
          family: string
          id: string
          name: string
          notes: string | null
          provider: string
          runner_label: string | null
          runtime_type: string
          shell: string | null
          source_url: string | null
          supports_gui: boolean
          supports_pty: boolean
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          architecture?: string
          cost_class?: string
          created_at?: string
          family: string
          id: string
          name: string
          notes?: string | null
          provider?: string
          runner_label?: string | null
          runtime_type: string
          shell?: string | null
          source_url?: string | null
          supports_gui?: boolean
          supports_pty?: boolean
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          architecture?: string
          cost_class?: string
          created_at?: string
          family?: string
          id?: string
          name?: string
          notes?: string | null
          provider?: string
          runner_label?: string | null
          runtime_type?: string
          shell?: string | null
          source_url?: string | null
          supports_gui?: boolean
          supports_pty?: boolean
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      favourite_items: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          provider_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          provider_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          provider_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourite_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favourite_items_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favourite_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favourites: {
        Row: {
          created_at: string
          id: string
          provider_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          provider_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          provider_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourites_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favourites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      global_memories: {
        Row: {
          archived: boolean
          content: string
          created_at: string
          id: string
          importance: number
          pinned: boolean
          source: string | null
          tags: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          content: string
          created_at?: string
          id?: string
          importance?: number
          pinned?: boolean
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          content?: string
          created_at?: string
          id?: string
          importance?: number
          pinned?: boolean
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "global_memories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_items: {
        Row: {
          body: string | null
          created_at: string
          id: string
          project_id: string | null
          source_kind: string | null
          source_url: string | null
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          project_id?: string | null
          source_kind?: string | null
          source_url?: string | null
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          project_id?: string | null
          source_kind?: string | null
          source_url?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      landmarks: {
        Row: {
          area_text: string | null
          confidence: string | null
          created_at: string
          id: string
          imported_at: string | null
          kind: string | null
          lat: number | null
          lng: number | null
          name: string
          notes: string | null
          source_url: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          area_text?: string | null
          confidence?: string | null
          created_at?: string
          id?: string
          imported_at?: string | null
          kind?: string | null
          lat?: number | null
          lng?: number | null
          name: string
          notes?: string | null
          source_url?: string | null
          verified?: boolean
        }
        Update: {
          area_text?: string | null
          confidence?: string | null
          created_at?: string
          id?: string
          imported_at?: string | null
          kind?: string | null
          lat?: number | null
          lng?: number | null
          name?: string
          notes?: string | null
          source_url?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      listing_option_values: {
        Row: {
          id: string
          name: string
          option_id: string
          price_delta: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          option_id: string
          price_delta?: number
          sort?: number
        }
        Update: {
          id?: string
          name?: string
          option_id?: string
          price_delta?: number
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "listing_option_values_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "listing_options"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_options: {
        Row: {
          id: string
          kind: string
          listing_id: string
          name: string
          required: boolean
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind?: string
          listing_id: string
          name: string
          required?: boolean
          sort?: number
        }
        Update: {
          id?: string
          kind?: string
          listing_id?: string
          name?: string
          required?: boolean
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "listing_options_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          available: boolean
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          images: string[]
          kind: string
          price: number
          provider_id: string
          sort: number
          title: string
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          images?: string[]
          kind: string
          price?: number
          provider_id: string
          sort?: number
          title: string
        }
        Update: {
          available?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          images?: string[]
          kind?: string
          price?: number
          provider_id?: string
          sort?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      mcp_servers: {
        Row: {
          created_at: string
          enabled: boolean
          endpoint: string | null
          id: string
          name: string
          secret_refs: NonNullable<Json>
          slug: string
          transport: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          endpoint?: string | null
          id?: string
          name: string
          secret_refs?: NonNullable<Json>
          slug: string
          transport?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          endpoint?: string | null
          id?: string
          name?: string
          secret_refs?: NonNullable<Json>
          slug?: string
          transport?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_servers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          order_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          order_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          order_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: string
          created_at: string
          id: string
          note: string | null
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          created_at?: string
          id?: string
          note?: string | null
          order_id: string
          status: string
        }
        Update: {
          actor?: string
          created_at?: string
          id?: string
          note?: string | null
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          listing_id: string | null
          order_id: string
          price: number
          qty: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id?: string | null
          order_id: string
          price?: number
          qty?: number
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string | null
          order_id?: string
          price?: number
          qty?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          order_id: string
          report_reason: string | null
          reported: boolean
          sender_id: string
          sender_role: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          order_id: string
          report_reason?: string | null
          reported?: boolean
          sender_id: string
          sender_role: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          order_id?: string
          report_reason?: string | null
          reported?: boolean
          sender_id?: string
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address_note: string | null
          area_id: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          collected_amount: number | null
          collected_at: string | null
          collected_delivery: number | null
          collected_total: number | null
          commission_amount: number | null
          commission_percent: number | null
          confirmed_at: string | null
          courier_id: string | null
          courier_taken_at: string | null
          created_at: string
          customer_id: string
          delivered_at: string | null
          delivery_fee: number
          discount: number
          dispute_reason: string | null
          disputed_at: string | null
          id: string
          payment: string
          picked_up_at: string | null
          promo_code: string | null
          provider_id: string
          reject_reason: string | null
          rejected_at: string | null
          status: string
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_note?: string | null
          area_id?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          collected_amount?: number | null
          collected_at?: string | null
          collected_delivery?: number | null
          collected_total?: number | null
          commission_amount?: number | null
          commission_percent?: number | null
          confirmed_at?: string | null
          courier_id?: string | null
          courier_taken_at?: string | null
          created_at?: string
          customer_id: string
          delivered_at?: string | null
          delivery_fee?: number
          discount?: number
          dispute_reason?: string | null
          disputed_at?: string | null
          id?: string
          payment?: string
          picked_up_at?: string | null
          promo_code?: string | null
          provider_id: string
          reject_reason?: string | null
          rejected_at?: string | null
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          address_note?: string | null
          area_id?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          collected_amount?: number | null
          collected_at?: string | null
          collected_delivery?: number | null
          collected_total?: number | null
          commission_amount?: number | null
          commission_percent?: number | null
          confirmed_at?: string | null
          courier_id?: string | null
          courier_taken_at?: string | null
          created_at?: string
          customer_id?: string
          delivered_at?: string | null
          delivery_fee?: number
          discount?: number
          dispute_reason?: string | null
          disputed_at?: string | null
          id?: string
          payment?: string
          picked_up_at?: string | null
          promo_code?: string | null
          provider_id?: string
          reject_reason?: string | null
          rejected_at?: string | null
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_courier_id_fkey"
            columns: ["courier_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      password_resets: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          profile_id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          profile_id: string
          used_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          profile_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "password_resets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "password_resets_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      places: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          lat: number
          lng: number
          name: string | null
          name_ar: string | null
          name_en: string | null
          osm_id: number | null
          osm_type: string | null
          source: string
          tags: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          is_active?: boolean
          lat: number
          lng: number
          name?: string | null
          name_ar?: string | null
          name_en?: string | null
          osm_id?: number | null
          osm_type?: string | null
          source?: string
          tags?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          lat?: number
          lng?: number
          name?: string | null
          name_ar?: string | null
          name_en?: string | null
          osm_id?: number | null
          osm_type?: string | null
          source?: string
          tags?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          active: boolean
          code: string
          commission_pct: number
          created_at: string
          id: string
          name: string
          period: string
          price: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          commission_pct?: number
          created_at?: string
          id?: string
          name: string
          period?: string
          price?: number
        }
        Update: {
          active?: boolean
          code?: string
          commission_pct?: number
          created_at?: string
          id?: string
          name?: string
          period?: string
          price?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_bot: boolean
          phone: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          is_bot?: boolean
          phone?: string | null
          role?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_bot?: boolean
          phone?: string | null
          role?: string
        }
        Relationships: []
      }
      project_memories: {
        Row: {
          archived: boolean
          content: string
          created_at: string
          id: string
          importance: number
          pinned: boolean
          project_id: string
          source: string | null
          tags: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          content: string
          created_at?: string
          id?: string
          importance?: number
          pinned?: boolean
          project_id: string
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          content?: string
          created_at?: string
          id?: string
          importance?: number
          pinned?: boolean
          project_id?: string
          source?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_memories_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_memories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          created_at: string
          default_branch: string
          id: string
          instructions: string | null
          repo_id: number | null
          repo_name: string
          repo_owner: string
          settings: NonNullable<Json>
          updated_at: string
          user_id: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_branch?: string
          id?: string
          instructions?: string | null
          repo_id?: number | null
          repo_name: string
          repo_owner: string
          settings?: NonNullable<Json>
          updated_at?: string
          user_id: string
          workspace_id?: string | null
        }
        Update: {
          created_at?: string
          default_branch?: string
          id?: string
          instructions?: string | null
          repo_id?: number | null
          repo_name?: string
          repo_owner?: string
          settings?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          kind: string
          max_uses: number | null
          min_order: number
          note: string | null
          provider_id: string | null
          starts_at: string | null
          updated_at: string
          uses: number
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind: string
          max_uses?: number | null
          min_order?: number
          note?: string | null
          provider_id?: string | null
          starts_at?: string | null
          updated_at?: string
          uses?: number
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind?: string
          max_uses?: number | null
          min_order?: number
          note?: string | null
          provider_id?: string | null
          starts_at?: string | null
          updated_at?: string
          uses?: number
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "promo_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_codes_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      promos: {
        Row: {
          active: boolean
          bg_color: string | null
          created_at: string
          ends_at: string | null
          icon: string | null
          id: string
          image_url: string | null
          kicker: string | null
          sort: number
          starts_at: string | null
          subtitle: string | null
          target_id: string | null
          target_path: string | null
          target_type: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bg_color?: string | null
          created_at?: string
          ends_at?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          kicker?: string | null
          sort?: number
          starts_at?: string | null
          subtitle?: string | null
          target_id?: string | null
          target_path?: string | null
          target_type?: string
          title: string
        }
        Update: {
          active?: boolean
          bg_color?: string | null
          created_at?: string
          ends_at?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          kicker?: string | null
          sort?: number
          starts_at?: string | null
          subtitle?: string | null
          target_id?: string | null
          target_path?: string | null
          target_type?: string
          title?: string
        }
        Relationships: []
      }
      providers: {
        Row: {
          address_text: string | null
          area_id: string | null
          base_price: number | null
          bike_photo_path: string | null
          bio: string | null
          business_status: string | null
          category_id: string | null
          close_time: string | null
          confidence: string | null
          coord_precision: string | null
          cover_url: string | null
          created_at: string
          delivery_fee: number
          full_name: string | null
          id: string
          id_photo_path: string | null
          imported_at: string | null
          is_bot: boolean
          is_open: boolean
          lat: number | null
          lng: number | null
          location_source: string | null
          min_order: number
          name: string
          open_time: string | null
          owner_id: string | null
          phone: string | null
          photo_path: string | null
          plan_id: string | null
          plate: string | null
          position_set_at: string | null
          position_set_by: string | null
          position_source: string | null
          rating: number
          rating_count: number
          reject_reason: string | null
          selfie_path: string | null
          source_name: string | null
          source_url: string | null
          stages: string[] | null
          status: string
          status_evidence_date: string | null
          status_note: string | null
          subjects: string[] | null
          submitted_at: string | null
          subscription_until: string | null
          terms_accepted_at: string | null
          type: string
          updated_at: string
          vehicle_photo_path: string | null
          vehicle_type: string | null
          verified: boolean
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          address_text?: string | null
          area_id?: string | null
          base_price?: number | null
          bike_photo_path?: string | null
          bio?: string | null
          business_status?: string | null
          category_id?: string | null
          close_time?: string | null
          confidence?: string | null
          coord_precision?: string | null
          cover_url?: string | null
          created_at?: string
          delivery_fee?: number
          full_name?: string | null
          id?: string
          id_photo_path?: string | null
          imported_at?: string | null
          is_bot?: boolean
          is_open?: boolean
          lat?: number | null
          lng?: number | null
          location_source?: string | null
          min_order?: number
          name: string
          open_time?: string | null
          owner_id?: string | null
          phone?: string | null
          photo_path?: string | null
          plan_id?: string | null
          plate?: string | null
          position_set_at?: string | null
          position_set_by?: string | null
          position_source?: string | null
          rating?: number
          rating_count?: number
          reject_reason?: string | null
          selfie_path?: string | null
          source_name?: string | null
          source_url?: string | null
          stages?: string[] | null
          status?: string
          status_evidence_date?: string | null
          status_note?: string | null
          subjects?: string[] | null
          submitted_at?: string | null
          subscription_until?: string | null
          terms_accepted_at?: string | null
          type: string
          updated_at?: string
          vehicle_photo_path?: string | null
          vehicle_type?: string | null
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          address_text?: string | null
          area_id?: string | null
          base_price?: number | null
          bike_photo_path?: string | null
          bio?: string | null
          business_status?: string | null
          category_id?: string | null
          close_time?: string | null
          confidence?: string | null
          coord_precision?: string | null
          cover_url?: string | null
          created_at?: string
          delivery_fee?: number
          full_name?: string | null
          id?: string
          id_photo_path?: string | null
          imported_at?: string | null
          is_bot?: boolean
          is_open?: boolean
          lat?: number | null
          lng?: number | null
          location_source?: string | null
          min_order?: number
          name?: string
          open_time?: string | null
          owner_id?: string | null
          phone?: string | null
          photo_path?: string | null
          plan_id?: string | null
          plate?: string | null
          position_set_at?: string | null
          position_set_by?: string | null
          position_source?: string | null
          rating?: number
          rating_count?: number
          reject_reason?: string | null
          selfie_path?: string | null
          source_name?: string | null
          source_url?: string | null
          stages?: string[] | null
          status?: string
          status_evidence_date?: string | null
          status_note?: string | null
          subjects?: string[] | null
          submitted_at?: string | null
          subscription_until?: string | null
          terms_accepted_at?: string | null
          type?: string
          updated_at?: string
          vehicle_photo_path?: string | null
          vehicle_type?: string | null
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "providers_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "providers_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "providers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "providers_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      receipts: {
        Row: {
          byte_size: number | null
          collected_total: number | null
          delivery_fee: number
          discount: number
          id: string
          issued_at: string
          number: string
          order_id: string
          pdf_path: string | null
          subtotal: number
          total: number
        }
        ComputedFields: never
        Insert: {
          byte_size?: number | null
          collected_total?: number | null
          delivery_fee: number
          discount?: number
          id?: string
          issued_at?: string
          number: string
          order_id: string
          pdf_path?: string | null
          subtotal: number
          total: number
        }
        Update: {
          byte_size?: number | null
          collected_total?: number | null
          delivery_fee?: number
          discount?: number
          id?: string
          issued_at?: string
          number?: string
          order_id?: string
          pdf_path?: string | null
          subtotal?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "receipts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      review_reactions: {
        Row: {
          created_at: string
          id: string
          reaction: string
          review_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reaction: string
          review_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reaction?: string
          review_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_reactions_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string
          hidden: boolean
          hidden_by: string | null
          hidden_reason: string | null
          id: string
          order_id: string | null
          photos: string[]
          provider_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id: string
          hidden?: boolean
          hidden_by?: string | null
          hidden_reason?: string | null
          id?: string
          order_id?: string | null
          photos?: string[]
          provider_id: string
          rating: number
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string
          hidden?: boolean
          hidden_by?: string | null
          hidden_reason?: string | null
          id?: string
          order_id?: string | null
          photos?: string[]
          provider_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_offers: {
        Row: {
          created_at: string
          driver_id: string
          eta_min: number
          id: string
          price: number
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id: string
          eta_min?: number
          id?: string
          price: number
          ride_id: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          eta_min?: number
          id?: string
          price?: number
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_offers_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ride_offers_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      rides: {
        Row: {
          created_at: string
          customer_id: string | null
          customer_label: string | null
          customer_pinged_at: string | null
          driver_id: string | null
          driver_label: string | null
          driver_pinged_at: string | null
          drop_lat: number
          drop_lng: number
          drop_text: string | null
          final_price: number | null
          id: string
          is_bot: boolean
          offered_price: number
          pickup_lat: number
          pickup_lng: number
          pickup_text: string | null
          status: string
          updated_at: string
          vehicle: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          customer_label?: string | null
          customer_pinged_at?: string | null
          driver_id?: string | null
          driver_label?: string | null
          driver_pinged_at?: string | null
          drop_lat: number
          drop_lng: number
          drop_text?: string | null
          final_price?: number | null
          id?: string
          is_bot?: boolean
          offered_price?: number
          pickup_lat: number
          pickup_lng: number
          pickup_text?: string | null
          status?: string
          updated_at?: string
          vehicle: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          customer_label?: string | null
          customer_pinged_at?: string | null
          driver_id?: string | null
          driver_label?: string | null
          driver_pinged_at?: string | null
          drop_lat?: number
          drop_lng?: number
          drop_text?: string | null
          final_price?: number | null
          id?: string
          is_bot?: boolean
          offered_price?: number
          pickup_lat?: number
          pickup_lng?: number
          pickup_text?: string | null
          status?: string
          updated_at?: string
          vehicle?: string
        }
        Relationships: [
          {
            foreignKeyName: "rides_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rides_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          area_id: string | null
          created_at: string
          customer_id: string
          description: string
          id: string
          kind: string
          preferred_time: string | null
          provider_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          created_at?: string
          customer_id: string
          description?: string
          id?: string
          kind?: string
          preferred_time?: string | null
          provider_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          area_id?: string | null
          created_at?: string
          customer_id?: string
          description?: string
          id?: string
          kind?: string
          preferred_time?: string | null
          provider_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      session_checkpoints: {
        Row: {
          artifact_id: string | null
          branch: string | null
          commit_sha: string | null
          created_at: string
          id: string
          kind: string
          session_id: string
          summary: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artifact_id?: string | null
          branch?: string | null
          commit_sha?: string | null
          created_at?: string
          id?: string
          kind?: string
          session_id: string
          summary?: string | null
          user_id: string
        }
        Update: {
          artifact_id?: string | null
          branch?: string | null
          commit_sha?: string | null
          created_at?: string
          id?: string
          kind?: string
          session_id?: string
          summary?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_checkpoints_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_checkpoints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      session_events: {
        Row: {
          created_at: string
          event_type: string
          id: number
          payload: NonNullable<Json>
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: never
          payload?: NonNullable<Json>
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: never
          payload?: NonNullable<Json>
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          agent_id: string
          agent_version: string | null
          branch: string
          continuation_of: string | null
          created_at: string
          display_mode: string
          ended_at: string | null
          environment_id: string | null
          expires_at: string | null
          final_result: Json | null
          gateway_session_id: string | null
          id: string
          project_id: string | null
          runner_label: string | null
          started_at: string | null
          status: string
          user_id: string
          workflow_id: number | null
          workflow_run_id: number | null
          workflow_run_url: string | null
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          agent_version?: string | null
          branch?: string
          continuation_of?: string | null
          created_at?: string
          display_mode?: string
          ended_at?: string | null
          environment_id?: string | null
          expires_at?: string | null
          final_result?: Json | null
          gateway_session_id?: string | null
          id?: string
          project_id?: string | null
          runner_label?: string | null
          started_at?: string | null
          status?: string
          user_id: string
          workflow_id?: number | null
          workflow_run_id?: number | null
          workflow_run_url?: string | null
        }
        Update: {
          agent_id?: string
          agent_version?: string | null
          branch?: string
          continuation_of?: string | null
          created_at?: string
          display_mode?: string
          ended_at?: string | null
          environment_id?: string | null
          expires_at?: string | null
          final_result?: Json | null
          gateway_session_id?: string | null
          id?: string
          project_id?: string | null
          runner_label?: string | null
          started_at?: string | null
          status?: string
          user_id?: string
          workflow_id?: number | null
          workflow_run_id?: number | null
          workflow_run_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_continuation_of_fkey"
            columns: ["continuation_of"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_environment_id_fkey"
            columns: ["environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          created_at: string
          definition: NonNullable<Json>
          description: string | null
          enabled: boolean
          id: string
          name: string
          slug: string
          source_url: string | null
          updated_at: string
          user_id: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          definition?: NonNullable<Json>
          description?: string | null
          enabled?: boolean
          id?: string
          name: string
          slug: string
          source_url?: string | null
          updated_at?: string
          user_id: string
          version?: string | null
        }
        Update: {
          created_at?: string
          definition?: NonNullable<Json>
          description?: string | null
          enabled?: boolean
          id?: string
          name?: string
          slug?: string
          source_url?: string | null
          updated_at?: string
          user_id?: string
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      street_aliases: {
        Row: {
          area_name: string | null
          canonical: string | null
          created_at: string
          label: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          area_name?: string | null
          canonical?: string | null
          created_at?: string
          label: string
          note?: string | null
        }
        Update: {
          area_name?: string | null
          canonical?: string | null
          created_at?: string
          label?: string
          note?: string | null
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          photo_url: string | null
          sender_id: string | null
          sender_role: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          photo_url?: string | null
          sender_id?: string | null
          sender_role: string
          ticket_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          photo_url?: string | null
          sender_id?: string | null
          sender_role?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          created_at: string
          id: string
          order_id: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      terms_acceptances: {
        Row: {
          accepted_at: string
          id: string
          role: string
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          id?: string
          role: string
          user_id: string
          version: string
        }
        Update: {
          accepted_at?: string
          id?: string
          role?: string
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "terms_acceptances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tools: {
        Row: {
          created_at: string
          definition: NonNullable<Json>
          description: string | null
          enabled: boolean
          id: string
          name: string
          permissions: NonNullable<Json>
          slug: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          definition?: NonNullable<Json>
          description?: string | null
          enabled?: boolean
          id?: string
          name: string
          permissions?: NonNullable<Json>
          slug: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          definition?: NonNullable<Json>
          description?: string | null
          enabled?: boolean
          id?: string
          name?: string
          permissions?: NonNullable<Json>
          slug?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tools_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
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
          default_branch: string
          id: string
          last_bootstrapped_at: string | null
          manifest_version: number
          name: string
          repo_full_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_branch?: string
          id?: string
          last_bootstrapped_at?: string | null
          manifest_version?: number
          name: string
          repo_full_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_branch?: string
          id?: string
          last_bootstrapped_at?: string | null
          manifest_version?: number
          name?: string
          repo_full_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_password_reset: {
        Args: { p_phone: string }
        Returns: string
      }
      approve_my_driver_profile: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      arabic_normalize: { Args: { value: string }; Returns: string }
      consume_password_reset: {
        Args: { p_code: string; p_new_password: string; p_phone: string }
        Returns: boolean
      }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_my_data: { Args: Record<PropertyKey, never>; Returns: undefined }
      escalate_stale_offers: {
        Args: { window_minutes?: number }
        Returns: number
      }
      eta_minutes: {
        Args: {
          p_lat: number
          p_lng: number
          p_shop: string
          p_vehicle?: string
        }
        Returns: {
          distance_km: number
          minutes_max: number
          minutes_min: number
        }[]
      }
      expire_courier_offers: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      expire_unanswered_orders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_approved_courier: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      km_between: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      my_active_trip_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      offer_order_to_nearest_courier: {
        Args: { target_order: string }
        Returns: {
          courier: string
          distance: number
        }[]
      }
      offer_order_to_nearest_couriers: {
        Args: { max_offers?: number; target_order: string }
        Returns: {
          courier: string
          distance: number
        }[]
      }
      order_eta: {
        Args: { p_order: string }
        Returns: {
          distance_km: number
          minutes_max: number
          minutes_min: number
          vehicle: string
        }[]
      }
      purge_old_orders: { Args: Record<PropertyKey, never>; Returns: number }
      receipt_attach_pdf: {
        Args: { p_order: string; p_path: string; p_size: number }
        Returns: string
      }
      ride_counterpart_name: { Args: { p_ride_id: string }; Returns: string }
      search_places: {
        Args: { cat?: string; lim?: number; q: string }
        Returns: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          lat: number
          lng: number
          name: string | null
          name_ar: string | null
          name_en: string | null
          osm_id: number | null
          osm_type: string | null
          source: string
          tags: NonNullable<Json>
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "places"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      setting_int: {
        Args: { p_default: number; p_key: string }
        Returns: number
      }
      setting_text: {
        Args: { p_default: string; p_key: string }
        Returns: string
      }
      shop_eta_for_area: {
        Args: { p_area: string; p_shop: string }
        Returns: {
          distance_km: number
          minutes_max: number
          minutes_min: number
        }[]
      }
      vehicle_speed_kmh: { Args: { p_vehicle: string }; Returns: number }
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

