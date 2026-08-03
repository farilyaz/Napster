import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
let browserClient: SupabaseClient | null = null;

export function isSupabaseConfigured() {
    return Boolean(supabaseUrl && supabaseAnonKey);
}

export function createSupabaseBrowserClient() {
    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.");
    }

    if (browserClient) {
        return browserClient;
    }

    browserClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: true,
            autoRefreshToken: false,
            detectSessionInUrl: true,
            flowType: "implicit",
        },
    });

    return browserClient;
}

export async function getSupabaseSessionSafely(supabase: SupabaseClient): Promise<Session | null> {
    try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
            await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
            return null;
        }

        return data.session ?? null;
    } catch (error) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
        return null;
    }
}
