#!/usr/bin/env bash
# Persiapan VM Ubuntu untuk menjalankan UMKM-in.
# Jalankan sekali setelah VM dibuat:  sudo bash deploy/setup-vm.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Jalankan dengan sudo: sudo bash deploy/setup-vm.sh" >&2
  exit 1
fi

TARGET_USER="${SUDO_USER:-$USER}"

echo "==> [1/3] Menyiapkan swap 2 GB (cadangan RAM untuk build & AI)"
if swapon --show | grep -q .; then
  echo "    Swap sudah aktif, dilewati."
else
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
echo 'vm.swappiness=10' > /etc/sysctl.d/99-umkmin-swap.conf
sysctl -p /etc/sysctl.d/99-umkmin-swap.conf

echo "==> [2/3] Menginstal Docker Engine + Compose plugin"
if command -v docker >/dev/null 2>&1; then
  echo "    Docker sudah terpasang: $(docker --version)"
else
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker
usermod -aG docker "$TARGET_USER"

echo "==> [3/3] Membatasi ukuran log container agar disk tidak penuh"
mkdir -p /etc/docker
if [ ! -f /etc/docker/daemon.json ]; then
  cat > /etc/docker/daemon.json <<'JSON'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
JSON
  systemctl restart docker
fi

echo
echo "Selesai. Logout lalu login lagi agar user '$TARGET_USER' bisa menjalankan docker tanpa sudo."
echo "Langkah berikutnya: cp .env.example .env, isi nilainya, lalu: docker compose up -d --build"
