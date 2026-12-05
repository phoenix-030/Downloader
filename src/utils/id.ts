export function generateId(prefix = 'id'): string {
  const random = Math.random().toString(36).substring(2, 10);
  return `${prefix}_${Date.now()}_${random}`;
}
