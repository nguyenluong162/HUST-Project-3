#!/bin/sh
# Sao lưu CSDL (F3, NFR-REL-03). Chạy trong container postgres:17-alpine (service "backup").
#   backup.sh now           sao lưu ngay một bản
#   backup.sh loop          sao lưu mỗi ngày lúc BACKUP_AT (giờ TZ), giữ BACKUP_KEEP_DAYS ngày
#   backup.sh verify [FILE] khôi phục bản mới nhất (hoặc FILE) vào CSDL tạm, đối chiếu số dòng, in biên bản
# Biến: PGHOST PGUSER PGPASSWORD PGDATABASE BACKUP_DIR BACKUP_KEEP_DAYS BACKUP_AT
set -eu
DIR="${BACKUP_DIR:-/backups}"
KEEP="${BACKUP_KEEP_DAYS:-14}"
mkdir -p "$DIR"

backup_now() {
  f="$DIR/giasu-$(date +%Y%m%d-%H%M%S).dump"
  # -Fc: định dạng nén, khôi phục chọn lọc được; ghi ra file tạm rồi đổi tên để không để lại bản dở
  pg_dump -Fc --no-owner -f "$f.part" && mv "$f.part" "$f"
  echo "[backup] $(date -Iseconds) đã lưu $f ($(du -h "$f" | cut -f1))"
  find "$DIR" -name 'giasu-*.dump' -mtime +"$((KEEP - 1))" -print -delete | sed 's/^/[backup] đã xoá bản cũ /'
  find "$DIR" -name '*.part' -mmin +120 -delete
}

seconds_until() {
  now=$(date +%s)
  target=$(date -d "$(date +%Y-%m-%d) $1" +%s 2>/dev/null || date -d "$1" +%s)
  [ "$target" -le "$now" ] && target=$((target + 86400))
  echo $((target - now))
}

verify() {
  f="${1:-$(ls -1t "$DIR"/giasu-*.dump 2>/dev/null | head -1)}"
  [ -n "$f" ] && [ -f "$f" ] || { echo "Không có bản sao lưu nào trong $DIR" >&2; exit 1; }
  tmp="restore_check_$(date +%s)"
  started=$(date +%s)
  psql -q -d postgres -c "CREATE DATABASE $tmp" >/dev/null
  trap 'psql -q -d postgres -c "DROP DATABASE IF EXISTS $tmp" >/dev/null' EXIT
  pg_restore --no-owner -d "$tmp" "$f"
  secs=$(($(date +%s) - started))
  echo "# Biên bản thử khôi phục CSDL"
  echo
  echo "- Thời điểm: $(date -Iseconds)"
  echo "- Bản sao lưu: $(basename "$f") ($(du -h "$f" | cut -f1))"
  echo "- Thời gian khôi phục: ${secs} giây"
  echo
  echo "| Bảng | Số dòng CSDL đang chạy | Số dòng bản khôi phục |"
  echo "|---|---:|---:|"
  ok=1
  for t in User Profile SolveSession Message Conversation Quiz Question QuizAttempt Feedback UsageLog _prisma_migrations; do
    a=$(psql -tA -c "SELECT count(*) FROM \"$t\"")
    b=$(psql -tA -d "$tmp" -c "SELECT count(*) FROM \"$t\"")
    echo "| $t | $a | $b |"
    [ "$b" -gt 0 ] || [ "$a" -eq 0 ] || ok=0
  done
  echo
  echo "Số dòng CSDL đang chạy có thể lớn hơn do dữ liệu phát sinh sau lúc sao lưu."
  if [ "$ok" = 1 ]; then echo "**Kết quả: THÀNH CÔNG**"; else echo "**Kết quả: THẤT BẠI** (có bảng rỗng sau khôi phục)"; exit 1; fi
}

case "${1:-now}" in
  now) backup_now ;;
  loop)
    echo "[backup] sao lưu mỗi ngày lúc ${BACKUP_AT:-02:30}, giữ $KEEP ngày, thư mục $DIR"
    while true; do
      sleep "$(seconds_until "${BACKUP_AT:-02:30}")"
      backup_now || echo "[backup] LỖI sao lưu lúc $(date -Iseconds)" >&2
    done
    ;;
  verify) shift; verify "${1:-}" ;;
  *) echo "Dùng: backup.sh now|loop|verify [FILE]" >&2; exit 2 ;;
esac
