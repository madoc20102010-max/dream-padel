import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://fdbyjntpuizvglqkczsm.supabase.co"
const supabaseKey = "sb_publishable_hoYEsoJdCy-1iCeFVrL-qA_QYpcGZ3j"

export const supabase = createClient(supabaseUrl, supabaseKey)
