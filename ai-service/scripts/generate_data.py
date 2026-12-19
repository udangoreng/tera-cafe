"""Membuat dataset DUMMY berlabel (data simulasi) berbasis template. Jalankan: python -m scripts.generate_data
Dataset sengaja TIDAK seimbang (tanya_info > booking > feedback_keluhan > lainnya) untuk AI-8."""
import csv, random
from pathlib import Path

random.seed(42)
OUT = Path(__file__).resolve().parent.parent / "data"
OPEN = ["", "", "", "kak ", "min ", "bang ", "halo ", "permisi ", "tanya dong ", "oy ", "kak admin "]
CLOSE = ["", "", " ya", " nih", " dong", " please", " kak", " min", "?", " ??", " thanks"]

def gen(templates, slots, n):
    seen, tries = set(), 0
    while len(seen) < n and tries < n * 60:
        tries += 1
        t = random.choice(templates)
        for k, v in slots.items():
            t = t.replace("{" + k + "}", random.choice(v))
        seen.add((random.choice(OPEN) + t + random.choice(CLOSE)).strip())
    return list(seen)

topik = ["tarif billiard", "harga main billiard", "tarif siang", "tarif malam", "jam buka", "jam tutup",
         "lokasi tera cafe", "alamat tera", "menu makanan", "menu minuman", "daftar menu", "harga kopi",
         "harga mie", "aturan toleransi telat", "aturan loyalty", "promo loyalty", "layanan photobooth",
         "paket main dan makan", "aturan main billiard", "jumlah meja billiard", "fasilitas tera", "wifi", "parkir"]
tanya = gen(
    ["{q} {t}", "{q} {t} {w}", "{t} {w} {q2}", "info {t} dong", "mau tau {t}", "{q} sih {t}", "ada {t} {w}"],
    {"q": ["berapa", "apa", "gimana", "bagaimana", "tolong info", "mau tanya", "kasih tau", "jelasin", "ada ga"],
     "q2": ["berapa", "gimana", "apa aja", "ada ga"], "t": topik, "w": ["hari ini", "weekend", "sekarang", "buat pelajar", "di tera"]}, 300)

booking = gen(
    ["{a} meja {n}", "{a} meja untuk {p} orang", "{a} meja jam {j}", "{b}", "{a} meja {n} jam {j} {p} orang",
     "{c} antrean", "{d} booking", "masuk waiting list {w}", "{a} meja {w}"],
    {"a": ["mau booking", "pesan", "mau pesan", "reservasi", "boleh booking", "mau reservasi", "book", "mau main pakai"],
     "n": ["1", "2", "3", "satu", "dua", "tiga"], "p": ["2", "3", "4", "5", "6"],
     "j": ["14.00", "19.00", "20.30", "jam 8 malam", "sore", "malam ini", "21.00"],
     "b": ["ada meja kosong ga", "meja kosong ada ga", "meja mana yang kosong", "masih ada meja kosong", "semua meja penuh ya",
           "cek ketersediaan meja", "bisa langsung main ga", "mau daftar antrean", "daftarin saya ke waiting list"],
     "c": ["cek posisi", "lihat posisi", "kode", "berapa lama lagi", "cek"], "d": ["batalkan", "cancel", "ubah jadwal", "gimana cara"],
     "w": ["sekarang", "nanti malam", "besok", "weekend", "sabtu"]}, 230)

feedback = gen(
    ["{o} {k}", "{k} {w}", "saran {s}", "kritik {k}", "{o} {k} {w}", "{p} {w}", "keluhan {k}"],
    {"o": ["stik", "meja 2", "meja 3", "meja 1", "lampu", "AC", "toilet", "pelayanan", "staf", "makanannya", "kopinya", "musik"],
     "k": ["rusak", "kotor", "lambat banget", "kurang bersih", "bau", "terlalu panas", "terlalu berisik", "tidak ramah", "mengecewakan",
           "enak banget", "mantap", "bagus", "nyaman", "ramah", "puas banget", "kurang bagus"],
     "s": ["tolong tambah stik", "tambah colokan", "perbaiki AC", "tambah menu murah", "buka lebih pagi", "tambah meja", "ganti kain meja"],
     "p": ["tempatnya", "suasananya", "pelayanannya", "harganya", "antreannya"],
     "w": ["kemarin", "tadi malam", "waktu saya main", "minggu ini", "pas weekend", "tadi"]}, 170)

lainnya = gen(
    ["{x}", "{x} {w}", "{y} {w}"],
    {"x": ["cuaca besok gimana", "siapa presiden indonesia", "resep rendang enak", "tolong buatkan kode python", "skor bola tadi malam",
           "harga bitcoin hari ini", "bantu kerjakan tugas matematika", "cara hack wifi tetangga", "rekomendasi film terbaru",
           "ibukota perancis apa", "tulis puisi cinta", "cara menurunkan berat badan", "jadwal kereta jakarta bandung",
           "kurs dolar hari ini", "terjemahkan ke bahasa inggris", "siapa penemu lampu", "tips lolos cpns", "cara bikin website",
           "obat sakit kepala apa", "saham apa yang bagus", "ceritakan lelucon", "apa itu machine learning", "harga iphone terbaru",
           "kapan hari kemerdekaan", "bagaimana cara investasi", "lagu terbaru apa", "toko baju murah dimana", "cara daftar kuliah"],
     "y": ["halo", "hai", "test", "p", "oke", "makasih", "siapa kamu", "kamu bisa apa", "selamat pagi", "apa kabar"],
     "w": ["", "dong", "ya", "sekarang", "tolong"]}, 130)

rows = [(t, "tanya_info") for t in tanya] + [(t, "booking") for t in booking] + \
       [(t, "feedback_keluhan") for t in feedback] + [(t, "lainnya") for t in lainnya]
random.shuffle(rows)
with open(OUT / "intent.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["text", "label"]); w.writerows(rows)

# ---- sentimen ----
subj = ["pelayanan", "tempatnya", "meja billiardnya", "makanannya", "kopinya", "stafnya", "suasananya", "harganya", "antreannya", "fasilitasnya", "stik billiardnya", "AC nya"]
pos_t = ["{s} {a}", "{s} {a} banget", "{a} {s} di sini", "puas dengan {s}", "{s} {a} {b}", "recommended, {s} {a}", "{s} {a}, pasti balik lagi"]
neg_t = ["{s} {a}", "{s} {a} banget", "{a} {s} di sini", "kecewa dengan {s}", "{s} {a} {b}", "tidak recommended, {s} {a}", "{s} {a}, males balik lagi"]
pos = gen(pos_t, {"s": subj, "a": ["bagus", "mantap", "enak", "nyaman", "ramah", "bersih", "cepat", "oke", "murah", "keren", "memuaskan"],
                  "b": ["kak", "sih", "pokoknya", "menurut saya", "tadi malam", "kemarin"]}, 160)
neg = gen(neg_t, {"s": subj, "a": ["jelek", "buruk", "kotor", "lambat", "mahal", "mengecewakan", "berisik", "rusak", "bau", "tidak ramah", "kurang bersih", "panas"],
                  "b": ["kak", "sih", "pokoknya", "menurut saya", "tadi malam", "kemarin"]}, 160)
rows = [(t, "positif") for t in pos] + [(t, "negatif") for t in neg]
random.shuffle(rows)
with open(OUT / "sentiment.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["text", "label"]); w.writerows(rows)
print("intent:", {l: sum(1 for _, x in [(0, r[1]) for r in rows] if False) for l in []} or "ok", len(tanya), len(booking), len(feedback), len(lainnya), "| sentimen:", len(pos), len(neg))
