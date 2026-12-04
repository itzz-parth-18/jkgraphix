export function whatsappLink(number: string | null | undefined): string | null {
  const input = number?.trim();
  if (!input || !/^\+?[\d\s().-]+$/.test(input)) return null;

  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (!input.startsWith("+") && digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (!input.startsWith("+") && digits.length === 10) digits = `91${digits}`;
  if (!/^[1-9]\d{9,14}$/.test(digits)) return null;
  return `https://wa.me/${digits}`;
}
