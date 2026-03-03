import { Operation } from "../types/dsl";

const SAFE_FLAGS_RE = /^[gimsuy]*$/;
const MAX_REGEX_LENGTH = 100;

function validateRegex(pattern: string, flags?: string): RegExp {
  if (pattern.length > MAX_REGEX_LENGTH) {
    throw new Error(`Regex pattern exceeds max length of ${MAX_REGEX_LENGTH}`);
  }
  if (flags && !SAFE_FLAGS_RE.test(flags)) {
    throw new Error(`Unsafe regex flags: ${flags}`);
  }
  try {
    return new RegExp(pattern, flags);
  } catch {
    throw new Error(`Invalid regex pattern: ${pattern}`);
  }
}

export function executeTransformation(value: string, operations: Operation[]): string {
  let result = value;

  for (const op of operations) {
    switch (op.type) {
      case "trim":
        result = result.trim();
        break;

      case "remove_prefix":
        if (result.startsWith(op.value)) {
          result = result.slice(op.value.length);
        }
        break;

      case "remove_suffix":
        if (result.endsWith(op.value)) {
          result = result.slice(0, -op.value.length);
        }
        break;

      case "remove_pattern": {
        const regex = validateRegex(op.pattern, op.flags);
        result = result.replace(regex, "");
        break;
      }

      case "remove_after": {
        const idx = result.indexOf(op.delimiter);
        if (idx !== -1) {
          result = result.slice(0, idx);
        }
        break;
      }

      case "replace_pattern": {
        const regex = validateRegex(op.pattern, op.flags);
        result = result.replace(regex, op.replaceWith);
        break;
      }

      default: {
        const _exhaustive: never = op;
        throw new Error(`Unknown operation type: ${(_exhaustive as Operation & { type: string }).type}`);
      }
    }
  }

  return result;
}
