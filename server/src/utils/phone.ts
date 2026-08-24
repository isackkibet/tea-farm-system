const PHONE_REGEX = /^(?:254|\+254|0)?(1|7)\d{8}$/;

export function normalizeKenyanPhone(input: string): string {
  const cleaned = input.replace(/[\s-]/g, '');
  const match = cleaned.match(PHONE_REGEX);
  if (!match) {
    throw new Error(`Invalid Kenyan phone number: ${input}`);
  }
  return `254${match[0].slice(-9)}`;
}
