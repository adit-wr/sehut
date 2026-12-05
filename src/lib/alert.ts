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
