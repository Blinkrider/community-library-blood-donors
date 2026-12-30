
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activity_logs": {
                  Row: {
                    "action": string,"admin_id": string | null,"created_at": string,"id": string,"new_data": Json | null,"old_data": Json | null,"record_id": string | null,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_id"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name": string
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_logs_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "activity_logs_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "activity_logs_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"authors": {
                  Row: {
                    "biography": string | null,"created_at": string,"id": string,"image_url": string | null,"name": string,"original_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "biography"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string | null,"name": string,"original_name"?: string | null
                  }
                  Update: {
                    "biography"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string | null,"name"?: string,"original_name"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"blood_donors": {
                  Row: {
                    "blood_group": string,"consent": boolean,"id": string,"is_available": boolean,"member_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blood_group": string,"consent"?: boolean,"id"?: string,"is_available"?: boolean,"member_id": string,"updated_at"?: string
                  }
                  Update: {
                    "blood_group"?: string,"consent"?: boolean,"id"?: string,"is_available"?: boolean,"member_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blood_donors_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "blood_donors_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "blood_donors_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"book_authors": {
                  Row: {
                    "author_id": string,"book_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"book_id": string
                  }
                  Update: {
                    "author_id"?: string,"book_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "book_authors_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "authors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "book_authors_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "book_catalog_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "book_authors_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    }
                  ]
                },"book_inventory": {
                  Row: {
                    "book_id": string,"copy_code": string,"created_at": string,"id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"copy_code": string,"created_at"?: string,"id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "book_id"?: string,"copy_code"?: string,"created_at"?: string,"id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "book_inventory_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "book_catalog_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "book_inventory_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    }
                  ]
                },"books": {
                  Row: {
                    "added_at": string,"archived_at": string | null,"category_id": string | null,"cover_url": string | null,"description": string | null,"edition": string | null,"id": string,"isbn": string | null,"language_id": string | null,"original_title": string | null,"publication_year": number | null,"publisher_id": string | null,"title": string,"updated_at": string,"volume": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"archived_at"?: string | null,"category_id"?: string | null,"cover_url"?: string | null,"description"?: string | null,"edition"?: string | null,"id"?: string,"isbn"?: string | null,"language_id"?: string | null,"original_title"?: string | null,"publication_year"?: number | null,"publisher_id"?: string | null,"title": string,"updated_at"?: string,"volume"?: string | null
                  }
                  Update: {
                    "added_at"?: string,"archived_at"?: string | null,"category_id"?: string | null,"cover_url"?: string | null,"description"?: string | null,"edition"?: string | null,"id"?: string,"isbn"?: string | null,"language_id"?: string | null,"original_title"?: string | null,"publication_year"?: number | null,"publisher_id"?: string | null,"title"?: string,"updated_at"?: string,"volume"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "books_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "books_language_id_fkey"
      columns: ["language_id"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "books_publisher_id_fkey"
      columns: ["publisher_id"]
isOneToOne: false
      referencedRelation: "publishers"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"description": string | null,"display_order": number,"id": string,"is_active": boolean,"name": string,"parent_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"display_order"?: number,"id"?: string,"is_active"?: boolean,"name": string,"parent_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"display_order"?: number,"id"?: string,"is_active"?: boolean,"name"?: string,"parent_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"donations": {
                  Row: {
                    "amount": number,"created_at": string,"id": string,"member_id": string,"month": number,"note": string | null,"paid_at": string | null,"payment_method": string | null,"received_by": string | null,"status": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: string,"member_id": string,"month": number,"note"?: string | null,"paid_at"?: string | null,"payment_method"?: string | null,"received_by"?: string | null,"status"?: string,"year": number
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: string,"member_id"?: string,"month"?: number,"note"?: string | null,"paid_at"?: string | null,"payment_method"?: string | null,"received_by"?: string | null,"status"?: string,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "donations_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "donations_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "donations_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "donations_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "donations_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "donations_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"languages": {
                  Row: {
                    "code": string | null,"created_at": string,"id": string,"is_active": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string
                  }
                  Update: {
                    "code"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"loan_history": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"event_type": string,"id": string,"loan_id": string,"new_due_at": string | null,"old_due_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"event_type": string,"id"?: string,"loan_id": string,"new_due_at"?: string | null,"old_due_at"?: string | null
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"event_type"?: string,"id"?: string,"loan_id"?: string,"new_due_at"?: string | null,"old_due_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "loan_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loan_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loan_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loan_history_loan_id_fkey"
      columns: ["loan_id"]
isOneToOne: false
      referencedRelation: "loans"
      referencedColumns: ["id"]
    }
                  ]
                },"loans": {
                  Row: {
                    "book_copy_id": string,"due_at": string | null,"id": string,"issued_at": string,"issued_by": string | null,"member_id": string,"returned_at": string | null,"returned_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "book_copy_id": string,"due_at"?: string | null,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"member_id": string,"returned_at"?: string | null,"returned_by"?: string | null
                  }
                  Update: {
                    "book_copy_id"?: string,"due_at"?: string | null,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"member_id"?: string,"returned_at"?: string | null,"returned_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "loans_book_copy_id_fkey"
      columns: ["book_copy_id"]
isOneToOne: false
      referencedRelation: "book_inventory"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loans_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loans_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loans_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loans_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loans_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loans_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loans_returned_by_fkey"
      columns: ["returned_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loans_returned_by_fkey"
      columns: ["returned_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "loans_returned_by_fkey"
      columns: ["returned_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"member_pledge_history": {
                  Row: {
                    "amount": number,"changed_by": string | null,"created_at": string,"effective_from": string,"effective_until": string | null,"id": string,"member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"changed_by"?: string | null,"created_at"?: string,"effective_from"?: string,"effective_until"?: string | null,"id"?: string,"member_id": string
                  }
                  Update: {
                    "amount"?: number,"changed_by"?: string | null,"created_at"?: string,"effective_from"?: string,"effective_until"?: string | null,"id"?: string,"member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_pledge_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "member_pledge_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "member_pledge_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "member_pledge_history_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "member_pledge_history_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "member_pledge_history_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "address": string | null,"auth_user_id": string | null,"blood_group": string | null,"created_at": string,"id": string,"is_active": boolean,"is_admin": boolean,"monthly_pledge": number | null,"name": string,"phone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"auth_user_id"?: string | null,"blood_group"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_admin"?: boolean,"monthly_pledge"?: number | null,"name": string,"phone": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"auth_user_id"?: string | null,"blood_group"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_admin"?: boolean,"monthly_pledge"?: number | null,"name"?: string,"phone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notices": {
                  Row: {
                    "body": string,"created_by": string | null,"id": string,"posted_at": string,"published": boolean,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_by"?: string | null,"id"?: string,"posted_at"?: string,"published"?: boolean,"title": string
                  }
                  Update: {
                    "body"?: string,"created_by"?: string | null,"id"?: string,"posted_at"?: string,"published"?: boolean,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notices_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_member"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "notices_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "blood_donor_directory_public"
      referencedColumns: ["member_id"]
    },{
      foreignKeyName: "notices_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"publishers": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"logo_url": string | null,"name": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"logo_url"?: string | null,"name": string,"website"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"logo_url"?: string | null,"name"?: string,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "blood_donor_directory_member": {
                  Row: {
                    "blood_group": string,"is_available": boolean,"member_id": string,"name": string,"phone": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"blood_donor_directory_public": {
                  Row: {
                    "blood_group": string,"is_available": boolean,"member_id": string,"name": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"book_catalog_public": {
                  Row: {
                    "added_at": string,"author_names": string,"available_copies": number,"category_id": string | null,"category_name": string | null,"cover_url": string | null,"description": string | null,"edition": string | null,"id": string,"isbn": string | null,"issued_copies": number,"language_id": string | null,"language_name": string | null,"original_title": string | null,"publication_year": number | null,"publisher_id": string | null,"publisher_name": string | null,"title": string,"total_copies": number,"volume": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "books_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "books_language_id_fkey"
      columns: ["language_id"]
isOneToOne: false
      referencedRelation: "languages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "books_publisher_id_fkey"
      columns: ["publisher_id"]
isOneToOne: false
      referencedRelation: "publishers"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "current_member_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"get_admin_dashboard_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "active_loans": number,"active_members": number,"available_copies": number,"consenting_donors": number,"donations_this_month": number,"donations_this_year": number,"inactive_members": number,"issued_copies": number,"issued_this_month": number,"new_members_this_month": number,"overdue_loans": number,"published_notices": number,"titles": number,"total_copies": number
            }[]
                           },
"get_public_library_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "available_copies": number,"issued_copies": number,"titles": number,"total_copies": number
            }[]
                           },
"search_available_copies":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string }; Returns: {
              "book_id": string,"copy_code": string,"id": string,"title": string
            }[]
                           },
"get_my_loans":
{ Args: Record<PropertyKey, never>; Returns: {
              "book_id": string,"book_title": string,"copy_code": string,"due_at": string,"issued_at": string,"loan_id": string,"returned_at": string
            }[]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"issue_book":
{ Args: { "p_book_copy_id": string,"p_due_at"?: string,"p_member_id": string }; Returns: string
                           },
"renew_loan":
{ Args: { "p_loan_id": string,"p_new_due_at": string }; Returns: undefined
                           },
"return_book":
{ Args: { "p_loan_id": string }; Returns: undefined
                           },
"save_book_with_authors":
{ Args: { "p_author_ids"?: (string)[],"p_book_id"?: string,"p_category_id"?: string,"p_cover_url"?: string,"p_description"?: string,"p_edition"?: string,"p_isbn"?: string,"p_language_id"?: string,"p_original_title"?: string,"p_publication_year"?: number,"p_publisher_id"?: string,"p_title"?: string,"p_volume"?: string }; Returns: string
                           },
"show_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"show_trgm":
{ Args: { "": string }; Returns: (string)[]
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
