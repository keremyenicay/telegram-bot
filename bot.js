/**
 * SellerFlash Telegram Komut Botu — v2.0 (Çoklu Mağaza)
 *
 * Her mağaza kendi TG_CMD_<marketplace_id> anahtarını okur.
 * Bot, komut gelince her iki mağazaya da yazar → hangi Chrome
 * sekmesi açıksa o çalışır. Mağaza seçerek sadece birine de yazılabilir.
 *
 * ENV VARIABLES:
 *   BOT_TOKEN  = Telegram bot token
 *   SUPA_URL   = https://dafwjdizftgjcsjbnzgs.supabase.co
 *   SUPA_KEY   = Supabase anon key
 *   CHAT_ID    = Sadece bu chat'ten komut kabul edilir
 */

const TelegramBot = require('node-telegram-bot-api');

const BOT_TOKEN = process.env.BOT_TOKEN;
const SUPA_URL  = process.env.SUPA_URL;
const SUPA_KEY  = process.env.SUPA_KEY;
const CHAT_ID   = process.env.CHAT_ID;

if (!BOT_TOKEN || !SUPA_URL || !SUPA_KEY || !CHAT_ID) {
    console.error('❌ Eksik ortam değişkeni! BOT_TOKEN, SUPA_URL, SUPA_KEY, CHAT_ID gerekli.');
    process.exit(1);
}

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// ── Mağaza Tanımları ────────────────────────────────────────────
const STORES = [
    { id: '191308', name: "GG ECOM LTD",  alias: 'gg'    },
    { id: '78524',  name: "New'ss Store",  alias: 'newss' },
];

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

function isAuthorized(msg) {
    return String(msg.chat.id) === String(CHAT_ID);
}

function storeSelector() {
    return STORES.map(s => `  • <code>${s.alias}</code> → ${s.name}`).join('\n');
}

// ── Supabase'e Komut Yaz ────────────────────────────────────────
async function writeCommand(cmd, storeId = null) {
    const targets = storeId ? STORES.filter(s => s.id === storeId) : STORES;

    const results = await Promise.allSettled(
        targets.map(store =>
            fetch(`${SUPA_URL}/rest/v1/sf_store`, {
                method: 'POST',
                headers: {
                    'apikey':        SUPA_KEY,
                    'Authorization': `Bearer ${SUPA_KEY}`,
                    'Content-Type':  'application/json',
                    'Prefer':        'resolution=merge-duplicates',
                },
                body: JSON.stringify({
                    key:        `TG_CMD_${store.id}`,
                    value:      cmd,
                    updated_at: new Date().toISOString(),
                }),
            }).then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return store;
            })
        )
    );

    return {
        succeeded: results.filter(r => r.status === 'fulfilled').map(r => r.value.name),
        failed:    results.filter(r => r.status === 'rejected').map((_, i) => targets[i]?.name || '?'),
    };
}

// ── /start & /yardim ────────────────────────────────────────────
bot.onText(/^\/(start|yardim|help)/, (msg) => {
    if (!isAuthorized(msg)) return;
    const lines = [
        '🤖 <b>SellerFlash Komut Botu</b>',
        '',
        '<b>Kullanım:</b>',
        '  <code>/komut</code>        → Her iki mağazaya gönder',
        '  <code>/komut gg</code>     → Sadece GG ECOM LTD',
        '  <code>/komut newss</code>  → Sadece New\'ss Store',
        '',
        '<b>Mağazalar:</b>',
        storeSelector(),
        '',
        '<b>Komutlar:</b>',
        ...Object.entries(COMMANDS).map(([k, v]) => `  /${k} — ${v}`),
        '',
        '⏱ Komut iletimi ~5 saniye sürer.',
        '⚠️ İlgili mağazanın Chrome sekmesi açık olmalıdır.',
    ];
    bot.sendMessage(msg.chat.id, lines.join('\n'), { parse_mode: 'HTML' });
});

// ── /magazalar ──────────────────────────────────────────────────
bot.onText(/^\/magazalar/, (msg) => {
    if (!isAuthorized(msg)) return;
    const lines = [
        '🏪 <b>Tanımlı Mağazalar</b>',
        '',
        ...STORES.map(s =>
            `• <b>${s.name}</b>\n  ID: <code>${s.id}</code> | Alias: <code>${s.alias}</code>`
        ),
        '',
        'Örnek: <code>/depotara gg</code> → sadece GG ECOM\'a gönderir.',
    ];
    bot.sendMessage(msg.chat.id, lines.join('\n'), { parse_mode: 'HTML' });
});

// ── Tüm Komutlar ────────────────────────────────────────────────
Object.keys(COMMANDS).forEach((cmd) => {
    bot.onText(new RegExp(`^\\/${cmd}(?:\\s+(\\S+))?`), async (msg, match) => {
        if (!isAuthorized(msg)) {
            bot.sendMessage(msg.chat.id, '⛔ Yetkiniz yok.');
            return;
        }

        const aliasArg    = match[1]?.toLowerCase() || null;
        const label       = COMMANDS[cmd];
        let targetStoreId = null;

        if (aliasArg) {
            const found = STORES.find(s => s.alias === aliasArg || s.id === aliasArg);
            if (!found) {
                bot.sendMessage(
                    msg.chat.id,
                    `❓ Bilinmeyen mağaza: <code>${aliasArg}</code>\n\nGeçerli aliaslar:\n${storeSelector()}`,
                    { parse_mode: 'HTML' }
                );
                return;
            }
            targetStoreId = found.id;
        }

        const targetLabel = targetStoreId
            ? STORES.find(s => s.id === targetStoreId).name
            : `Tüm mağazalar (${STORES.map(s => s.name).join(' + ')})`;

        try {
            const { succeeded, failed } = await writeCommand(cmd, targetStoreId);

            const lines = [
                `⏳ <b>${label}</b> komutu iletildi.`,
                `🏪 <b>Hedef:</b> ${targetLabel}`,
                '',
                succeeded.length ? `✅ Yazıldı: ${succeeded.join(', ')}` : '',
                failed.length    ? `❌ Yazılamadı: ${failed.join(', ')}` : '',
                '',
                '⏱ Eklenti ~5 saniye içinde çalıştıracak.',
            ].filter(l => l !== '');

            bot.sendMessage(msg.chat.id, lines.join('\n'), { parse_mode: 'HTML' });

        } catch (err) {
            console.error(`[${cmd}] Hata:`, err.message);
            bot.sendMessage(msg.chat.id, `❌ Hata: ${err.message}`, { parse_mode: 'HTML' });
        }
    });
});

// ── Bilinmeyen Komutlar ─────────────────────────────────────────
bot.on('message', (msg) => {
    if (!isAuthorized(msg)) return;
    if (!msg.text?.startsWith('/')) return;
    const known = ['start','yardim','help','magazalar',...Object.keys(COMMANDS)];
    const sent  = msg.text.split(/\s+/)[0].slice(1).replace(/@\w+$/, '');
    if (!known.includes(sent)) {
        bot.sendMessage(msg.chat.id,
            `❓ Bilinmeyen komut: <code>${msg.text}</code>\n/yardim yazarak listeye bakın.`,
            { parse_mode: 'HTML' });
    }
});

bot.on('polling_error', err => console.error('[Polling]', err.message));
process.on('uncaughtException', err => console.error('[Hata]', err));

console.log('✅ SellerFlash Telegram Botu v2.0 başladı.');
console.log(`   Mağazalar: ${STORES.map(s => `${s.name} (${s.id})`).join(' | ')}`);
