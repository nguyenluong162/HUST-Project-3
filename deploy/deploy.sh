#!/usr/bin/env bash
# Deploy một lệnh (F2): build image, chạy migration, khởi động lại app, kiểm tra sức khoẻ.
# Chạy trên máy chủ, từ thư mục gốc repo:  ./deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -f .env.production ]]; then
  echo "Thiếu deploy/.env.production (chép từ deploy/env.production.example)." >&2
  exit 1
fi

compose() { docker compose -f docker-compose.prod.yml --env-file .env.production "$@"; }

echo "==> Build image"
compose build app migrate

echo "==> Chạy migration và khởi động lại"
compose up -d --remove-orphans

echo "==> Đợi app sẵn sàng"
for i in $(seq 1 30); do
  if compose exec -T app wget -qO- http://127.0.0.1:3000/api/health/live >/dev/null 2>&1; then
    echo "App đang chạy."
    # Kiểm tra đầy đủ: LLM proxy (qua VPN) và CSDL; lỗi thì cảnh báo nhưng không huỷ deploy
    compose exec -T app wget -qO- http://127.0.0.1:3000/api/health || echo "CẢNH BÁO: /api/health báo lỗi (proxy hoặc CSDL)." >&2
    echo
    exit 0
  fi
  sleep 2
done
echo "App không lên sau 60 giây. Xem log: docker compose -f deploy/docker-compose.prod.yml logs app" >&2
exit 1
