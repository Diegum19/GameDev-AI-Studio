export class AppError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export function required(value, name, max = 200) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new AppError(`${name} inválido.`);
  return value.trim();
}
