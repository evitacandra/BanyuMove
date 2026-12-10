// Data Koridor dan Halte
const dataKoridor = [
    { kode: "K1", jalur: "Pasar Pon – Ajibarang", halte: ["Terminal Pasar Pon", "Halte Pangsar Sudirman", "Halte Ponpes Ainul Yaqin", "Halte SMPN 4 Purwokerto", "Terminal Karanglo Cilongok", "Terminal Ajibarang"] },
    { kode: "K2", jalur: "Notog – Baturaden", halte: ["Terminal Notog", "Halte SMK Arya Satya", "Halte Desa Patikraja", "Halte SMA N Patikraja", "Halte MTs Ma'arif 1", "Halte Kertayasa", "Halte Lapangan Sidabowa", "Halte Balai Benih Ikan", "Halte Gedung Ringin", "Terminal Baturaden"] },
    { kode: "K3A", jalur: "Bulupitu – Kebondalem (Via UMP)", halte: ["Terminal Bulupitu", "Halte UMP", "Terminal Kebondalem"] },
    { kode: "K3B", jalur: "Bulupitu – Kebondalem (Via Dipati Mersi)", halte: ["Terminal Bulupitu", "Halte Suwatyo", "Halte Berkoh", "Terminal Kebondalem"] },
    { kode: "K4", jalur: "Bulupitu – Kejawar RSUD Banyumas", halte: ["Terminal Bulupitu", "Halte Pekaja", "Terminal Kejawar RSUD Banyumas"] }
];

// Mengumpulkan daftar semua halte tanpa duplikat
const semuaHalte = [];
for (let i = 0; i < dataKoridor.length; i++) {
    let daftar = dataKoridor[i].halte;
    for (let j = 0; j < daftar.length; j++) {
        if (!semuaHalte.includes(daftar[j])) {
            semuaHalte.push(daftar[j]);
        }
    }
}

// Fungsi mengecek apakah rute 1 koridor (langsung) atau beda koridor (transit)
function cekDetailRute(asal, tujuan) {
    if (asal === "" || tujuan === "" || asal === tujuan) {
        return { info: "-", isTransit: false, valid: false, jalurHalte: [] };
    }

    // Cek apakah asal & tujuan berada di koridor yang sama
    for (let i = 0; i < dataKoridor.length; i++) {
        let k = dataKoridor[i];
        if (k.halte.includes(asal) && k.halte.includes(tujuan)) {
            let posisiAsal = k.halte.indexOf(asal);
            let posisiTujuan = k.halte.indexOf(tujuan);
            let urutanHalte = [];

            if (posisiAsal < posisiTujuan) {
                urutanHalte = k.halte.slice(posisiAsal, posisiTujuan + 1);
            } else {
                urutanHalte = k.halte.slice(posisiTujuan, posisiAsal + 1).reverse();
            }

            return {
                info: k.kode + " (" + k.jalur + ")",
                isTransit: false,
                valid: true,
                jalurHalte: urutanHalte
            };
        }
    }

    // Jika berbeda koridor, cari koridor masing-masing untuk rute transit
    let koridorAsal = "";
    let koridorTujuan = "";
    for (let i = 0; i < dataKoridor.length; i++) {
        if (dataKoridor[i].halte.includes(asal)) koridorAsal = dataKoridor[i].kode;
        if (dataKoridor[i].halte.includes(tujuan)) koridorTujuan = dataKoridor[i].kode;
    }

    let titikTransit = "Halte Pangsar Sudirman (Pusat Kota)";
    if (koridorAsal.startsWith("K3") || koridorAsal === "K4") {
        titikTransit = "Terminal Bulupitu";
    }

    return {
        info: "Transit: Naik " + koridorAsal + " → Pindah ke " + koridorTujuan,
        isTransit: true,
        valid: true,
        jalurHalte: [asal, titikTransit + " (Transit Koridor " + koridorTujuan + ")", tujuan]
    };
}

// Cari Rute
const formRute = document.getElementById("form-rute");

