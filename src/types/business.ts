export type Business = {
  id: number;
  restaurant_name: string;
  slug: string;
  client_supabase_url: string;
  client_supabase_anon_key: string;
  license_end_date: string;
  is_active: boolean;
};

export type BusinessInsert = {
  restaurant_name: string;
  slug: string;
  client_supabase_url: string;
  client_supabase_anon_key: string;
  license_end_date: string;
  is_active?: boolean;
};

export type BusinessUpdate = Partial<BusinessInsert> & {
  is_active?: boolean;
};

export type BusinessFormValues = {
  restaurant_name: string;
  slug: string;
  client_supabase_url: string;
  client_supabase_anon_key: string;
  license_end_date: string;
};
