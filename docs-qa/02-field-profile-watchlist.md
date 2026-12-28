# Tahap 3: Alur Data per Field — Module Profil, Preferensi & Watchlist (`02-field-profile-watchlist.md`)

**Proyek:** `property-market-web`
**Tanggal Analisis:** 28 Desember 2026

---

## 1. Form App Preferences (`/profile` — `AppPreferencesCard.tsx` -> `PATCH /api/auth/preferences`)

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend (`preferencesUpdateSchema`) | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Default state | Dropdown (`All Australia` \| `NSW`..`NT`) | Tidak | Pilihan tetap 9 opsi (`StateFilterDropdown.tsx:12-14`) | `enum(VALID_STATE_CODES) \| "" -> null \| null`, opsional (`auth.ts:66-72`) | `defaultState` (`""` jika `All Australia`) | `PATCH /api/auth/preferences` | `app.preferences.default_state` (`INSERT/UPDATE` via `onConflictDoUpdate`) | `/profile`, `/market` (`useDashboardState`), `/prediction` (`PricePredictionClient`) | Mengubah nilai `selectedState` default saat membuka `/market` atau `/prediction`; memicu `router.refresh()` & `PreferencesToast` | TERKONFIRMASI | `AppPreferencesCard.tsx:114-160`, `auth.ts:66-72`, `queries/auth.ts:207-246`, `useDashboardState.ts:31-38` |
| Default property type | Segmented Toggle (`houses` \| `units`) | Tidak (default `"houses"`) | Hanya 2 nilai (`houses`, `units`) | `enum(["houses", "units"])`, opsional (`auth.ts:73`) | `defaultPropertyType` | `PATCH /api/auth/preferences` | `app.preferences.default_property_type` (`INSERT/UPDATE`) | `/profile`, `/market`, `/prediction`, `/suburbs/[code]` (jika `?type=` tidak diset) | Mengubah nilai `propertyType` default di semua halaman app & warna tema aksen | TERKONFIRMASI | `AppPreferencesCard.tsx:118-160`, `auth.ts:73`, `suburbs/[code]/page.tsx:19-34` |
| Theme | Radio Cards (`light` \| `dark`) | Tidak (default `"light"`) | Hanya 2 tombol radio (`light`, `dark`) (`ThemePreviewSelector.tsx`) | `enum(["light", "dark"])`, opsional (`auth.ts:74`) | `theme` | `PATCH /api/auth/preferences` | `app.preferences.theme` (`INSERT/UPDATE`), sekaligus memperbarui `app.preferences.updated_at` | Seluruh aplikasi (`html[data-theme]`, `html.dark`, `localStorage.theme`) | Menyinkronkan atribut DOM `data-theme`, class `.dark`, dan `localStorage("theme")` langsung; di browser baru disinkronkan oleh `AuthSessionProvider` dari DB | TERKONFIRMASI | `AppPreferencesCard.tsx:38-51, 146-153`, `AuthSessionContext.tsx:32-47`, `queries/auth.ts:218-241` |

---

## 2. Module Watchlist (Backend API `/api/watchlist*` & Tampilan `/profile`)

