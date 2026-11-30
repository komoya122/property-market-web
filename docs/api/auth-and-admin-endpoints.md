# Authentication, Watchlist & Admin API Endpoints

Dokumentasi endpoint backend untuk alur pengguna terautentikasi (`[BE 06]` & `[BE 07]`): pendaftaran (`Sign Up`), masuk (`Login` via email atau username), sesi cookie `httpOnly`, watchlist suburb pribadi, serta panel admin.

> **Keamanan:**
> - Sesi menggunakan opaque token 256-bit yang disimpan sebagai cookie `httpOnly`, `SameSite=Lax`, `Secure` (di production), dengan hash tersimpan di `app.sessions`.
> - `user_id` **selalu** diambil dari sesi terautentikasi di server — body request yang menyisipkan `userId` akan diabaikan.
> - Endpoint `/api/admin/*` hanya mengizinkan pengguna dengan `role = 'admin'` (`401` jika belum login, `403` jika bukan admin).

---

## 1. Autentikasi (`/api/auth/*`)

### `POST /api/auth/signup`
Mendaftarkan akun baru (`role` selalu diset `'user'`) dan langsung membuat sesi login.
- **Rate Limit:** 20 request / 60 detik per IP.
- **Request Body:**
  ```json
  {
    "username": "komoya_122",
    "email": "user@example.com",
    "name": "Komoya",
    "password": "StrongPassword123!"
  }
  ```
- **Responses:**
  - `201 Created` + `Set-Cookie: pm_session=...; HttpOnly; SameSite=Lax`: `{ "user": { "id", "username", "email", "name", "role": "user", "isActive": true, "createdAt" } }`
  - `400 Bad Request`: validasi Zod gagal (mis. username tidak sesuai `[a-z0-9_.]`, panjang password `< 8`).
  - `409 Conflict`: `email` atau `username` sudah terdaftar.

### `POST /api/auth/login`
Masuk menggunakan **email atau username** (`identifier`) dan password.
- **Rate Limit:** 20 request / 60 detik per IP.
- **Request Body:**
  ```json
  {
    "identifier": "komoya_122",
    "password": "StrongPassword123!"
  }
  ```
- **Responses:**
  - `200 OK` + `Set-Cookie`: `{ "user": { ... } }`
  - `401 Unauthorized`: kredensial salah (`{ "error": "Invalid credentials." }`).
  - `403 Forbidden`: akun dinonaktifkan (`is_active = false`).

### `POST /api/auth/logout`
Mencabut sesi aktif di `app.sessions` dan menghapus cookie `pm_session`.
- **Response:** `200 OK` `{ "success": true }`.

### `GET /api/auth/me`
Mengambil profil user aktif dan preferensi tampilan (`app.preferences`).
- **Responses:** `200 OK` `{ "user": {...}, "preferences": {...} }` atau `401 Unauthorized`.

### `PATCH /api/auth/preferences`
Memperbarui preferensi user yang sedang login (`defaultState`, `defaultPropertyType`, `theme`).
- **Responses:** `200 OK` `{ "preferences": {...} }` atau `400` / `401`.

---

## 2. Public Landing Preview (`/api/suburbs/:code/preview`)

Endpoint ringkas untuk halaman **Landing Page (`/`)** sebelum user login: menampilkan identitas suburb, harga median, pertumbuhan YoY, desil IRSAD, status kualitas data, dan flag `requiresAuthForFullDetails: true` tanpa mengembalikan daftar sekolah, demografi sensus lengkap, atau detail kriminalitas.
- **Method:** `GET`
- **Rate Limit:** 60 request / 60 detik per IP.
- **Query Params:** `property_type` (`houses` | `units`), `year` (`2021`–`2026`).
- **Response (`200 OK`):**
  ```json
  {
    "data": {
      "identity": {
        "salCode2021": "13156",
        "suburbName": "Parramatta",
        "stateCode": "NSW",
        "stateName": "New South Wales",
        "postcode": "2150"
      },
      "marketPreview": {
        "propertyType": "Houses",
        "medianPrice": 1185000,
        "priceChange12mPct": 5.4,
        "dataStatus": "published"
      },
      "seifaPreview": {
        "irsadDecile": 8
      },
      "dataQuality": {
        "level": "complete",
        "label": "Lengkap",
        "availableInputs": 5,
        "totalInputs": 5
      },
      "requiresAuthForFullDetails": true,
      "disclaimer": "..."
    }
  }
  ```

---

## 3. Watchlist Suburb (`/api/watchlist/*`)

Seluruh operasi di-scope otomatis ke `user_id` dari sesi aktif.
- **`GET /api/watchlist`**: Mengambil daftar suburb pantauan milik user beserta ringkasan harga Houses/Units terbaru dan desil IRSAD.
- **`POST /api/watchlist`**: Menambah suburb ke watchlist (`{ "salCode2021": "13156", "notes": "..." }`). Mengembalikan `201 Created`, `404` jika kode SAL tidak valid, atau `409` jika sudah ada.
- **`PATCH /api/watchlist/:id`**: Memperbarui `notes` item milik user (`404` jika bukan milik user).
- **`DELETE /api/watchlist/:id`**: Menghapus item watchlist milik user (`404` jika bukan milik user).

---

## 4. Admin Panel (`/api/admin/*`)

Wajib memiliki sesi aktif dengan **`role === "admin"`**.
- **`GET /api/admin/overview`**: Mengembalikan ringkasan statistik user (`totalUsers`, `activeUsers`, `adminUsers`, `activeSessions`), cakupan data per state (`publishedHouses`, `publishedUnits`, `notPublishedHouses`), dan status sistem (`latestSalesYear`, `latestMacroMonth`).
- **`GET /api/admin/users`**: Daftar akun terpaginasi dengan filter `q` (username/email/name), `role`, `page`, `limit`.
- **`PATCH /api/admin/users/:id`**: Mengubah `role` (`user` | `admin`) atau `isActive` (`boolean`). Admin tidak dapat menurunkan role atau menonaktifkan akunnya sendiri (`400 Bad Request`); perubahan langsung mencabut sesi aktif target user.
