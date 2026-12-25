import {api as legacyApi} from './backend.mjs';
import {supabaseApi} from './supabase-backend.mjs';
export async function api(request,env) {
 return env.SUPABASE_URL?supabaseApi(request,env):legacyApi(request,env);
}