if (formRute) {
    const asalEl = document.getElementById("asal");
    const tujuanEl = document.getElementById("tujuan");
    const hasilEl = document.getElementById("hasil-rute");
    const favEl = document.getElementById("daftar-favorit");
    const riwayatEl = document.getElementById("daftar-riwayat");

    // Masukkan semua halte ke dalam dropdown
    for (let i = 0; i < semuaHalte.length; i++) {
        asalEl.add(new Option(semuaHalte[i], semuaHalte[i]));
        tujuanEl.add(new Option(semuaHalte[i], semuaHalte[i]));
    }

    let favorit = JSON.parse(localStorage.getItem("bm_favorit")) || [];
    let riwayat = JSON.parse(localStorage.getItem("bm_riwayat")) || [];

    function cariRute(asal, tujuan, simpanKeRiwayat) {
        if (asal === "" || tujuan === "") {
            hasilEl.innerHTML = `<p class="text-amber-700 font-medium">Pilih halte keberangkatan dan tujuan terlebih dahulu.</p>`;
            return;
        }
        if (asal === tujuan) {
            hasilEl.innerHTML = `<p class="text-red-600 font-medium">Halte keberangkatan dan tujuan tidak boleh sama.</p>`;
            return;
        }

        const rute = cekDetailRute(asal, tujuan);
        const tarifUmum = rute.isTransit ? "Rp7.800 (2x naik)" : "Rp3.900";
        const tarifPelajar = rute.isTransit ? "Rp4.000 (2x naik)" : "Rp2.000";

        // Simpan ke riwayat pencarian (maksimal 5 terakhir)
        if (simpanKeRiwayat) {
            riwayat = riwayat.filter(item => item.asal !== asal || item.tujuan !== tujuan);
            riwayat.unshift({ asal: asal, tujuan: tujuan, info: rute.info });
            if (riwayat.length > 5) riwayat.pop();
            localStorage.setItem("bm_riwayat", JSON.stringify(riwayat));
            tampilkanRiwayat();
        }

        // Susun daftar HTML untuk alur halte yang dilewati
        let daftarAlurHTML = "";
        for (let i = 0; i < rute.jalurHalte.length; i++) {
            let namaHalte = rute.jalurHalte[i];
            let keterangan = "Melewati";
            let warnaTitik = "bg-slate-400";

            if (i === 0) {
                keterangan = "Keberangkatan";
                warnaTitik = "bg-blue-700 ring-4 ring-blue-200";
            } else if (i === rute.jalurHalte.length - 1) {
                keterangan = "Tujuan Akhir";
                warnaTitik = "bg-amber-400 ring-4 ring-amber-200";
            }

            daftarAlurHTML += `
                <li class="relative pl-6 pb-3 border-l-2 border-blue-200">
                    <span class="w-3 h-3 rounded-full ${warnaTitik} absolute -left-[7px] top-1"></span>
                    <div class="flex justify-between gap-2">
                        <span class="text-xs sm:text-sm font-medium text-blue-950">${namaHalte}</span>
                        <span class="text-[11px] text-slate-500">${keterangan}</span>
                    </div>
                </li>
            `;
        }

        const sudahFavorit = favorit.some(item => item.asal === asal && item.tujuan === tujuan);
        const linkPesan = "pemesanan.html?asal=" + encodeURIComponent(asal) + "&tujuan=" + encodeURIComponent(tujuan);

        hasilEl.innerHTML = `
            <div class="p-5 rounded-2xl bg-blue-50 border border-blue-200 space-y-4">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="space-y-1">
                        <span class="text-xs font-bold uppercase text-blue-700">${rute.isTransit ? "Rute Transit" : "Rute Langsung"}</span>
                        <p class="font-bold text-blue-950 text-base">${asal} &rarr; ${tujuan}</p>
                        <p class="text-xs sm:text-sm text-slate-700"><b>Koridor:</b> ${rute.info}</p>
                        <p class="text-xs text-blue-900 font-medium">Estimasi Tarif: <b>Umum ${tarifUmum}</b> &bull; <b>Pelajar/Lansia ${tarifPelajar}</b></p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" id="btn-fav" class="px-4 py-2 rounded-full text-xs font-semibold border bg-white border-slate-300">
                            ${sudahFavorit ? "★ Tersimpan di Favorit" : "☆ Simpan Favorit"}
                        </button>
                        <a href="${linkPesan}" class="px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-blue-950 text-xs font-bold">
                            Pesan Tiket &rarr;
                        </a>
                    </div>
                </div>
                <div class="p-4 rounded-2xl bg-white border border-blue-100">
                    <p class="text-xs font-bold uppercase text-blue-950 mb-3">Alur Perjalanan (${rute.jalurHalte.length} Titik Halte)</p>
                    <ul class="ml-2">${daftarAlurHTML}</ul>
                </div>
            </div>
        `;

        // Tombol simpan / hapus favorit
        document.getElementById("btn-fav").onclick = function () {
            if (sudahFavorit) {
                favorit = favorit.filter(item => item.asal !== asal || item.tujuan !== tujuan);
            } else {
                favorit.unshift({ asal: asal, tujuan: tujuan, info: rute.info });
            }
            localStorage.setItem("bm_favorit", JSON.stringify(favorit));
            tampilkanFavorit();
            cariRute(asal, tujuan, false);
        };
    }

    function tampilkanFavorit() {
        if (favorit.length === 0) {
            favEl.innerHTML = `<p class="text-xs text-slate-400 italic py-3 text-center">Belum ada rute favorit.</p>`;
            return;
        }
        let html = "";
        for (let i = 0; i < favorit.length; i++) {
            html += `
                <div class="p-3 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-center justify-between gap-2">
                    <button type="button" onclick="pilihRuteCepat('${favorit[i].asal}', '${favorit[i].tujuan}')" class="text-left flex-1">
                        <p class="font-semibold text-blue-950 text-xs">${favorit[i].asal} &rarr; ${favorit[i].tujuan}</p>
                        <span class="text-[11px] text-blue-700">${favorit[i].info}</span>
                    </button>
                    <button type="button" onclick="hapusFavorit(${i})" class="text-slate-400 hover:text-red-500 px-2">&times;</button>
                </div>`;
        }
        favEl.innerHTML = html;
    }

    function tampilkanRiwayat() {
        if (riwayat.length === 0) {
            riwayatEl.innerHTML = `<p class="text-xs text-slate-400 italic py-3 text-center">Belum ada riwayat pencarian.</p>`;
            return;
        }
        let html = "";
        for (let i = 0; i < riwayat.length; i++) {
            html += `
                <button type="button" onclick="pilihRuteCepat('${riwayat[i].asal}', '${riwayat[i].tujuan}')" class="w-full p-3 rounded-2xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 text-left">
                    <p class="font-medium text-slate-800 text-xs">${riwayat[i].asal} &rarr; ${riwayat[i].tujuan}</p>
                    <span class="text-[11px] text-slate-500">${riwayat[i].info}</span>
                </button>`;
        }
        riwayatEl.innerHTML = html;
    }

    // Fungsi bantuan saat item favorit/riwayat diklik
    window.pilihRuteCepat = function (asal, tujuan) {
        asalEl.value = asal;
        tujuanEl.value = tujuan;
        cariRute(asal, tujuan, false);
    };

    window.hapusFavorit = function (index) {
        favorit.splice(index, 1);
        localStorage.setItem("bm_favorit", JSON.stringify(favorit));
        tampilkanFavorit();
    };

    formRute.onsubmit = function (e) {
        e.preventDefault();
        cariRute(asalEl.value, tujuanEl.value, true);
    };

    document.getElementById("tombol-tukar").onclick = function () {
        let sementara = asalEl.value;
        asalEl.value = tujuanEl.value;
        tujuanEl.value = sementara;
    };

    document.getElementById("tombol-reset").onclick = function () {
        asalEl.value = "";
        tujuanEl.value = "";
        hasilEl.innerHTML = "Pilih halte keberangkatan dan tujuan terlebih dahulu untuk mulai mencari.";
    };

    document.getElementById("hapus-riwayat").onclick = function () {
        riwayat = [];
        localStorage.removeItem("bm_riwayat");
        tampilkanRiwayat();
    };

    tampilkanFavorit();
    tampilkanRiwayat();
}


