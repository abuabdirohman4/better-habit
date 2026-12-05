import { createClient } from "@supabase/supabase-js";

function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function parseYMD(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
}

function formatYMD(utcDate) {
    const y = utcDate.getUTCFullYear();
    const m = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
    const d = String(utcDate.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function addDays(ymd, delta) {
    const dt = parseYMD(ymd);
    dt.setUTCDate(dt.getUTCDate() + delta);
    return formatYMD(dt);
}

function dayOfWeek(ymd) {
    return parseYMD(ymd).getUTCDay(); // 0=Minggu..6=Sabtu
}

function formatTimeFromSeconds(totalSeconds) {
    const clamped = Math.max(0, Math.min(86399, Math.floor(totalSeconds)));
    const hh = String(Math.floor(clamped / 3600)).padStart(2, "0");
    const mm = String(Math.floor((clamped % 3600) / 60)).padStart(2, "0");
    const ss = String(clamped % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
}

function randomTime(rng, startHHMM, endHHMM) {
    const [sh, sm] = startHHMM.split(":").map(Number);
    const [eh, em] = endHHMM.split(":").map(Number);
    const minSec = sh * 3600 + sm * 60;
    const maxSec = eh * 3600 + em * 60;
    const sec = minSec + Math.floor(rng() * (maxSec - minSec + 1));
    return formatTimeFromSeconds(sec);
}

function pickSubset(items, count, rng) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.max(0, Math.min(copy.length, count)));
}

function maybeNote(rng, notes) {
    if (rng() < 0.1) {
        return notes[Math.floor(rng() * notes.length)];
    }
    return null;
}

const NOTES_BY_KEY = {
    subuh: [
        "Berangkat lebih awal ke masjid komplek.",
        "Saf pertama dan lanjut dzikir pagi.",
        "Cuaca dingin tapi tetap semangat berjamaah.",
    ],
    tilawah: [
        "Selesai satu juz penuh bada Maghrib.",
        "Dicicil setengah juz pagi dan setengah malam.",
        "Bacaan terasa lebih lancar hari ini.",
    ],
    olahraga: [
        "Jogging santai 30 menit keliling taman.",
        "Latihan beban ringan dan peregangan di rumah.",
        "Badan terasa jauh lebih segar setelah keringetan.",
    ],
    air: [
        "Botol minum selalu siap di meja kerja.",
        "Minum segelas penuh setiap selesai istirahat.",
        "Target hidrasi harian terjaga baik.",
    ],
    buku: [
        "Bab tentang kebiasaan kecil sangat membuka wawasan.",
        "Mencatat dua poin penting dari bacaan malam ini.",
        "Fokus baca tanpa gangguan notifikasi.",
    ],
    keuangan: [
        "Semua transaksi harian sudah tercatat rapi.",
        "Pengeluaran makan siang masih sesuai anggaran.",
        "Rekap belanja harian langsung dicatat sebelum tidur.",
    ],
    ortu: [
        "Ngobrol hangat tanya kabar kesehatan di rumah.",
        "Cerita kegiatan sepekan bersama ibu dan ayah.",
        "Senang dengar kabar keluarga sehat semua.",
    ],
    hp: [
        "Keasyikan baca utas berita sampai lewat jam tidur.",
        "Lupa taruh HP di luar kamar malam ini.",
    ],
};

const WATER_SLOTS = [
    ["06:15", "07:00"],
    ["08:30", "09:15"],
    ["10:30", "11:15"],
    ["12:15", "13:00"],
    ["14:30", "15:15"],
    ["16:30", "17:15"],
    ["18:30", "19:15"],
    ["20:15", "21:00"],
];

async function findDemoUser(supabase, email) {
    const normalized = email.toLowerCase();
    for (let page = 1; ; page++) {
        const { data, error } = await supabase.auth.admin.listUsers({
            page,
            perPage: 1000,
        });
        if (error) throw error;
        const users = data?.users ?? [];
        const match = users.find((u) => u.email?.toLowerCase() === normalized);
        if (match) return match;
        if (users.length < 1000) return null;
    }
}

async function main() {
    const requiredEnv = [
        "SUPABASE_URL",
        "SUPABASE_SERVICE_ROLE_KEY",
        "DEMO_EMAIL",
        "DEMO_PASSWORD",
    ];
    const missing = requiredEnv.filter((name) => !process.env[name]?.trim());
    if (missing.length > 0) {
        throw new Error(`Environment variable wajib belum diisi: ${missing.join(", ")}`);
    }

    const url = process.env.SUPABASE_URL.trim();
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY.trim();
    const demoEmail = process.env.DEMO_EMAIL.trim();
    const demoPassword = process.env.DEMO_PASSWORD;

    if (!demoEmail.startsWith("demo.")) {
        throw new Error('DEMO_EMAIL wajib diawali "demo." demi keamanan akun asli.');
    }

    const supabase = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });

    const existingUser = await findDemoUser(supabase, demoEmail);
    let demoId;
    if (!existingUser) {
        const { data, error } = await supabase.auth.admin.createUser({
            email: demoEmail,
            password: demoPassword,
            email_confirm: true,
            user_metadata: { full_name: "Akun Demo" },
        });
        if (error) throw error;
        demoId = data.user.id;
    } else {
        const { error } = await supabase.auth.admin.updateUserById(existingUser.id, {
            password: demoPassword,
        });
        if (error) throw error;
        demoId = existingUser.id;
    }

    // Hapus data lama milik user demo saja (completions dulu berjaga bila FK tanpa cascade, lalu habits)
    const { error: delCompErr } = await supabase
        .from("habit_completions")
        .delete()
        .eq("user_id", demoId);
    if (delCompErr) throw delCompErr;

    const { error: delHabitErr } = await supabase
        .from("habits")
        .delete()
        .eq("user_id", demoId);
    if (delHabitErr) throw delHabitErr;

    const rng = mulberry32(20260512);
    const todayStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
    }).format(new Date());
    const createdAtHabit = `${addDays(todayStr, -40)}T06:00:00+07:00`;

    // Rentang 30 hari terakhir termasuk hari ini: offset -29 .. 0
    const days = [];
    for (let offset = -29; offset <= 0; offset++) {
        const date = addDays(todayStr, offset);
        days.push({ offset, date, dow: dayOfWeek(date) });
    }

    const habitSpecs = [
        {
            key: "subuh",
            name: "Sholat Subuh berjamaah",
            description: "Menjaga sholat Subuh tepat waktu secara berjamaah setiap pagi.",
            category: "spiritual",
            frequency: "daily",
            monthly_goal: 25,
            tracking_type: "positive",
            daily_target: 1,
            target_days: null,
            target_time: null,
            deadline_time: "05:00",
            show_in_daily_sync: true,
            sort_order: 1,
        },
        {
            key: "tilawah",
            name: "Tilawah 1 juz",
            description: "Membaca Al-Qur'an minimal satu juz setiap hari dengan tartil.",
            category: "spiritual",
            frequency: "daily",
            monthly_goal: 25,
            tracking_type: "positive",
            daily_target: 1,
            target_days: null,
            target_time: null,
            deadline_time: null,
            show_in_daily_sync: false,
            sort_order: 2,
        },
        {
            key: "olahraga",
            name: "Olahraga 30 menit",
            description: "Latihan kardio atau kekuatan selama tiga puluh menit tiap Senin, Rabu, dan Jumat.",
            category: "kesehatan",
            frequency: "weekly",
            monthly_goal: 12,
            tracking_type: "positive",
            daily_target: 1,
            target_days: [1, 3, 5],
            target_time: null,
            deadline_time: null,
            show_in_daily_sync: true,
            sort_order: 3,
        },
        {
            key: "air",
            name: "Minum air 8 gelas",
            description: "Memenuhi kebutuhan hidrasi tubuh delapan gelas air putih sepanjang hari.",
            category: "kesehatan",
            frequency: "daily",
            monthly_goal: 25,
            tracking_type: "positive",
            daily_target: 8,
            target_days: null,
            target_time: null,
            deadline_time: null,
            show_in_daily_sync: false,
            sort_order: 4,
        },
        {
            key: "buku",
            name: "Baca buku 20 halaman",
            description: "Membaca buku pengembangan diri atau karier minimal dua puluh halaman malam hari.",
            category: "karir",
            frequency: "daily",
            monthly_goal: 25,
            tracking_type: "positive",
            daily_target: 1,
            target_days: null,
            target_time: "21:00",
            deadline_time: null,
            show_in_daily_sync: false,
            sort_order: 5,
        },
        {
            key: "keuangan",
            name: "Catat pengeluaran",
            description: "Mencatat seluruh transaksi harian agar arus kas bulanan selalu terkontrol.",
            category: "keuangan",
            frequency: "daily",
            monthly_goal: 25,
            tracking_type: "positive",
            daily_target: 1,
            target_days: null,
            target_time: null,
            deadline_time: null,
            show_in_daily_sync: true,
            sort_order: 6,
        },
        {
            key: "ortu",
            name: "Telepon orang tua",
            description: "Menghubungi orang tua setiap hari Minggu untuk menjaga silaturahmi keluarga.",
            category: "relasi",
            frequency: "weekly",
            monthly_goal: 4,
            tracking_type: "positive",
            daily_target: 1,
            target_days: [0],
            target_time: null,
            deadline_time: null,
            show_in_daily_sync: false,
            sort_order: 7,
        },
        {
            key: "hp",
            name: "Tidak main HP sebelum tidur",
            description: "Menghindari layar ponsel tiga puluh menit sebelum tidur demi kualitas istirahat.",
            category: "kesehatan",
            frequency: "daily",
            monthly_goal: 25,
            tracking_type: "negative",
            daily_target: 1,
            target_days: null,
            target_time: null,
            deadline_time: null,
            show_in_daily_sync: false,
            sort_order: 8,
        },
    ];

    const habitRows = habitSpecs.map(({ key: _key, ...rest }) => ({
        ...rest,
        user_id: demoId,
        is_archived: false,
        paused_from: null,
        paused_until: null,
        created_at: createdAtHabit,
    }));

    const { data: insertedHabits, error: insertHabitErr } = await supabase
        .from("habits")
        .insert(habitRows)
        .select("id,name");
    if (insertHabitErr) throw insertHabitErr;

    const idByName = new Map(insertedHabits.map((h) => [h.name, h.id]));
    const completions = [];

    const pushCompletion = (habitName, date, doneAt, notesPool) => {
        completions.push({
            habit_id: idByName.get(habitName),
            user_id: demoId,
            date,
            done_at: doneAt,
            created_at: `${date}T${doneAt}+07:00`,
            note: maybeNote(rng, notesPool),
        });
    };

    // 1. Sholat Subuh berjamaah: ~90% (27/30), 15 hari terakhir berturut-turut (-14..0, termasuk kemarin & hari ini)
    const subuhEarly = new Set(
        pickSubset(
            days.filter((d) => d.offset < -14).map((d) => d.date),
            12,
            rng
        )
    );
    for (const d of days) {
        if (d.offset >= -14 || subuhEarly.has(d.date)) {
            const doneAt = randomTime(rng, "04:35", "05:10");
            pushCompletion("Sholat Subuh berjamaah", d.date, doneAt, NOTES_BY_KEY.subuh);
        }
    }

    // 2. Tilawah 1 juz: ~75% (22/30), hari ini belum dicentang agar bisa didemokan
    const tilawahDates = new Set([
        addDays(todayStr, -1),
        ...pickSubset(
            days.filter((d) => d.offset < -1).map((d) => d.date),
            21,
            rng
        ),
    ]);
    for (const d of days) {
        if (tilawahDates.has(d.date)) {
            const doneAt = randomTime(rng, "18:25", "19:45");
            pushCompletion("Tilawah 1 juz", d.date, doneAt, NOTES_BY_KEY.tilawah);
        }
    }

    // 3. Olahraga 30 menit: weekly [1,3,5], ~85% di hari target saja, hari ini belum dicentang
    const workoutTargets = days.filter(
        (d) => d.offset < 0 && [1, 3, 5].includes(d.dow)
    );
    const workoutChosen = new Set(
        pickSubset(
            workoutTargets.map((d) => d.date),
            Math.round(workoutTargets.length * 0.85),
            rng
        )
    );
    for (const d of workoutTargets) {
        if (workoutChosen.has(d.date)) {
            const doneAt = randomTime(rng, "06:00", "07:10");
            pushCompletion("Olahraga 30 menit", d.date, doneAt, NOTES_BY_KEY.olahraga);
        }
    }

    // 4. Minum air 8 gelas: tiap hari 5-8 baris, ~80% hari penuh (24/30 hari = 8 gelas; hari ini 5 gelas)
    const pastWaterDates = days.filter((d) => d.offset < 0).map((d) => d.date);
    const fullWaterSet = new Set(pickSubset(pastWaterDates, 24, rng));
    for (const d of days) {
        let count;
        if (d.offset === 0) {
            count = 5;
        } else if (fullWaterSet.has(d.date)) {
            count = 8;
        } else {
            count = 5 + Math.floor(rng() * 3); // 5..7
        }
        for (let g = 0; g < count; g++) {
            const [startHHMM, endHHMM] = WATER_SLOTS[g];
            const doneAt = randomTime(rng, startHHMM, endHHMM);
            pushCompletion("Minum air 8 gelas", d.date, doneAt, NOTES_BY_KEY.air);
        }
    }

    // 5. Baca buku 20 halaman: ~70% (21/30), target_time 21:00, hari ini belum dicentang
    const bookDates = new Set(
        pickSubset(
            days.filter((d) => d.offset < 0).map((d) => d.date),
            21,
            rng
        )
    );
    for (const d of days) {
        if (bookDates.has(d.date)) {
            const doneAt = randomTime(rng, "20:40", "21:35");
            pushCompletion("Baca buku 20 halaman", d.date, doneAt, NOTES_BY_KEY.buku);
        }
    }

    // 6. Catat pengeluaran: ~85% (26/30), 13 hari terakhir berturut-turut (-12..0, termasuk kemarin & hari ini)
    const financeEarly = new Set(
        pickSubset(
            days.filter((d) => d.offset < -12).map((d) => d.date),
            13,
            rng
        )
    );
    for (const d of days) {
        if (d.offset >= -12 || financeEarly.has(d.date)) {
            const doneAt =
                d.offset === 0
                    ? randomTime(rng, "08:15", "09:15")
                    : randomTime(rng, "20:15", "21:45");
            pushCompletion("Catat pengeluaran", d.date, doneAt, NOTES_BY_KEY.keuangan);
        }
    }

    // 7. Telepon orang tua: weekly [0] (Minggu), ~100% di hari target
    for (const d of days) {
        if (d.dow === 0) {
            const doneAt =
                d.offset === 0
                    ? randomTime(rng, "09:00", "10:00")
                    : randomTime(rng, "19:00", "20:15");
            pushCompletion("Telepon orang tua", d.date, doneAt, NOTES_BY_KEY.ortu);
        }
    }

    // 8. Tidak main HP sebelum tidur: negative, ~15% hari kambuh (4-5 dari 30 hari), hari ini bersih
    const relapseDates = new Set(
        pickSubset(
            days.filter((d) => d.offset < -1).map((d) => d.date),
            4,
            rng
        )
    );
    for (const d of days) {
        if (relapseDates.has(d.date)) {
            const doneAt = randomTime(rng, "22:50", "23:45");
            pushCompletion("Tidak main HP sebelum tidur", d.date, doneAt, NOTES_BY_KEY.hp);
        }
    }

    const BATCH_SIZE = 500;
    for (let i = 0; i < completions.length; i += BATCH_SIZE) {
        const batch = completions.slice(i, i + BATCH_SIZE);
        const { error } = await supabase.from("habit_completions").insert(batch);
        if (error) throw error;
    }

    console.log(
        `Seed demo selesai: ${insertedHabits.length} habit, ${completions.length} centang, user ${demoId}`
    );
}

main().catch((err) => {
    let message = err instanceof Error ? err.message : err?.message || String(err);
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
        message = message.replaceAll(process.env.SUPABASE_SERVICE_ROLE_KEY, "[REDACTED]");
    }
    if (process.env.DEMO_PASSWORD) {
        message = message.replaceAll(process.env.DEMO_PASSWORD, "[REDACTED]");
    }
    console.error(message);
    process.exitCode = 1;
});
