"use client";

import Swal from "sweetalert2";

const MERAH = "#dc2626";
const GELAP = "#0f172a";

/** Konfirmasi bergaya Swiss: sudut kotak, aksen merah. */
export async function konfirmasi(
  pesan: string,
  judul = "Yakin?"
): Promise<boolean> {
  const hasil = await Swal.fire({
    title: judul,
    text: pesan,
    icon: "warning",
    iconColor: MERAH,
    showCancelButton: true,
    confirmButtonText: "Ya, lanjut",
    cancelButtonText: "Batal",
    confirmButtonColor: MERAH,
    cancelButtonColor: GELAP,
    reverseButtons: true,
    focusCancel: true,
  });
  return hasil.isConfirmed;
}

export function alertGagal(pesan: string, judul = "Gagal") {
  return Swal.fire({
    title: judul,
    text: pesan,
    icon: "error",
    iconColor: MERAH,
    confirmButtonText: "Tutup",
    confirmButtonColor: MERAH,
  });
}

export function toastSukses(pesan: string) {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    iconColor: MERAH,
    title: pesan,
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true,
  });
}

/** Konfirmasi hapus akun: user harus mengetik ulang username. */
export async function konfirmasiHapusUser(username: string): Promise<boolean> {
  const hasil = await Swal.fire({
    title: "Hapus pengguna?",
    html: `Akun <b>@${username}</b> beserta semua datanya akan dihapus permanen.<br/>Ketik <b>${username}</b> untuk konfirmasi.`,
    icon: "warning",
    iconColor: MERAH,
    input: "text",
    inputPlaceholder: username,
    showCancelButton: true,
    confirmButtonText: "Hapus permanen",
    cancelButtonText: "Batal",
    confirmButtonColor: MERAH,
    cancelButtonColor: GELAP,
    reverseButtons: true,
    preConfirm: (value) => {
      if (value !== username) {
        Swal.showValidationMessage("Username tidak sama");
        return false;
      }
      return true;
    },
  });
  return hasil.isConfirmed;
}
