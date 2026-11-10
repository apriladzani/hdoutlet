<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/ba2ebd00-4002-493c-9677-d657468392de

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## API Documentation (Swagger)

Setelah server berjalan (`npm run dev`), buka:

- **Swagger UI:** http://localhost:3000/api-docs
- **OpenAPI JSON:** http://localhost:3000/api-docs.json

Spesifikasi OpenAPI ada di `src/server/swagger.ts`. Jika menambah/mengubah endpoint di `server.ts`, perbarui juga file tersebut.

## API Key (akses untuk aplikasi/user eksternal)

Semua endpoint `/api/*` (kecuali `/api/health`) mewajibkan API key untuk client eksternal.
Aplikasi web ini sendiri tetap berjalan tanpa key.

**1. Admin membuat key** (pakai PIN admin):

```bash
curl -X POST http://localhost:3000/api/api-keys \
  -H "X-Admin-Pin: <PIN_ADMIN>" -H "Content-Type: application/json" \
  -d '{"name": "Integrasi Dashboard", "scope": "read"}'
```

`scope`: `read` (hanya GET) atau `write` (GET/POST/PUT/DELETE). Field `api_key` di response
**hanya ditampilkan sekali** — key disimpan dalam bentuk hash di tabel `api_keys`.

**2. User memakai key:**

```bash
curl http://localhost:3000/api/reports?filter=today -H "X-API-Key: hdfc_xxx"
# atau: -H "Authorization: Bearer hdfc_xxx"
"X-API-Key: hdfc_gJecKEvmIiAaznLuzSECtW-ACnphXqx81HDaUqZBcAw"
```

**3. Kelola key:** `GET /api/api-keys` (daftar) dan `DELETE /api/api-keys/{id}` (cabut), keduanya dengan header `X-Admin-Pin`.

Key tidak bisa dipakai untuk mengelola API key atau mengubah PIN, dan `admin_pin` tidak ikut dikirim di `GET /api/settings`.