// Pemesanan Tiket
const formPemesanan = document.getElementById("form-pemesanan");

if (formPemesanan) {
    const pesanAsalEl = document.getElementById("pesan-asal");
    const pesanTujuanEl = document.getElementById("pesan-tujuan");
    const kategoriEl = document.getElementById("kategori-penumpang");
    const jumlahEl = document.getElementById("jumlah-penumpang");

    for (let i = 0; i < semuaHalte.length; i++) {
        pesanAsalEl.add(new Option(semuaHalte[i], semuaHalte[i]));
        pesanTujuanEl.add(new Option(semuaHalte[i], semuaHalte[i]));
    }

    // Ambil parameter halte dari URL jika datang dari halaman Cari Rute
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("asal")) pesanAsalEl.value = urlParams.get("asal");
    if (urlParams.get("tujuan")) pesanTujuanEl.value = urlParams.get("tujuan");

    function hitungTotalTarif() {
        const rute = cekDetailRute(pesanAsalEl.value, pesanTujuanEl.value);
        let hargaDasar = 3900;
        if (kategoriEl.value === "khusus") {
            hargaDasar = 2000;
        }

        let pengaliTransit = rute.isTransit ? 2 : 1;
        let tarifPerOrang = hargaDasar * pengaliTransit;
        let jumlahTiket = parseInt(jumlahEl.value);
        let totalBayar = tarifPerOrang * jumlahTiket;

        document.getElementById("info-jenis-rute").textContent = !rute.valid
            ? "Pilih halte asal & tujuan"
            : (rute.isTransit ? "Rute Transit (2x Naik Bus)" : "Rute Langsung (1 Koridor)");
        document.getElementById("info-tarif-satuan").textContent = "Rp" + tarifPerOrang.toLocaleString("id-ID") + " x " + jumlahTiket;
        document.getElementById("info-total-bayar").textContent = "Rp" + totalBayar.toLocaleString("id-ID");

        return { rute: rute, jumlah: jumlahTiket, total: totalBayar };
    }

    pesanAsalEl.onchange = hitungTotalTarif;
    pesanTujuanEl.onchange = hitungTotalTarif;
    kategoriEl.onchange = hitungTotalTarif;
    jumlahEl.onchange = hitungTotalTarif;
    hitungTotalTarif();

    formPemesanan.onsubmit = function (e) {
        e.preventDefault();
        const asal = pesanAsalEl.value;
        const tujuan = pesanTujuanEl.value;

        if (asal === tujuan) {
            document.getElementById("hasil-tiket").innerHTML = `<p class="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs sm:text-sm font-medium">Halte keberangkatan dan tujuan tidak boleh sama.</p>`;
            return;
        }

        const hasilHitung = hitungTotalTarif();
        const nama = document.getElementById("nama").value.toUpperCase();
        const email = document.getElementById("email").value;
        const hp = document.getElementById("hp").value;
        const tanggal = document.getElementById("tanggal").value;
        const labelKategori = kategoriEl.value === "khusus" ? "Pelajar / Lansia" : "Umum";
        const metode = document.querySelector('input[name="metode-bayar"]:checked').value;
        const kodeTiket = "BM-" + Math.floor(1000 + Math.random() * 9000);

        document.getElementById("hasil-tiket").innerHTML = `
            <div class="rounded-3xl overflow-hidden border border-blue-300 shadow-md bg-white">
                <div class="bg-blue-800 text-white px-6 py-4 flex items-center justify-between">
                    <div>
                        <span class="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">E-Tiket Resmi BanyuMove</span>
                        <h3 class="text-base font-bold">Trans Banyumas</h3>
                    </div>
                    <span class="px-3.5 py-1 rounded-full bg-amber-400 text-blue-950 font-bold text-xs">${kodeTiket}</span>
                </div>
                <div class="p-6 space-y-4 text-xs sm:text-sm">
                    <div class="p-4 rounded-2xl bg-blue-50/80 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <span class="text-[10px] font-semibold uppercase text-slate-400 block">Keberangkatan</span>
                            <span class="font-bold text-blue-950">${asal}</span>
                        </div>
                        <span class="text-amber-500 font-bold text-lg hidden sm:inline">&rarr;</span>
                        <div class="sm:text-right">
                            <span class="text-[10px] font-semibold uppercase text-slate-400 block">Tujuan</span>
                            <span class="font-bold text-blue-950">${tujuan}</span>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700">
                        <div><span class="text-[11px] text-slate-400 block">Armada / Koridor</span><span class="font-semibold text-blue-950">${hasilHitung.rute.info}</span></div>
                        <div><span class="text-[11px] text-slate-400 block">Tanggal Keberangkatan</span><span class="font-semibold text-blue-950">${tanggal}</span></div>
                        <div><span class="text-[11px] text-slate-400 block">Penumpang &amp; Kategori</span><span class="font-semibold text-blue-950">${nama} (${hasilHitung.jumlah} ${labelKategori})</span></div>
                        <div><span class="text-[11px] text-slate-400 block">Kontak</span><span class="font-medium">${email} / ${hp}</span></div>
                        <div><span class="text-[11px] text-slate-400 block">Metode Pembayaran</span><span class="font-medium">${metode}</span></div>
                        <div><span class="text-[11px] text-slate-400 block">Total Terbayar</span><span class="font-bold text-blue-700">Rp${hasilHitung.total.toLocaleString("id-ID")}</span></div>
                    </div>
                    <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-blue-950">
                        <b>Instruksi Naik Bus:</b> Tunjukkan kode tiket <b>${kodeTiket}</b> kepada pramujasa di pintu masuk bus atau loket petugas di <b>${asal}</b> sebelum keberangkatan.
                    </div>
                </div>
            </div>
        `;
    };
}

