// src/lib/telegram.ts
// Helper untuk kirim notif ke Telegram

const cleanEnv = (val?: string) => (val || '').trim().replace(/^['"]|['"]$/g, '');

function getTelegramConfig() {
  const token = cleanEnv(process.env.TELEGRAM_BOT_TOKEN);
  const chatId = cleanEnv(process.env.TELEGRAM_CHAT_ID);
  const baseUrl = token ? `https://api.telegram.org/bot${token}` : '';
  return { token, chatId, baseUrl };
}

// Format angka ke Rupiah
function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

// Format chip (M / B)
function formatChip(amount: number): string {
  if (amount <= 0) return '0';
  // Jika dalam angka raw chip (e.g. 1_000_000_000 atau 200_000_000)
  if (amount >= 1_000_000_000) return `${amount / 1_000_000_000}B`;
  if (amount >= 1_000_000) return `${amount / 1_000_000}M`;
  // Jika dalam satuan B (e.g. 0.2 = 200M, 1 = 1B, 5 = 5B)
  if (amount < 1) return `${Math.round(amount * 1000)}M`;
  return `${Number(amount.toFixed(2))}B`;
}

// Kirim notif order BARU (TOPUP)
export async function sendTopupNotif(trx: {
  id: string | number;
  trxId: string;
  userName: string;
  gameId: string;
  chipAmount: number;
  totalPrice: number;
  paymentMethod: string;
  uniqueCode?: number;
  createdAt: Date;
  isGuest?: boolean;
  proofImage?: string | null;
  accountName?: string | null;
}) {
  const total = trx.uniqueCode
    ? trx.totalPrice + trx.uniqueCode
    : trx.totalPrice;

  const header = trx.isGuest 
    ? `⚠️ <b>ORDER BARU — BELI CHIP (NON-MEMBER)</b>`
    : `🔔 <b>ORDER BARU — BELI CHIP</b>`;

  const text =
    `${header}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🆔 TRX: <code>${trx.trxId}</code>\n` +
    `👤 User: <b>${trx.userName}</b>\n` +
    (trx.accountName ? `💳 Pengirim: <b>${trx.accountName}</b>\n` : '') +
    `🎮 ID Game: <code>${trx.gameId}</code>\n` +
    `💎 Chip: <b>${formatChip(trx.chipAmount)}</b>\n` +
    `💰 Total: <b>${formatRupiah(total)}</b>\n` +
    (trx.uniqueCode ? `🔢 Kode Unik: <b>+${trx.uniqueCode}</b>\n` : '') +
    `🏦 Metode: <b>${trx.paymentMethod}</b>\n` +
    `🕐 Waktu: ${trx.createdAt.toLocaleString('id-ID')}\n` +
    `━━━━━━━━━━━━━━━━━━━━`;

  const inline_keyboard = [
    [
      { text: '✅ Approve', callback_data: `approve_${trx.id}` },
      { text: '❌ Decline', callback_data: `decline_${trx.id}` },
    ],
  ];

  if (trx.proofImage) {
      return sendPhoto(trx.proofImage, text, inline_keyboard);
  }

  return sendMessage(text, inline_keyboard);
}

// Kirim notif order BARU (WITHDRAW)
export async function sendWithdrawNotif(trx: {
  id: string | number;
  trxId: string;
  userName: string;
  gameId: string;
  chipAmount: number;
  totalPrice: number;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  createdAt: Date;
  isGuest?: boolean;
  proofImage?: string | null;
}) {
  const header = trx.isGuest 
    ? `💸 <b>REQUEST WD — JUAL CHIP (NON-MEMBER)</b>`
    : `💸 <b>REQUEST WD — JUAL CHIP</b>`;

  const text =
    `${header}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🆔 TRX: <code>${trx.trxId}</code>\n` +
    `👤 User: <b>${trx.userName}</b>\n` +
    `🎮 ID Game: <code>${trx.gameId}</code>\n` +
    `💎 Chip: <b>${formatChip(trx.chipAmount)}</b>\n` +
    `💰 Nilai: <b>${formatRupiah(trx.totalPrice)}</b>\n` +
    `🏦 Tujuan: <b>${trx.bankName}</b>\n` +
    `💳 No. Rek: <code>${trx.bankAccount}</code>\n` +
    `👨 Atas Nama: <b>${trx.bankHolder}</b>\n` +
    `🕐 Waktu: ${trx.createdAt.toLocaleString('id-ID')}\n` +
    `━━━━━━━━━━━━━━━━━━━━`;

  const inline_keyboard = [
    [
      { text: '✅ Approve WD', callback_data: `approve_${trx.id}` },
      { text: '❌ Decline WD', callback_data: `decline_${trx.id}` },
    ],
  ];

  if (trx.proofImage) {
    return sendPhoto(trx.proofImage, text, inline_keyboard);
  }

  return sendMessage(text, inline_keyboard);
}

// Kirim pesan update status
export async function sendStatusUpdate(
  messageId: number,
  trxId: string | number,
  status: 'APPROVED' | 'DECLINED',
  adminName: string
) {
  const icon = status === 'APPROVED' ? '✅' : '❌';
  const label = status === 'APPROVED' ? 'DISETUJUI' : 'DITOLAK';

  const text = `${icon} <b>Transaksi ${label}</b>\n🆔 TRX: <code>${trxId}</code>\n👤 Oleh: <b>${adminName}</b>\n🕐 Waktu: ${new Date().toLocaleString('id-ID')}`;

  // Edit pesan original (hapus tombol)
  const { token, chatId, baseUrl } = getTelegramConfig();
  if (token && chatId) {
    try {
      await fetch(`${baseUrl}/editMessageReplyMarkup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          reply_markup: { inline_keyboard: [] },
        }),
        signal: AbortSignal.timeout(8000),
      });
    } catch (e) {
      console.error('Failed to edit message reply markup:', e);
    }
  }

  return sendMessage(text, []);
}

// Kirim pesan kustom (Laporan CS / Broadcast)
export async function sendCustomMessage(
  text: string,
  parseMode?: 'HTML' | 'Markdown' | null,
  chatId?: string
) {
  const { token, chatId: defaultChatId, baseUrl } = getTelegramConfig();
  const targetChatId = cleanEnv(chatId) || defaultChatId;
  if (!token || !targetChatId) {
    console.error('[TELEGRAM] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
    return { ok: false, description: 'Telegram Bot Token or Chat ID not configured' };
  }

  const body: Record<string, unknown> = {
    chat_id: targetChatId,
    text,
  };
  if (parseMode !== null && parseMode !== undefined) {
    body.parse_mode = parseMode;
  } else if (parseMode === undefined) {
    body.parse_mode = 'HTML';
  }

  const res = await fetch(`${baseUrl}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });

  const data = await res.json();
  if (!data.ok) {
    console.error('[TELEGRAM] sendCustomMessage failed:', data);
  }
  return data;
}

// Kirim Alert Masalah Pembayaran (QR Tidak Tersedia / Fallback Mati)
export async function sendPaymentAlert(details: {
  reason: string;
  packageName?: string;
  packageId?: number | string;
  price?: number;
}) {
  const timeStr = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
  const text =
    `🚨 <b>ALERT: METODE PEMBAYARAN QRIS TIDAK TERSEDIA!</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `⚠️ <b>Kendala:</b> ${details.reason}\n` +
    (details.packageName ? `📦 <b>Paket:</b> ${details.packageName} ${details.packageId ? `(ID: ${details.packageId})` : ''}\n` : '') +
    (details.price ? `💰 <b>Harga:</b> ${formatRupiah(details.price)}\n` : '') +
    `⏰ <b>Waktu:</b> ${timeStr} WIB\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `💡 <i>Tindakan: Segera upload foto QR pada Manajemen Paket atau aktifkan minimal satu akun QRIS dengan foto valid di Bank & Chip (/admin/banks)!</i>`;

  return sendCustomMessage(text);
}

// Base function kirim pesan
async function sendMessage(
  text: string,
  inline_keyboard: { text: string; callback_data: string }[][]
) {
  const { token, chatId, baseUrl } = getTelegramConfig();
  if (!token || !chatId) {
    console.error('[TELEGRAM] sendMessage skipped: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured');
    return { ok: false, description: 'Telegram Bot Token or Chat ID not configured' };
  }

  const body: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
  };

  if (inline_keyboard.length > 0) {
    body.reply_markup = { inline_keyboard };
  }

  const res = await fetch(`${baseUrl}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });

  const data = await res.json();
  if (!data.ok) {
    console.error('[TELEGRAM] sendMessage API error:', data);
  }
  return data;
}

// Kirim Photo dengan Caption (dengan fallback otomatis ke sendMessage jika pengiriman foto gagal)
async function sendPhoto(
  photoUrl: string,
  caption: string,
  inline_keyboard: { text: string; callback_data: string }[][]
) {
  const { token, chatId, baseUrl } = getTelegramConfig();
  if (!token || !chatId) {
    console.error('[TELEGRAM] sendPhoto skipped: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured');
    return { ok: false, description: 'Telegram Bot Token or Chat ID not configured' };
  }

  if (!photoUrl || photoUrl === 'MANUAL_ENTRY') {
    return sendMessage(caption, inline_keyboard);
  }

  let targetPhoto = photoUrl;
  if (photoUrl.startsWith('/')) {
    const appBaseUrl =
      cleanEnv(process.env.NEXT_PUBLIC_APP_URL) ||
      cleanEnv(process.env.APP_URL) ||
      (process.env.VERCEL_URL ? `https://${cleanEnv(process.env.VERCEL_URL)}` : '') ||
      'https://royalclover.store';
    targetPhoto = `${appBaseUrl.replace(/\/$/, '')}${photoUrl}`;
  }

  try {
    const body: Record<string, unknown> = {
      chat_id: chatId,
      photo: targetPhoto,
      caption,
      parse_mode: 'HTML',
    };

    if (inline_keyboard.length > 0) {
      body.reply_markup = { inline_keyboard };
    }

    const res = await fetch(`${baseUrl}/sendPhoto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json();
    if (!data.ok) {
      console.warn('[TELEGRAM] sendPhoto gagal, dialihkan ke text message:', data);
      return sendMessage(`${caption}\n\n[Bukti: ${targetPhoto}]`, inline_keyboard);
    }
    return data;
  } catch (err) {
    console.warn('[TELEGRAM] sendPhoto exception, dialihkan ke text message:', err);
    return sendMessage(`${caption}\n\n[Bukti: ${targetPhoto}]`, inline_keyboard);
  }
}
