/** Same match as My orders: the client's own account, or the same email. */
export function isViewersOrder(
  client: { userId: string | null; email: string },
  viewer: { id: string; email: string },
): boolean {
  return (
    client.userId === viewer.id ||
    client.email.toLowerCase() === viewer.email.toLowerCase()
  );
}
