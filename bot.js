/**
 * SellerFlash Telegram Komut Botu
 * Version: 1.0.0
 *
 * Bu bot Telegram'dan gelen komutları Supabase'e yazar.
 * SellerFlash eklentisi Supabase'i her 5 saniyede kontrol edip
 * komutu çalıştırır.
 *
 * DEPLOY:
 *   Railway → railway.app (ücretsiz, her zaman açık)
 *   Render  → render.com  (ücretsiz, her zaman açık)
 *
 * ENV VARIABLES (ortam değişkenleri):
 *   BOT_TOKEN  = Telegram bot token (BotFather'dan)
 *   SUPA_URL   = https://dafwjdizftgjcsjbnzgs.supabase.co
 *   SUPA_KEY   = eyJhbGci... (Supabase anon key)
 *   CHAT_ID    = 986524024  (izin verilen chat ID — sadece siz komut verebilirsiniz)
 */

const TelegramBot = require('node-telegram-bot-api');

// ── Ortam Değişkenleri ──────────────────────────────────────────
const BOT_TOKEN = process.env.BOT_TOKEN;
const SUPA_URL  = process.env.SUPA_URL;
const SUPA_KEY  = process.env.SUPA_KEY;
const CHAT_ID   = process.env.CHAT_ID;   // Tek yetkili kullanıcı

if (!BOT_TOKEN || !SUPA_URL || !SUPA_KEY || !CHAT_ID) {
    console.error('❌ Eksik ortam değişkeni! BOT_TOKEN, SUPA_URL, SUPA_KEY, CHAT_ID gerekli.');
    process.exit(1);
}

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// ── Desteklenen Komutlar ────────────────────────────────────────
const COMMANDS = {
    depotara:        '🏭 Depo Tara',
    amazontara:      '🔍 Amazon Tara',
    sfkargo:         '📦 SF Kargo Gir',
    kargosorgula:    '🚚 Kargo Sorgula',
    teslim:          '✅ Teslim Güncelle',
    shippinglotsara: '📦 Shippinglot Tara',
    linkyoktara:     '🔗 Link Yokları Tara',
    idyoktara:       '⏳ ID Yokları Tara',
    feedback:        '📧 Feedback Gönder',
    baslatotomasyon: '▶ Otomasyon Başlat',
    durdur:          '■ Otomasyonu Durdur',
    durum:           '📊 Durum Raporu',
};

// ── Supabase'e Komut Yaz ────────────────────────────────────────
async function writeCommand(cmd) {
    const url = `${SUPA_URL}/rest/v1/sf_store`;
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            'apikey':         SUPA_KEY,
            'Authorization':  `Bearer ${SUPA_KEY}`,
            'Content-Type':   'application/json',
            'Prefer':         'resolution=merge-duplicates',
        },
        body: JSON.stringify({
            key:        'TG_CMD',
            value:      cmd,
            updated_at: new Date().toISOString(),
        }),
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Supabase hata: ${res.status} — ${text}`);
    }
}

// ── Yetki Kontrolü ──────────────────────────────────────────────
function isAuthorized(msg) {
    return String(msg.chat.id) === String(CHAT_ID);
}

// ── /start & /yardim ────────────────────────────────────────────
bot.onText(/^\/(start|yardim|help)/, (msg) => {
    if (!isAuthorized(msg)) return;

    const lines = [
        '🤖 <b>SellerFlash Komut Botu</b>',
        '',
        'Aşağıdaki komutları göndererek eklentinizi uzaktan kontrol edebilirsiniz:',
        '',
        ...Object.entries(COMMANDS).map(([k, v]) => `/${k} — ${v}`),
        '',
        '⚠️ Eklentinin açık ve panel yüklenmiş olması gerekir.',
        '⏱ Komut iletimi yaklaşık 5 saniye sürer.',
    ];

    bot.sendMessage(msg.chat.id, lines.join('\n'), { parse_mode: 'HTML' });
});

// ── Tüm Komutlar ────────────────────────────────────────────────
Object.keys(COMMANDS).forEach((cmd) => {
    bot.onText(new RegExp(`^/${cmd}(@\\w+)?$`), async (msg) => {
        if (!isAuthorized(msg)) {
            bot.sendMessage(msg.chat.id, '⛔ Yetkiniz yok.');
            return;
        }

        const label = COMMANDS[cmd];

        // /durum özel — eklentinin kendi çıktısını bekle, sadece ilet
        try {
            await writeCommand(cmd);
            bot.sendMessage(
                msg.chat.id,
                `⏳ <b>${label}</b> komutu eklentiye iletildi.\n\nEklenti ~5 saniye içinde yanıt verecek.`,
                { parse_mode: 'HTML' }
            );
        } catch (err) {
            console.error(`[${cmd}] Hata:`, err.message);
            bot.sendMessage(
                msg.chat.id,
                `❌ Supabase'e yazılamadı: ${err.message}`,
                { parse_mode: 'HTML' }
            );
        }
    });
});

// ── Bilinmeyen Mesajlar ──────────────────────────────────────────
bot.on('message', (msg) => {
    if (!isAuthorized(msg)) return;
    if (msg.text && msg.text.startsWith('/')) {
        bot.sendMessage(
            msg.chat.id,
            `❓ Bilinmeyen komut: <code>${msg.text}</code>\n/yardim yazarak komut listesine bakın.`,
            { parse_mode: 'HTML' }
        );
    }
});

// ── Hata Yakalama ───────────────────────────────────────────────
bot.on('polling_error', (err) => {
    console.error('[Polling Hatası]', err.message);
});

process.on('uncaughtException', (err) => {
    console.error('[Beklenmeyen Hata]', err);
});

console.log('✅ SellerFlash Telegram Botu başladı.');
console.log(`   CHAT_ID: ${CHAT_ID}`);
console.log(`   Supabase: ${SUPA_URL}`);
