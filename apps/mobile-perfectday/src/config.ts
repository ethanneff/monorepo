// Expo only replaces `process.env.EXPO_PUBLIC_*` when it is written out in full.
export const config = {
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
};