> **Temuan Penting untuk QA:** Endpoint CRUD Watchlist (`GET`, `POST`, `PATCH`, `DELETE`) dan skema validasinya sudah lengkap di backend, tetapi di UI saat ini hanya ada **tampilan baca (`GET` via Server Component `/profile`)**. Belum ada tombol/form di UI untuk menambah (`POST`), mengedit catatan (`PATCH`), atau menghapus (`DELETE`) watchlist.

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Suburb Code | String (`5` digit) | Ya (saat `POST`) | **Tidak ada form UI** (`TIDAK DITEMUKAN`) | `string.trim().regex(/^\d{5}$/)` (`auth.ts:47-50`) + cek eksistensi di `dim_suburb` (`queries/watchlist.ts:130-138`) | `salCode2021` | `POST /api/watchlist` | `app.watchlist_suburbs.sal_code_2021` (`INSERT`, FK ke `dim_suburb.sal_code_2021` `ON DELETE RESTRICT`, unique per `(user_id, sal_code_2021)`) | `/profile` (`WatchlistCard`, link ke `/suburbs/[salCode2021]`) | Jika suburb tidak ada di `dim_suburb` -> `404`; jika sudah tersimpan -> `409` (`onConflictDoNothing`) | TERKONFIRMASI | `auth.ts:47-50`, `watchlist/route.ts:56-91`, `queries/watchlist.ts:122-159`, `WatchlistCard.tsx:71-97` |
| Notes | Text (`string \| null`) | Opsional (`POST`), Wajib key (`PATCH`) | **Tidak ada form UI** (`TIDAK DITEMUKAN`) | `string.trim().max(1000).nullable()` (`auth.ts:51-62`) | `notes` | `POST /api/watchlist`, `PATCH /api/watchlist/[id]` | `app.watchlist_suburbs.notes` (`INSERT` / `UPDATE`) | **KETIDAKSESUAIAN:** `notes` dikembalikan oleh `listUserWatchlist()`, tetapi **tidak ditampilkan** di `WatchlistCard.tsx` maupun `ProfilePageClient.tsx` | Memastikan kepemilikan via filter `WHERE id = $1 AND user_id = $2` | TERKONFIRMASI | `auth.ts:51-62`, `watchlist/[id]/route.ts:55-68`, `queries/watchlist.ts:161-178`, `ProfilePageClient` & `WatchlistCard.tsx` |
| Watchlist Item ID | Integer positif | Ya (path param) | **Tidak ada tombol hapus UI** | `coerce.number().int().positive()` (`auth.ts:64-67`) | Path param `[id]` | `PATCH /api/watchlist/[id]`, `DELETE /api/watchlist/[id]` | `app.watchlist_suburbs.id` (`UPDATE` / `DELETE`) | `/profile` (sebagai React `key` saja) | Hanya menghapus jika `user_id` cocok dengan user login; jika tidak ada -> `404` | TERKONFIRMASI | `auth.ts:64-67`, `watchlist/[id]/route.ts:28-120`, `queries/watchlist.ts:161-195` |

---

## 3. Aksi Sign Out (`/profile` — `SecuritySessionCard.tsx` -> `POST /api/auth/logout`)

| Field / Elemen | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Token Sesi (`pm_session`) | Cookie HTTP | — | Konfirmasi melalui modal dialog (`Sign out of PropMark?`) | Mengekstrak cookie `pm_session`, hash SHA-256/HMAC | Cookie `pm_session` | `POST /api/auth/logout` | `app.sessions` (`DELETE WHERE token_hash = $1`) | Semua halaman `(app)/*` | Menghapus record sesi di DB, mengosongkan cookie `pm_session` (`maxAge: 0`), lalu `window.location.assign("/")` | TERKONFIRMASI | `SecuritySessionCard.tsx:10-24, 78-133`, `logout/route.ts:15-30`, `session.ts:88-91, 198-206` |

---

## 4. Query `SELECT` Verifikasi Database (Lokal / Staging)

```sql
-- Cek preferensi tersimpan untuk user tertentu
SELECT u.username, p.default_state, p.default_property_type, p.theme, p.updated_at
FROM app.preferences p
JOIN app.users u ON u.id = p.user_id
WHERE u.username = 'admin';

-- Cek daftar watchlist suburb milik user beserta nama suburbnya
SELECT w.id, u.username, w.sal_code_2021, d.suburb_name, d.state_code, w.notes, w.created_at
FROM app.watchlist_suburbs w
JOIN app.users u ON u.id = w.user_id
JOIN dim_suburb d ON d.sal_code_2021 = w.sal_code_2021
WHERE u.username = 'admin'
ORDER BY w.created_at DESC;
```
