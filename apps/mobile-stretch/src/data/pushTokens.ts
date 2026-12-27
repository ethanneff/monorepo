type Client = {
  rpc: (
    name: string,
    input: Record<string, string>,
  ) => PromiseLike<{ error: Error | null }>;
};

/** Links this phone to the signed-in user. See `supabase/migrations`. */
export const createPushTokens = (client: Client) => {
  const call = async (name: string, input: Record<string, string>) => {
    const { error } = await client.rpc(name, input);
    if (error) throw error;
  };

  return {
    removeToken: (token: string) =>
      call('remove_push_token', { old_token: token }),
    saveToken: (token: string) => call('save_push_token', { new_token: token }),
  };
};