// Login 
const userAktif = JSON.parse(localStorage.getItem("bm_user"));
const tombolLoginNav = document.querySelector('a[href="login.html"]');

if (userAktif && tombolLoginNav) {
    let namaDepan = userAktif.nama.split(" ")[0];
    tombolLoginNav.textContent = "Halo, " + namaDepan + " (Keluar)";
    tombolLoginNav.href = "#";
    tombolLoginNav.className = "px-4 py-2 rounded-full bg-blue-100 hover:bg-red-100 text-blue-950 hover:text-red-700 text-xs sm:text-sm font-semibold transition";
    tombolLoginNav.onclick = function (e) {
        e.preventDefault();
        localStorage.removeItem("bm_user");
        window.location.reload();
    };
}

if (userAktif && formPemesanan) {
    document.getElementById("nama").value = userAktif.nama;
    document.getElementById("email").value = userAktif.email;
}

const formLogin = document.getElementById("form-login");
if (formLogin) {
    formLogin.onsubmit = function (e) {
        e.preventDefault();
        const nama = document.getElementById("login-nama").value.trim();
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;
        const pesanEl = document.getElementById("pesan-login");

        if (password.length < 6) {
            pesanEl.innerHTML = `<p class="text-red-600">Kata sandi minimal 6 karakter.</p>`;
            return;
        }

        localStorage.setItem("bm_user", JSON.stringify({ nama: nama, email: email }));
        pesanEl.innerHTML = `<p class="text-green-600">Berhasil masuk! Mengalihkan ke Beranda...</p>`;
        setTimeout(function () {
            window.location.href = "index.html";
        }, 800);
    };
}