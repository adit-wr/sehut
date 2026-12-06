export interface Entry {
  id: string;
  jenisMakan: string;
  namaSnapshot: string;
  jumlah: number;
  satuan: string;
  gramDihitung: number;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
}

export interface SleepEntry {
  id: string;
  mulai: string;
  bangun: string;
  durasiMenit: number;
  tipe: string;
}

export interface ActivityEntry {
  id: string;
  nama: string;
  durasiMenit: number;
  intensitas: string;
  catatan: string | null;
}

export interface LogData {
  id: string;
  tanggal: string;
  isGym: boolean;
  catatanWorkout: string | null;
  catatan: string | null;
  entries: Entry[];
  sleeps: SleepEntry[];
  activities: ActivityEntry[];
  weighIn: { id: string; bbKg: number } | null;
}
