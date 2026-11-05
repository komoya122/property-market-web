# SOP Development & Git Workflow (Panduan Cepat & Praktis)

Panduan ringkas ini dibuat agar setiap developer bisa langsung memahami aturan Git, cara membuat commit, alur Pull Request (PR), dan fungsi otomatisasi CI (**GitHub Actions**) di repositori `property-market-web`.

Dokumen ini merujuk pada standar tim di [**General Project SOP**](../General-SOP.md).

---

## ⚡ 5 Aturan Penting (Wajib Tahu)

1. **Dilarang push langsung ke `main` dan `Develop`**: Semua kode baru wajib masuk lewat **Pull Request (PR)**.
2. **Commit kecil dan sering (*Micro-commits*)**: Satu commit untuk satu perubahan logis (jangan tumpuk semua pekerjaan dalam 1 commit raksasa di akhir).
3. **Format commit terstandar**: Gunakan format `tipe(cakupan): deskripsi`.
4. **Wajib review minimal 1 rekan tim**: Pembuat PR dilarang meng-approve kodenya sendiri.
5. **CI (GitHub Actions) wajib hijau**: Jika ada tes atau build yang gagal (merah ❌), perbaiki dulu sebelum di-merge.

---

## 🌿 1. Pembagian Branch (Percabangan)

Semua developer bekerja di branch fitur masing-masing, bukan di branch utama:

| Branch | Sumber Cabang | Tujuan PR | Contoh Nama Branch |
| :--- | :--- | :--- | :--- |
| **`Develop`** | - | - | *(Pusat integrasi kode sehari-hari)* |
| **`feat/*`** | dari `Develop` | ke `Develop` | `feat/suburb-map`, `feat/db-schema` |
| **`fix/*`** | dari `Develop` | ke `Develop` | `fix/query-suburb-timeout`, `fix/navbar-mobile` |
| **`docs/*`** | dari `Develop` | ke `Develop` | `docs/migration-db`, `docs/setup-guide` |
| **`hotfix/*`** | dari `main` | ke `main` & `Develop` | `hotfix/auth-token-crash` *(khusus bug darurat production)* |

---

## ✍️ 2. Cara Menulis Pesan Commit

Gunakan rumus sederhana:
```text
tipe(opsional-cakupan): deskripsi ringkas apa yang diubah
```

### Tipe yang biasa digunakan:
- `feat`: Fitur baru *(contoh: `feat(db): add geo_suburb_polygon table`)*
- `fix`: Perbaikan bug *(contoh: `fix(suburb): fix null handling on median price`)*
- `docs`: Dokumen / README *(contoh: `docs(db): add migration guide`)*
- `chore`: Pengaturan dependensi/alat *(contoh: `chore: update pnpm dependencies`)*
- `test`: Pengujian / unit test *(contoh: `test(db): add unit test for suburb schema`)*
- `refactor`: Bersih-bersih kode tanpa ubah fungsi *(contoh: `refactor(api): clean up helper response`)*

### ❌ Contoh Kurang Baik vs ✅ Contoh Baik:
| ❌ Kurang Baik | ✅ Baik | Alasan |
| :--- | :--- | :--- |
| `git commit -m "update"` | `feat(auth): add login with google` | Jelas apa yang ditambahkan |
| `git commit -m "fix bug"` | `fix(suburb): fix calculation for sales growth` | Tahu komponen mana yang diperbaiki |
| `git commit -m "selesai semua"` | Pecah jadi 3-4 commit bertahap | Memudahkan lacak error jika terjadi masalah |

---

## 🚀 3. Alur Kerja Harian (5 Langkah Praktis)

### Langkah 1: Ambil update terbaru & buat branch baru
```bash
git checkout Develop
git pull origin Develop
git checkout -b feat/nama-fitur-kamu
```

### Langkah 2: Buat kode & lakukan micro-commits
Lakukan commit setiap kali satu tugas kecil selesai:
```bash
# Contoh 1: Buat perubahan tabel/kode
git add src/lib/db/schema.ts
git commit -m "feat(db): add suburb schema definition"

# Contoh 2: Buat pengujian atau dokumentasinya
git add docs/migration-db/README.md
git commit -m "docs(db): add seeding instructions"
```

### Langkah 3: Verifikasi di komputer lokal (Sebelum Push)
Pastikan kode lolos pemeriksaan dasar:
```bash
pnpm typecheck   # Cek apakah ada error tipe TypeScript
pnpm lint        # Cek kerapian kode
pnpm build       # Cek apakah aplikasi berhasil dibuild
```

### Langkah 4: Push branch & buat Pull Request (PR)
```bash
git push -u origin feat/nama-fitur-kamu
```
1. Buka repo di GitHub -> Klik **Compare & pull request**.
2. **PENTING**: Arahkan target branch ke **`Develop`** (bukan `main`).
3. Tulis ringkasan singkat di PR:
   - Apa yang diubah?
   - Bagaimana cara mencobanya?
   - (Opsional) Screenshot tampilan jika ada perubahan UI.

### Langkah 5: Minta Review & Merge
1. Bagikan link PR ke rekan tim.
2. Setelah disetujui (**Approved**) dan semua status CI GitHub Actions hijau (✅):
3. Pilih opsi **Squash and Merge** agar riwayat commit di `Develop` rapi dan bersih.

---

## 🤖 4. Peran GitHub Actions (CI) Secara Sederhana

[GitHub Actions](../../.github/workflows/ci.yml) adalah sistem pemeriksa otomatis yang bekerja di cloud GitHub.

Setiap kali ada yang push atau membuka PR ke `Develop`/`main`, GitHub Actions akan otomatis menguji:
1. **TypeScript (`pnpm typecheck`)**: Memastikan tidak ada tipe data yang cacat.
2. **Linter (`pnpm lint`)**: Memeriksa kerapian dan standar penulisan kode.
3. **Tests (`pnpm test`)**: Memastikan fungsi-fungsi inti berjalan normal.
4. **Build (`pnpm build`)**: Memastikan aplikasi dapat dikompilasi untuk *production* tanpa error.

### 🚨 Apa yang Dilakukan Jika CI Merah / Gagal (❌)?
- **Jika karena kesalahan kode** (misal lint/typecheck error): Perbaiki di lokal, lalu commit & push lagi.
- **Jika CI gagal atau ada kendala konfigurasi/pipeline**: Tolong segera **buat GitHub Issue** (sertakan link PR dan log error yang terjadi) supaya **tim DevOps** bisa langsung memeriksa dan memperbaikinya.

> [!WARNING]
> **Quality Gate:** PR **tidak boleh di-merge** sampai semua checklist CI kembali hijau (✅).

---

## 💡 5. Tips Sinkronisasi Kontrak API (OpenAPI)

Jika ada perubahan endpoint dari tim backend/model AI (`contracts/openapi.json`):
```bash
# 1. Generate ulang tipe TypeScript otomatis
pnpm types:generate

# 2. Simpan kontrak dan tipe barunya bersamaan
git add contracts/openapi.json src/types/model-api.d.ts
git commit -m "chore(contract): sync openapi contract types"
```

---

## 📋 Checklist Cepat Sebelum Buka PR

- [ ] Kode sudah dicoba dan tidak error di lokal (`pnpm typecheck` dan `pnpm build` lolos).
- [ ] Tidak ada kode debug tertinggal (misal `console.log` tidak perlu, data rahasia/password, atau `.env`).
- [ ] Target branch PR adalah **`Develop`**.
- [ ] Dokumentasi terkait sudah ditulis/diperbarui di folder `docs/`.
