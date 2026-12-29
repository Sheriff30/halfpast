export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  halfpast: {
    Tables: {
      bookings: {
        Row: {
          id: string;
          host_id: string;
          kind_id: string | null;
          title: string;
          place: string;
          starts_at: string;
          ends_at: string;
          guest_name: string;
          guest_email: string;
          note: string;
          is_cancelled: boolean;
          token: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          kind_id?: string | null;
          title: string;
          place: string;
          starts_at: string;
          ends_at: string;
          guest_name: string;
          guest_email: string;
          note?: string;
          is_cancelled?: boolean;
          token?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          host_id?: string;
          kind_id?: string | null;
          title?: string;
          place?: string;
          starts_at?: string;
          ends_at?: string;
          guest_name?: string;
          guest_email?: string;
          note?: string;
          is_cancelled?: boolean;
          token?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bookings_host_id_fkey';
            columns: ['host_id'];
            isOneToOne: false;
            referencedRelation: 'hosts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_kind_id_fkey';
            columns: ['kind_id'];
            isOneToOne: false;
            referencedRelation: 'kinds';
            referencedColumns: ['id'];
          },
        ];
      };
      days_off: {
        Row: {
          host_id: string;
          day: string;
        };
        Insert: {
          host_id: string;
          day: string;
        };
        Update: {
          host_id?: string;
          day?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'days_off_host_id_fkey';
            columns: ['host_id'];
            isOneToOne: false;
            referencedRelation: 'hosts';
            referencedColumns: ['id'];
          },
        ];
      };
      hosts: {
        Row: {
          id: string;
          slug: string;
          name: string;
          timezone: string;
          created_at: string;
        };
        Insert: {
          id: string;
          slug: string;
          name: string;
          timezone: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          timezone?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      hours: {
        Row: {
          host_id: string;
          weekday: number;
          starts: string;
          ends: string;
        };
        Insert: {
          host_id: string;
          weekday: number;
          starts: string;
          ends: string;
        };
        Update: {
          host_id?: string;
          weekday?: number;
          starts?: string;
          ends?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'hours_host_id_fkey';
            columns: ['host_id'];
            isOneToOne: false;
            referencedRelation: 'hosts';
            referencedColumns: ['id'];
          },
        ];
      };
      kinds: {
        Row: {
          id: string;
          host_id: string;
          title: string;
          about: string;
          minutes: number;
          gap: number;
          place: string;
          is_open: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          host_id?: string;
          title: string;
          about?: string;
          minutes: number;
          gap?: number;
          place?: string;
          is_open?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          host_id?: string;
          title?: string;
          about?: string;
          minutes?: number;
          gap?: number;
          place?: string;
          is_open?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'kinds_host_id_fkey';
            columns: ['host_id'];
            isOneToOne: false;
            referencedRelation: 'hosts';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      book: {
        Args: { kind: string; starts_at: string; name: string; email: string; note: string };
        Returns: string;
      };
      cancel_booking: {
        Args: { token: string };
        Returns: undefined;
      };
      fill_demo: {
        Args: { language: string };
        Returns: undefined;
      };
      get_booking: {
        Args: { token: string };
        Returns: Json;
      };
      get_host: {
        Args: { slug: string };
        Returns: Json;
      };
      get_times: {
        Args: { kind: string; first: string; days: number };
        Returns: string[];
      };
      open_host: {
        Args: { name: string; timezone: string; first_kind: string };
        Returns: Database['halfpast']['Tables']['hosts']['Row'];
      };
      save_hours: {
        Args: { hours: Json };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
