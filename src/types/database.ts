export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      download_logs: {
        Row: {
          id: string;
          download_id: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          download_id: string;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          download_id?: string;
          status?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "download_logs_download_id_fkey";
            columns: ["download_id"];
            isOneRelation: false;
            referencedRelation: "downloads";
            referencedColumns: ["id"];
          },
        ];
      };
      downloads: {
        Row: {
          id: string;
          title: string;
          slug: string;
          description: string;
          category_id: string;
          game_name: string;
          platform: Database["public"]["Enums"]["platform_type"];
          version: string;
          file_name: string;
          file_key: string;
          file_size: number;
          thumbnail_key: string | null;
          screenshots: string[];
          changelog: string;
          installation_instructions: string;
          requirements: string;
          source_url: string | null;
          status: Database["public"]["Enums"]["download_status"];
          download_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          description?: string;
          category_id: string;
          game_name?: string;
          platform: Database["public"]["Enums"]["platform_type"];
          version?: string;
          file_name: string;
          file_key: string;
          file_size?: number;
          thumbnail_key?: string | null;
          screenshots?: string[];
          changelog?: string;
          installation_instructions?: string;
          requirements?: string;
          source_url?: string | null;
          status?: Database["public"]["Enums"]["download_status"];
          download_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          description?: string;
          category_id?: string;
          game_name?: string;
          platform?: Database["public"]["Enums"]["platform_type"];
          version?: string;
          file_name?: string;
          file_key?: string;
          file_size?: number;
          thumbnail_key?: string | null;
          screenshots?: string[];
          changelog?: string;
          installation_instructions?: string;
          requirements?: string;
          source_url?: string | null;
          status?: Database["public"]["Enums"]["download_status"];
          download_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "downloads_category_id_fkey";
            columns: ["category_id"];
            isOneRelation: true;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          username: string;
          role: string;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          role?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          role?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      category_stats: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          created_at: string;
          download_count: number;
        };
        Relationships: [];
      };
      public_stats: {
        Row: {
          published_count: number;
          total_downloads: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      admin_stats: {
        Args: Record<string, never>;
        Returns: Json;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      record_download: {
        Args: { p_download_id: string; p_status?: string };
        Returns: number;
      };
    };
    Enums: {
      download_status: "draft" | "published" | "archived";
      platform_type: "windows" | "android" | "macos" | "linux" | "cross-platform";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Views<T extends keyof Database["public"]["Views"]> =
  Database["public"]["Views"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
