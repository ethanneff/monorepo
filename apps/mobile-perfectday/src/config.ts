// Expo only replaces `process.env.EXPO_PUBLIC_*` when it is written out in full.
export const config = {
  revenuecatAndroidKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
  revenuecatIosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
};
