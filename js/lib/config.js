//
//  config.js
//  FairShare web
//
//  Connection details for the Supabase project (same one the iPhone app uses).
//
//  The publishable key is designed to be public: it ships inside the website.
//  Security comes from the row-level-security rules in supabase/schema.sql.
//  NEVER put the "service_role" / secret key in this file.
//

export const SUPABASE_URL = "https://vnadhyrnplvyaljlawza.supabase.co";

export const SUPABASE_KEY = "sb_publishable_sT9n0HBEmPdog8ew8zPeUA__EikjBv2";

/// Open the site with ?demo=1 to try it with sample data and no account.
export const IS_DEMO = new URLSearchParams( window.location.search ).has( "demo" );
