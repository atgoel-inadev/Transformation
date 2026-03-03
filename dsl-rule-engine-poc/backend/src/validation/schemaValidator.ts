import Ajv from "ajv";

const ajv = new Ajv({ allErrors: true });

const operationSchema = {
  oneOf: [
    {
      type: "object",
      properties: { type: { const: "trim" } },
      required: ["type"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: {
        type: { const: "remove_prefix" },
        value: { type: "string" },
      },
      required: ["type", "value"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: {
        type: { const: "remove_suffix" },
        value: { type: "string" },
      },
      required: ["type", "value"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: {
        type: { const: "remove_pattern" },
        pattern: { type: "string", maxLength: 100 },
        flags: { type: "string", pattern: "^[gimsuy]*$" },
      },
      required: ["type", "pattern"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: {
        type: { const: "remove_after" },
        delimiter: { type: "string" },
      },
      required: ["type", "delimiter"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: {
        type: { const: "replace_pattern" },
        pattern: { type: "string", maxLength: 100 },
        replaceWith: { type: "string" },
        flags: { type: "string", pattern: "^[gimsuy]*$" },
      },
      required: ["type", "pattern", "replaceWith"],
      additionalProperties: false,
    },
  ],
};

const transformationRuleSchema = {
  type: "object",
  properties: {
    field: { type: "string" },
    operations: {
      type: "array",
      items: operationSchema,
    },
  },
  required: ["field", "operations"],
  additionalProperties: false,
};

const previewRequestSchema = {
  type: "object",
  properties: {
    rule: transformationRuleSchema,
    payload: { type: "object" },
  },
  required: ["rule", "payload"],
  additionalProperties: false,
};

const llmRequestSchema = {
  type: "object",
  properties: {
    description: { type: "string", minLength: 1, maxLength: 500 },
  },
  required: ["description"],
  additionalProperties: false,
};

export const validatePreviewRequest = ajv.compile(previewRequestSchema);
export const validateLLMRequest = ajv.compile(llmRequestSchema);
export const validateOperation = ajv.compile(operationSchema);
