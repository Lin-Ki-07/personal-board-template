import { createClient } from '@supabase/supabase-js';
import { projectUrl, key } from '../supabase-config.js';
export const supabase = projectUrl ? createClient(projectUrl, key, {
  auth: { detectSessionInUrl: false, storageKey: `board-admin-session:${projectUrl}` },
}) : null;
