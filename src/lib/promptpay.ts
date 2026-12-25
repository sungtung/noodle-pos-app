function crc16Ccitt(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function formatTargetPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('66')) {
    return `00${digits}`;
  }
  if (digits.startsWith('0')) {
    return `0066${digits.slice(1)}`;
  }
  return `0066${digits}`;
}

export function buildPromptPayPayload(phoneOrId: string, amount?: number): string {
  const formattedTarget = formatTargetPhone(phoneOrId);
  const subTagTarget = `01${String(formattedTarget.length).padStart(2, '0')}${formattedTarget}`;
  const merchantInfoValue = `0016A000000677010111${subTagTarget}`;
  const tag29 = `29${String(merchantInfoValue.length).padStart(2, '0')}${merchantInfoValue}`;

  const hasAmount = typeof amount === 'number' && amount > 0;
  const tag01 = hasAmount ? '010212' : '010211';

  let tag54 = '';
  if (hasAmount) {
    const amtStr = amount.toFixed(2);
    tag54 = `54${String(amtStr.length).padStart(2, '0')}${amtStr}`;
  }

  const base = `000201${tag01}${tag29}5303764${tag54}5802TH6304`;
  return `${base}${crc16Ccitt(base)}`;
}
