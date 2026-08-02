
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://zavrcaldynkbdltwxfdz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_bVR5H0Y-_CFS2KuxCxOZdQ_BoLl7akR';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);