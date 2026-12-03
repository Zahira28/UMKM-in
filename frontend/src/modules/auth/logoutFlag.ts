// Ditandai saat pengguna menekan "Keluar", agar halaman terproteksi tidak membuka halaman login.
let loggedOutByUser = false;

export function markLoggedOutByUser() {
  loggedOutByUser = true;
}

export function consumeLoggedOutFlag(): boolean {
  const value = loggedOutByUser;
  loggedOutByUser = false;
  return value;
}
