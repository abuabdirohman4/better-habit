// Google Fonts kadang memberi alamat tanpa akhiran dan next build berhenti (app-xpi3v).
// Hapus skrip ini dan "prebuild" setelah naik ke Next yang memuat vercel/next.js#100158.
const fs = require('fs')

const file = require.resolve('next/dist/compiled/@next/font/dist/google/loader.js')
const before = '/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1]'
const after = '(/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl) || [, "woff2"])[1]'

const src = fs.readFileSync(file, 'utf8')
if (src.includes(after)) {
  console.log('next/font: sudah ditambal')
} else if (src.split(before).length === 2) {
  fs.writeFileSync(file, src.replace(before, () => after))
  console.log('next/font: ditambal')
} else {
  console.error(`next/font: baris yang ditambal tidak ditemukan di ${file}. Versi Next berubah? Cek apakah skrip ini masih perlu.`)
  process.exit(1)
}
