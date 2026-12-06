/**
 * Small, strict readers for JSON responses. Each read checks the type and names the path on failure,
 * so a changed API fails with "product.price must be a number" instead of a vague error later.
 */

export class ResponseShapeError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'ResponseShapeError';
  }
}

export type JsonRecord = Readonly<Record<string, unknown>>;

function describe(value: unknown): string {
  if (value === null) {
    return 'null';
  }
  return Array.isArray(value) ? 'an array' : typeof value;
}

export function readRecord(value: unknown, path: string): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ResponseShapeError(`${path} must be an object, but it is ${describe(value)}.`);
  }
  return value as JsonRecord;
}

export function readArray(record: JsonRecord, key: string, path: string): readonly unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) {
    throw new ResponseShapeError(`${path}.${key} must be an array, but it is ${describe(value)}.`);
  }
  return value as readonly unknown[];
}

export function readString(record: JsonRecord, key: string, path: string): string {
  const value = record[key];
  if (typeof value !== 'string') {
    throw new ResponseShapeError(`${path}.${key} must be a string, but it is ${describe(value)}.`);
  }
  return value;
}

export function readNumber(record: JsonRecord, key: string, path: string): number {
  const value = record[key];
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new ResponseShapeError(`${path}.${key} must be a number, but it is ${describe(value)}.`);
  }
  return value;
}

export function readBoolean(record: JsonRecord, key: string, path: string): boolean {
  const value = record[key];
  if (typeof value !== 'boolean') {
    throw new ResponseShapeError(`${path}.${key} must be true or false, but it is ${describe(value)}.`);
  }
  return value;
}
