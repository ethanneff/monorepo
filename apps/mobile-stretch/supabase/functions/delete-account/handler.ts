type Input = {
  deleteUser: (id: string) => Promise<{ error: unknown }>;
  userId: string | undefined;
};

export const handleDeleteAccount = async ({ deleteUser, userId }: Input) => {
  if (!userId) {
    return Response.json({ error: 'Sign in first' }, { status: 401 });
  }
  const { error } = await deleteUser(userId);
  if (error) {
    console.error('Account deletion failed', error);
    return Response.json(
      { error: 'The account could not be deleted' },
      { status: 500 },
    );
  }
  return Response.json({ deleted: true });
};
