# SellerFlash Telegram Komut Botu — Kurulum Kılavuzu

## Genel Bakış

```
Telegram (siz)
    │  /depotara
    ▼
Bot Sunucusu (Railway)
    │  Supabase'e yazar: { key: "TG_CMD", value: "depotara" }
    ▼
Supabase (sf_store tablosu)
    │  Her 5 sn polling
    ▼
Tarayıcı Eklentisi
    │  btn-scan.click()
    ▼
SellerFlash Panel → Depo tarama başlar
```

---

## ADIM 1 — Telegram Botu Oluşturun

1. Telegram'da **@BotFather**'ı açın
2. `/newbot` yazın
3. Bot adı girin (ör: `SellerFlash Bot`)
4. Kullanıcı adı girin (ör: `sellerflash_kerem_bot`)
5. Gelen **token**'ı kopyalayın → `BOT_TOKEN` olarak kullanacaksınız

---

## ADIM 2 — Chat ID'nizi Öğrenin

1. Oluşturduğunuz bota bir mesaj gönderin (ör: `merhaba`)
2. Tarayıcıda şu URL'yi açın:
   ```
   https://api.telegram.org/bot<BOT_TOKEN>/getUpdates
   ```
3. JSON çıktısında `"chat":{"id":XXXXXXX}` kısmını bulun
4. Bu sayı sizin **CHAT_ID**'niz

---

## ADIM 3 — Railway'e Deploy Edin (Ücretsiz)

### 3a. GitHub'a Yükleyin (veya direkt Railway CLI)

1. [railway.app](https://railway.app) adresine gidin
2. **GitHub ile giriş yapın**
3. **New Project** → **Deploy from GitHub repo**
4. Bu klasörü (`telegram-bot/`) bir GitHub reposuna yükleyin ve seçin

**Alternatif — Railway CLI:**
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

### 3b. Ortam Değişkenlerini Ayarlayın

Railway dashboard → Variables sekmesine şunları girin:

| Değişken  | Değer |
|-----------|-------|
| `BOT_TOKEN` | BotFather'dan aldığınız token |
| `SUPA_URL`  | `https://dafwjdizftgjcsjbnzgs.supabase.co` |
| `SUPA_KEY`  | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ...` (eklentideki CLOUD.APIKEY) |
| `CHAT_ID`   | Telegram chat ID'niz |

### 3c. Deploy Edin

Variables girildikten sonra Railway otomatik deploy eder.
Logs sekmesinde `✅ SellerFlash Telegram Botu başladı.` mesajını görün.

---

## ADIM 4 — Render'a Deploy Edin (Ücretsiz Alternatif)

1. [render.com](https://render.com) → **New Web Service**
2. GitHub reposunu bağlayın
3. **Build Command:** `npm install`
4. **Start Command:** `node bot.js`
5. Environment Variables'a yukarıdaki değerleri girin
6. Deploy edin

> ⚠️ Render ücretsiz planında servis 15 dk pasiflikte uyur.
> Railway tercih edilir (her zaman açık).

---

## ADIM 5 — Eklentiyi Güncelleyin

Tampermonkey'de eski eklentiyi kaldırıp `SellerFlash_V19.9.0-TGControl.user.js` dosyasını yükleyin.

---

## Kullanım

Telegram'da botunuza şu komutları gönderin:

| Komut | İşlev |
|-------|-------|
| `/depotara` | Tüm depoları tarar |
| `/amazontara` | Amazon durumlarını günceller |
| `/sfkargo` | Kargo bilgilerini SF'ye girer |
| `/kargosorgula` | Kargo şirketlerini sorgular |
| `/teslim` | Teslim edilenleri günceller |
| `/shippinglotsara` | Shippinglot siparişlerini tarar |
| `/linkyoktara` | Link hatalarını yeniden dener |
| `/idyoktara` | ID bulunamayan siparişleri dener |
| `/feedback` | Müşterilere feedback maili gönderir |
| `/baslatotomasyon` | Otomasyonu başlatır |
| `/durdur` | Otomasyonu durdurur |
| `/durum` | Anlık sipariş istatistiklerini gönderir |
| `/yardim` | Komut listesini gösterir |

---

## Güvenlik

- Bot yalnızca `CHAT_ID` ile eşleşen kullanıcıdan komut kabul eder
- Farklı bir chat'ten komut gelirse `⛔ Yetkiniz yok.` yanıtı döner
- Supabase anahtarı sadece `sf_store` tablosuna erişim sağlar

---

## Sorun Giderme

**Bot cevap vermiyor:**
- Railway/Render logs'unu kontrol edin
- `BOT_TOKEN` doğru mu?

**Komut eklentiye ulaşmıyor:**
- SellerFlash paneli açık mı? (panel.sellerflash.com)
- Ayarlar sekmesindeki `TG Komut` göstergesi yeşil mi?
- Supabase bağlantısı var mı?

**"Yetkiniz yok" hatası:**
- `CHAT_ID` değişkenini Railway'de kontrol edin
- `/getUpdates` ile doğru ID'yi aldığınızdan emin olun
