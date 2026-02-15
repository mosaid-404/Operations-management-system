
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://flzuozuckbjdctfefspj.supabase.co';
const supabaseAnonKey = 'sb_publishable_Er_19xtL3e_volwt2jhW0A_e9kEEL0i';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
