# Tahap 3: Alur Data per Field — Module Autentikasi & Publik (`02-field-auth.md`)

**Proyek:** `property-market-web`
**Tanggal Analisis:** 28 Desember 2026

---

## 1. Form Login (`/login` — `LoginForm.tsx` -> `POST /api/auth/login`)

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Email or username | Text (`text`) | Ya | Tidak kosong setelah `trim()`, max 255 char (`LoginForm.tsx:48-53`) | `string.trim().toLowerCase()`, min 1, max 255 (`auth.ts:35-40`) | `identifier` | `POST /api/auth/login` | Dibaca dari `app.users.email` atau `app.users.username` (`auth.ts:62`); tidak disimpan langsung, dipakai untuk `INSERT app.sessions` | Header/Sidebar/Profile (`username`, `email`, `name`) | Memicu per-key rate limit `login-id:<identifier>` (10 req/60s). Cek `app.users.is_active === true`; jika sukses: `INSERT` ke `app.sessions` + set cookie `pm_session` (`HttpOnly`, `7 hari`) | TERKONFIRMASI | `LoginForm.tsx:46-75`, `login/route.ts:38-89`, `queries/auth.ts:44-67`, `session.ts:68-86` |
| Password | Password (`password` / `text` toggle) | Ya | Tidak kosong, max 128 char (`LoginForm.tsx:55-59`) | `string`, min 1, max 128 (`auth.ts:41-44`) | `password` | `POST /api/auth/login` | Diverifikasi dengan `app.users.password_hash` via `scrypt` (`timingSafeEqual`) | Tidak pernah ditampilkan kembali | Jika salah -> HTTP `401` (`Invalid credentials.`) | TERKONFIRMASI | `LoginForm.tsx:55-75`, `login/route.ts:51-59`, `password.ts:31-53` |
| Remember me | Checkbox (`boolean`) | Tidak | Tidak ada (`useState(false)`) | **TIDAK ADA** | *Tidak dikirim ke payload* | *Tidak dikirim* | *Tidak disimpan* | Hanya UI checkbox di `/login` | **KETIDAKSESUAIAN:** Tidak mempengaruhi durasi sesi; cookie `pm_session` selalu berlaku `7 hari` (`SESSION_TTL_MS`) | TERKONFIRMASI | `LoginForm.tsx:24, 69-74, 224-232`, `session.ts:9, 73` |
| *(Konteks HTTP otomatis)* | Header / Network | — | Otomatis oleh browser | `slice(0, 255)` / `slice(0, 45)` | Header `user-agent`, `x-forwarded-for` / `x-real-ip` | `POST /api/auth/login` | `app.sessions.user_agent`, `app.sessions.ip_address` | Audit sesi di DB | Disimpan saat `createSession()` | TERKONFIRMASI | `login/route.ts:69-73`, `session.ts:75-81` |

---

