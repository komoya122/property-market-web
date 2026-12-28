# Tahap 3: Alur Data per Field — Module Administrasi (`02-field-admin.md`)

**Proyek:** `property-market-web`
**Tanggal Analisis:** 28 Desember 2026
**Status UI:** **TIDAK DITEMUKAN** halaman UI Admin aktif (`src/app/(admin)/admin/.gitkeep` masih kosong). Seluruh modul ini saat ini hanya tersedia sebagai API backend yang dijaga `requireAdmin()` (`role === "admin"`).

---

## 1. Daftar Pengguna Admin (`GET /api/admin/users`)

| Field / Param | Tipe | Wajib? | Validasi frontend | Validasi backend (`adminUsersQuerySchema`) | Nama di query | Endpoint API | Tabel.kolom database (dibaca) | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Search query | String | Tidak | Tidak ada UI | `string.trim().max(100)`, string kosong -> `undefined` (`auth.ts:78-83`) | `q` | `GET /api/admin/users` | `app.users.username`, `app.users.email`, `app.users.name` (`ILIKE %q%`) | Belum ada UI | Membutuhkan role `admin` (`403` untuk `user` biasa, `401` jika belum login) | TERKONFIRMASI | `auth.ts:78-83`, `admin/users/route.ts:17-34`, `queries/admin.ts:127-169` |
| Role filter | Enum (`user` \| `admin`) | Tidak | Tidak ada UI | `enum(["user", "admin"])` (`auth.ts:84`) | `role` | `GET /api/admin/users` | `app.users.role` | Belum ada UI | Menyaring daftar user berdasarkan role | TERKONFIRMASI | `auth.ts:84`, `queries/admin.ts:138-140` |
| Pagination (`page`, `limit`) | Integer | Tidak (default `1`, `25`) | Tidak ada UI | `page >= 1`, `limit 1..100` (`auth.ts:85-86`) | `page`, `limit` | `GET /api/admin/users` | `app.users.*` (`LIMIT` / `OFFSET`) | Belum ada UI | Menghitung `totalPages` dari `count(*)` | TERKONFIRMASI | `auth.ts:85-86`, `queries/admin.ts:145-189` |

---

## 2. Ubah Role / Status Aktif User (`PATCH /api/admin/users/[id]`)

| Field / Param | Tipe | Wajib? | Validasi frontend | Validasi backend (`adminUserPatchSchema`) | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| User ID (`[id]`) | UUID | Ya (path param) | Tidak ada UI | `string.trim().uuid()` (`auth.ts:89-92`) | Path param `[id]` | `PATCH /api/admin/users/[id]` | `app.users.id` (`WHERE`) | Belum ada UI | Jika target adalah ID admin yang sedang login dan `role === "user"` atau `isActive === false` -> ditolak `400` (*self lockout forbidden*). Jika ID tidak ada -> `404`. | TERKONFIRMASI | `auth.ts:89-92`, `admin/users/[id]/route.ts:26-66`, `queries/admin.ts:206-218` |
| Role | Enum (`user` \| `admin`) | Minimal salah satu (`role` atau `isActive`) | Tidak ada UI | `enum(["user", "admin"])` (`auth.ts:94-103`) | `role` | `PATCH /api/admin/users/[id]` | `app.users.role`, `app.users.updated_at` (`UPDATE`) | Belum ada UI | **Efek samping kritis:** Otomatis memanggil `revokeAllUserSessions(targetUserId)` sehingga **menghapus semua baris sesi user target di `app.sessions`** (memaksa login ulang) | TERKONFIRMASI | `auth.ts:94-103`, `queries/admin.ts:229-247` |
| Active status | Boolean | Minimal salah satu (`role` atau `isActive`) | Tidak ada UI | `boolean` (`auth.ts:94-103`) | `isActive` | `PATCH /api/admin/users/[id]` | `app.users.is_active`, `app.users.updated_at` (`UPDATE`) | Belum ada UI (`LoginForm` menangani respons `403` akun nonaktif) | Jika `isActive === false`: menghapus semua baris user di `app.sessions`; percobaan login berikutnya akan ditolak `403` | TERKONFIRMASI | `auth.ts:94-103`, `queries/admin.ts:229-247`, `login/route.ts:61-66`, `LoginForm.tsx:92-95` |

---

## 3. Query `SELECT` Verifikasi Database (Lokal / Staging)

```sql
-- Verifikasi daftar user dan jumlah sesi aktif per user (tanpa password_hash / token_hash)
SELECT u.id, u.username, u.email, u.role, u.is_active, u.updated_at,
       COUNT(s.id) FILTER (WHERE s.expires_at > NOW()) AS active_sessions
FROM app.users u
LEFT JOIN app.sessions s ON s.user_id = u.id
GROUP BY u.id
ORDER BY u.created_at DESC;
```
