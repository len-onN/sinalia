export interface LockScreenCanvasPayload {
  badgeTitle: string;
  holderLine?: string;
  mutismNotice: string;
  helpsHeading: string;
  helpsItems: string[];
  avoidHeading: string;
  avoidHighlight: string;
  contactHeading: string;
  contactNameRelation?: string;
  contactPhoneFormatted?: string;
  contactPhoneSpelled?: string;
  noContactFallback: string;
  medicalHeading: string;
  medicalAlerts?: string;
  shortUrlLabel: string;
  shortUrl: string;
  emergencyFooter: string;
  fileName?: string;
}

export const LOCK_SCREEN_WIDTH = 1080;
export const LOCK_SCREEN_HEIGHT = 1920;

/**
 * Quebra texto longo em linhas respeitando limite aproximado de caracteres (puro, testável sem DOM).
 */
export function wrapTextByChars(
  text: string,
  maxCharsPerLine: number,
  maxLines = 4,
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return [];
  }

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word.slice(0, maxCharsPerLine));
        current = word.slice(maxCharsPerLine);
      }
    }
  }

  if (current) {
    lines.push(current);
  }

  if (lines.length <= maxLines) {
    return lines;
  }

  const truncated = lines.slice(0, maxLines);
  const last = truncated[maxLines - 1];
  truncated[maxLines - 1] =
    last.length > maxCharsPerLine - 1
      ? `${last.slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd()}…`
      : `${last}…`;
  return truncated;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Renderiza e faz download de um PNG vertical 1080x1920 em alto contraste (>= 7:1)
 * para uso como papel de parede / tela de bloqueio do celular (Camada 2 de Contingência).
 */
