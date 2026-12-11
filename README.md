# Namoz-vaqti

**Namoz Vaqtlari** — Namangan shahri uchun kunlik rasmiy namoz vaqtlarini ko‘rsatuvchi tezkor, minimal va ishonchli PWA veb-ilova.

## Asosiy imkoniyatlar
- **Rasmiy ma'lumotlar:** O‘zbekiston musulmonlari idorasi / Din ishlari bo‘yicha qo‘mita taqvimiga asoslangan (`namoz-vaqti.uz`, Hanafiy mazhabi).
- **Zaxira va kesh:** Node.js backend oylik taqvimni keshlaydi; asosiy manba ishlamasa AlAdhan API (Hanafiy) zaxira sifatida ishlatiladi va oflayn holatda oxirgi yuklangan jadval o‘z sanasi bilan ko‘rsatiladi.
- **Jonli hisoblagich:** `Asia/Tashkent` (UTC+5) bo‘yicha jonli soat, keyingi namozgacha qolgan vaqt (`HH:MM:SS`) va sana o‘zgarganda avtomatik yangilanish.
- **PWA:** Oflayn ishlash (Service Worker), o‘rnatish tugmasi (`beforeinstallprompt`) va mobil/desktop moslashuv.

## Ishga tushirish
```bash
npm install
npm run build
npm start
```
Development rejim:
```bash
npm run dev
```
