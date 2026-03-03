export interface TransformationRule {
  field: string;
  operations: Operation[];
}

export type Operation =
  | { type: "trim" }
  | { type: "remove_prefix"; value: string }
  | { type: "remove_suffix"; value: string }
  | { type: "remove_pattern"; pattern: string; flags?: string }
  | { type: "remove_after"; delimiter: string }
  | { type: "replace_pattern"; pattern: string; replaceWith: string; flags?: string };