## 2. Form Register (`/register` — `RegisterForm.tsx` -> `POST /api/auth/signup`)

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Full name | Text (`text`) | Ya | `trim()` min 1, max 100 char (`RegisterForm.tsx:86-92`) | `string.trim()`, min 1, max 100 (`auth.ts:24-28`) | `name` | `POST /api/auth/signup` | `app.users.name` (`INSERT`) | `/profile` (`AccountInfoCard`), `Sidebar` context | Disimpan di transaksi `createUserAccount()` | TERKONFIRMASI | `RegisterForm.tsx:86-126`, `auth.ts:24-28`, `queries/auth.ts:127-166` |
| Username | Text (`text`) | Ya | `trim()` panjang 3–50, regex `/^[a-z0-9_.]+$/` **sebelum** lowercase (`RegisterForm.tsx:94-99`); dikirim `.trim().toLowerCase()` | `string.trim().toLowerCase()`, min 3, max 50, regex `/^[a-z0-9_.]+$/` (`auth.ts:8-17`) | `username` | `POST /api/auth/signup` | `app.users.username` (`INSERT`, unique) | `/profile` (`@username`), `Sidebar` (nama & inisial) | **KETIDAKSESUAIAN:** Huruf besar ditolak validasi regex di UI (`RegisterForm.tsx:96`), padahal backend otomatis `.toLowerCase()`. Cek unik via `checkUserConflict()` -> `409` jika duplikat | TERKONFIRMASI | `RegisterForm.tsx:94-127`, `auth.ts:8-17`, `signup/route.ts:39-55` |
| Email | Email (`email`) | Ya | Regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` & max 255 (`RegisterForm.tsx:76, 101-103`) | `string.trim().toLowerCase().email()`, max 255 (`auth.ts:18-23`) | `email` | `POST /api/auth/signup` | `app.users.email` (`INSERT`, unique) | `/profile` (`AccountInfoCard`) | Cek unik via `checkUserConflict()` -> `409` jika duplikat | TERKONFIRMASI | `RegisterForm.tsx:76-128`, `auth.ts:18-23`, `signup/route.ts:39-49` |
| Password | Password (`password` / `text`) | Ya | Min 8, max 128 (`RegisterForm.tsx:78-79, 105-107`) | `string`, min 8, max 128 (`auth.ts:29-32`) | `password` | `POST /api/auth/signup` | `app.users.password_hash` (disimpan sebagai `scrypt:<salt>:<hash>`) | Tidak pernah ditampilkan | Di-hash via `hashPassword()` sebelum `INSERT`; transaksi `createUserAccount()` otomatis membuat 1 baris default di `app.preferences` + 1 baris di `app.sessions` + cookie `pm_session` | TERKONFIRMASI | `RegisterForm.tsx:105-130`, `signup/route.ts:57-83`, `queries/auth.ts:154-166`, `password.ts:21-25` |
| Confirm password | Password (`password` / `text`) | Ya | Wajib isi & harus sama dengan `password` (`RegisterForm.tsx:109-111`) | **TIDAK ADA** | *Tidak dikirim ke payload* | *Tidak dikirim* | *Tidak disimpan* | Hanya di form `/register` | Hanya pengaman klien sebelum submit | TERKONFIRMASI | `RegisterForm.tsx:109-131` |

---

## 3. Form Pencarian Landing Page (`/` — `LandingHero.tsx`)

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di query / URL | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Search suburb, postcode or state | Text (`text`) | Tidak | Bebas; memanggil autocomplete jika `trim()` tidak kosong (`LandingHero.tsx:66-76`) | `q` trimmed max 100 (`market-explorer.ts:271-274`) | `q` (ke API autocomplete & query `?q=` ke `/market`) | `GET /api/suburbs/autocomplete` | Dibaca dari `dim_suburb.suburb_name`, `dim_suburb.postcode`, `dim_suburb.state_code` | Membuka `/market?type=...&q=...` (atau `/login?next=...` jika belum login) | Jika saran diklik, ikut mengirim `?sal=` & `?state=` ke `/market` | TERKONFIRMASI | `LandingHero.tsx:73-138`, `autocomplete/route.ts:16-39` |
| Property type selector | Dropdown (`houses` \| `units`) | Ya (default `houses`) | Pilihan tetap `houses` atau `units` | Tidak dikirim ke `/api/suburbs/autocomplete`; divalidasi di `/market` | `?type=` pada URL `/market` | — | — | Menentukan mode awal `Houses`/`Units` di `/market` | Mengisi parameter `?type=` saat redirect | TERKONFIRMASI | `LandingHero.tsx:52, 118-138` |

---

## 4. Query `SELECT` Verifikasi Database (Lokal / Staging)

```sql
-- Verifikasi akun & preferensi default yang otomatis dibuat saat Register (tanpa kolom password_hash)
SELECT u.id, u.username, u.email, u.name, u.role, u.is_active, u.created_at,
       p.default_state, p.default_property_type, p.theme
FROM app.users u
LEFT JOIN app.preferences p ON p.user_id = u.id
WHERE u.username = 'username_qa_test';

-- Verifikasi sesi login aktif (tanpa token_hash)
SELECT s.id, s.user_id, s.user_agent, s.ip_address, s.expires_at, s.created_at
FROM app.sessions s
JOIN app.users u ON u.id = s.user_id
WHERE u.username = 'username_qa_test'
ORDER BY s.created_at DESC;
```
