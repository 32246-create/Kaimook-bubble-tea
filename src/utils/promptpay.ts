/**
 * EMVCo Thai QR Payment (PromptPay) payload generator
 * Implements Bank of Thailand standard with CRC-16/CCITT-FALSE checksum.
 */

function formatTlv(id: string, value: string): string {
  const length = value.length.toString().padStart(2, '0');
  return `${id}${length}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function sanitizePromptPayId(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export function formatPromptPayDisplay(raw: string): string {
  const digits = sanitizePromptPayId(raw);
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 13) {
    return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12)}`;
  }
  return digits || raw;
}

export function generatePromptPayPayload(rawTarget: string, amount?: number): string {
  const sanitized = sanitizePromptPayId(rawTarget);
  let targetField = '';

  if (sanitized.length === 15) {
    // E-Wallet ID
    targetField = formatTlv('03', sanitized);
  } else if (sanitized.length >= 13) {
    // National ID or Tax ID (13 digits)
    targetField = formatTlv('02', sanitized.slice(0, 13));
  } else {
    // Mobile Number -> format as 0066xxxxxxxxx
    let mobile = sanitized;
    if (mobile.startsWith('0')) {
      mobile = `66${mobile.slice(1)}`;
    } else if (!mobile.startsWith('66')) {
      mobile = `66${mobile}`;
    }
    targetField = formatTlv('01', mobile.padStart(13, '0'));
  }

  const merchantAccountInfo =
    formatTlv('00', 'A000000677010111') + targetField;

  const hasAmount = typeof amount === 'number' && Number.isFinite(amount) && amount > 0;

  let payload =
    formatTlv('00', '01') + // Payload Format Indicator
    formatTlv('01', hasAmount ? '12' : '11') + // 12 = Dynamic QR (with amount), 11 = Static
    formatTlv('29', merchantAccountInfo) + // PromptPay Merchant Account Info
    formatTlv('53', '764'); // Currency: THB (ISO 4217 = 764)

  if (hasAmount) {
    payload += formatTlv('54', amount.toFixed(2));
  }

  payload += formatTlv('58', 'TH'); // Country Code
  payload += '6304'; // CRC tag + length

  return payload + crc16Ccitt(payload);
}

export function formatBaht(amount: number): string {
  return `฿${amount.toLocaleString('th-TH', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatThaiDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatThaiTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
