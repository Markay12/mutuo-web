//
//  supabase.js
//  FairShare web
//
//  The one shared connection to Supabase (sign-in, database, functions).
//

import { createClient } from "../../vendor/supabase.js";
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";


export const supabase = createClient( SUPABASE_URL, SUPABASE_KEY,
{
    auth:
    {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true    // lets email-confirmation links sign the user in
    }
} );