export async function exportLockScreenPng(
  payload: LockScreenCanvasPayload,
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = LOCK_SCREEN_WIDTH;
  canvas.height = LOCK_SCREEN_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

  // Fundo preto puro AAA (#000000)
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, LOCK_SCREEN_WIDTH, LOCK_SCREEN_HEIGHT);

  // Área superior (~270px) reservada ao relógio nativo da tela de bloqueio do smartphone
  let cursorY = 290;
  const padX = 64;
  const boxWidth = LOCK_SCREEN_WIDTH - padX * 2;

  // Faixa de destaque principal (#FFD60A com texto #000000)
  drawRoundedRect(ctx, padX, cursorY, boxWidth, payload.holderLine ? 150 : 112, 24);
  ctx.fillStyle = '#FFD60A';
  ctx.fill();

  ctx.fillStyle = '#000000';
  ctx.font = `800 38px ${fontStack}`;
  ctx.textBaseline = 'top';
  ctx.fillText(payload.badgeTitle, padX + 32, cursorY + 26);

  if (payload.holderLine) {
    ctx.font = `700 32px ${fontStack}`;
    ctx.fillText(payload.holderLine, padX + 32, cursorY + 84);
    cursorY += 178;
  } else {
    cursorY += 140;
  }

  // Bloco de aviso de sobrecarga / mutismo
  const mutismLines = wrapTextByChars(payload.mutismNotice, 40, 3);
  const mutismBoxHeight = 52 + mutismLines.length * 48;
  drawRoundedRect(ctx, padX, cursorY, boxWidth, mutismBoxHeight, 24);
  ctx.fillStyle = '#111111';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 36px ${fontStack}`;
  mutismLines.forEach((line, index) => {
    ctx.fillText(line, padX + 32, cursorY + 26 + index * 48);
  });
  cursorY += mutismBoxHeight + 28;

  // 3 ações imediatas ("O que AJUDA agora")
  const selectedHelps = payload.helpsItems.slice(0, 3);
  const wrappedHelps = selectedHelps.map((item) => wrapTextByChars(item, 42, 2));
  const totalHelpTextLines = wrappedHelps.reduce((acc, lines) => acc + lines.length, 0);
  const helpsBoxHeight = 96 + totalHelpTextLines * 42 + selectedHelps.length * 16;

  drawRoundedRect(ctx, padX, cursorY, boxWidth, helpsBoxHeight, 24);
  ctx.fillStyle = '#0A0A0A';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFD60A';
  ctx.stroke();

  ctx.fillStyle = '#FFD60A';
  ctx.font = `800 34px ${fontStack}`;
  ctx.fillText(payload.helpsHeading, padX + 32, cursorY + 24);

  let helpLineY = cursorY + 80;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 31px ${fontStack}`;
  wrappedHelps.forEach((lines) => {
    lines.forEach((line, lineIdx) => {
      const prefix = lineIdx === 0 ? '• ' : '   ';
      ctx.fillText(`${prefix}${line}`, padX + 32, helpLineY);
      helpLineY += 42;
    });
    helpLineY += 14;
  });
  cursorY += helpsBoxHeight + 24;

  // Alerta "O que EVITAR" (+ eventual alerta médico crítico curto)
  const avoidLines = wrapTextByChars(payload.avoidHighlight, 42, 2);
  const medicalLines = payload.medicalAlerts
    ? wrapTextByChars(`${payload.medicalHeading}: ${payload.medicalAlerts}`, 42, 2)
    : [];
  const avoidBoxHeight =
    88 + avoidLines.length * 40 + (medicalLines.length > 0 ? 20 + medicalLines.length * 38 : 0);

  drawRoundedRect(ctx, padX, cursorY, boxWidth, avoidBoxHeight, 24);
  ctx.fillStyle = '#141414';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = '#FFD60A';
  ctx.font = `800 32px ${fontStack}`;
  ctx.fillText(payload.avoidHeading, padX + 32, cursorY + 22);

  let avoidY = cursorY + 72;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 30px ${fontStack}`;
  avoidLines.forEach((line) => {
    ctx.fillText(`✕ ${line}`, padX + 32, avoidY);
    avoidY += 40;
  });

  if (medicalLines.length > 0) {
    avoidY += 14;
    ctx.fillStyle = '#FFD60A';
    ctx.font = `700 28px ${fontStack}`;
    medicalLines.forEach((line) => {
      ctx.fillText(line, padX + 32, avoidY);
      avoidY += 38;
    });
  }
  cursorY += avoidBoxHeight + 28;

  // Bloco de Contato de Confiança com telefone grande
  const spelledLines = payload.contactPhoneSpelled
    ? wrapTextByChars(payload.contactPhoneSpelled, 48, 2)
    : [];
  const contactBoxHeight = payload.contactPhoneFormatted
    ? 176 + spelledLines.length * 34
    : 132;

  drawRoundedRect(ctx, padX, cursorY, boxWidth, contactBoxHeight, 24);
  ctx.fillStyle = '#0A0A0A';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#FFD60A';
  ctx.stroke();

  ctx.fillStyle = '#FFD60A';
  ctx.font = `800 32px ${fontStack}`;
  ctx.fillText(payload.contactHeading, padX + 32, cursorY + 22);

  if (payload.contactPhoneFormatted) {
    if (payload.contactNameRelation) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 32px ${fontStack}`;
      ctx.fillText(payload.contactNameRelation, padX + 32, cursorY + 68);
    }
    ctx.fillStyle = '#FFD60A';
    ctx.font = `800 50px ${fontStack}`;
    ctx.fillText(payload.contactPhoneFormatted, padX + 32, cursorY + 112);

    let spellY = cursorY + 172;
    ctx.fillStyle = '#EDEDED';
    ctx.font = `600 25px ${fontStack}`;
    spelledLines.forEach((line) => {
      ctx.fillText(line, padX + 32, spellY);
      spellY += 34;
    });
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 30px ${fontStack}`;
    ctx.fillText(payload.noContactFallback, padX + 32, cursorY + 74);
  }
  cursorY += contactBoxHeight + 28;

  // Rodapé com Link Curto Digitável + Emergência SAMU 192
  const footerY = Math.max(cursorY, LOCK_SCREEN_HEIGHT - 220);
  drawRoundedRect(ctx, padX, footerY, boxWidth, 156, 20);
  ctx.fillStyle = '#111111';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = '#EDEDED';
  ctx.font = `600 26px ${fontStack}`;
  ctx.fillText(payload.shortUrlLabel, padX + 28, footerY + 20);

  const urlLines = wrapTextByChars(payload.shortUrl, 44, 1);
  ctx.fillStyle = '#FFD60A';
  ctx.font = `800 32px ${fontStack}`;
  ctx.fillText(urlLines[0] ?? payload.shortUrl, padX + 28, footerY + 58);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 26px ${fontStack}`;
  ctx.fillText(payload.emergencyFooter, padX + 28, footerY + 108);

  const blob = await new Promise<Blob | null>((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((b) => resolve(b), 'image/png');
    } else {
      resolve(null);
    }
  });

  const downloadName = payload.fileName ?? 'sinalia-tela-bloqueio-crise.png';

  if (blob) {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
  } else {
    const dataUrl = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    anchor.href = dataUrl;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }
}
