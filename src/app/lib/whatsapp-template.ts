export type WhatsAppUrlButtonParameter = {
  index: 0 | 1;
  value: string;
};

export type WhatsAppTemplateComponent = {
  type: "body" | "button";
  parameters: Array<{ type: "text"; text: string }>;
  sub_type?: "url";
  index?: string;
};

export function buildWhatsAppTemplateComponents(
  bodyParameters: string[],
  urlButtonParameters: WhatsAppUrlButtonParameter[] = [],
): WhatsAppTemplateComponent[] {
  if (bodyParameters.length < 1 || bodyParameters.length > 100) {
    throw new Error("A WhatsApp template requires 1 to 100 body parameters.");
  }
  if (bodyParameters.some((value) => typeof value !== "string" || value.length > 1024)) {
    throw new Error("WhatsApp template body parameters must be text under 1024 characters.");
  }
  if (urlButtonParameters.length > 2) {
    throw new Error("WhatsApp templates support at most two URL button parameters.");
  }

  const usedIndices = new Set<number>();
  const buttonComponents = urlButtonParameters.map(({ index, value }) => {
    if (
      (index !== 0 && index !== 1)
      || usedIndices.has(index)
      || typeof value !== "string"
      || value.length < 1
      || value.length > 2000
      || /[\u0000-\u001f\u007f]/.test(value)
    ) {
      throw new Error("WhatsApp URL button parameters are invalid.");
    }
    usedIndices.add(index);
    return {
      type: "button" as const,
      sub_type: "url" as const,
      index: String(index),
      parameters: [{ type: "text" as const, text: value }],
    };
  });

  return [
    {
      type: "body",
      parameters: bodyParameters.map((text) => ({ type: "text" as const, text })),
    },
    ...buttonComponents,
  ];
}