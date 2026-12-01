#!/usr/bin/env python3
"""하루치 데이터의 날짜 도장을 바꿔 주는 작은 도구.

매일 23:59 자동 갱신 작업에서 마지막 단계로 실행하면,
data/daily-office.json 의 date / dateLabel / generatedAt 만 새 날짜로 바꿉니다.
(부서 상태·업무·브리핑 내용은 건드리지 않으므로, 그날의 내용은 별도로 채우면 됩니다.)

사용 예:
    python3 tools/set-day.py 2026-12-02
    python3 tools/set-day.py 2026-12-02 --dry-run
"""

import argparse
import datetime as dt
import json
import pathlib
import sys

WEEKDAYS = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"]
DEFAULT_FILE = pathlib.Path(__file__).resolve().parent.parent / "data" / "daily-office.json"


def main() -> int:
    ap = argparse.ArgumentParser(description="daily-office.json 의 기준 날짜를 바꿉니다.")
    ap.add_argument("date", help="새 기준 날짜 (YYYY-MM-DD)")
    ap.add_argument("--file", default=str(DEFAULT_FILE), help="대상 JSON 경로")
    ap.add_argument("--dry-run", action="store_true", help="파일을 쓰지 않고 결과만 보여 줍니다.")
    args = ap.parse_args()

    try:
        day = dt.date.fromisoformat(args.date)
    except ValueError:
        print("날짜 형식이 올바르지 않습니다. 예: 2026-12-02", file=sys.stderr)
        return 2

    path = pathlib.Path(args.file)
    data = json.loads(path.read_text(encoding="utf-8"))

    before = {k: data.get(k) for k in ("date", "dateLabel", "generatedAt")}
    data["date"] = day.isoformat()
    data["dateLabel"] = f"{day.month}월 {day.day}일 {WEEKDAYS[day.weekday()]}"
    data["generatedAt"] = f"{day.isoformat()}T23:59:00+09:00"

    if args.dry_run:
        print("변경 전:", json.dumps(before, ensure_ascii=False))
        print("변경 후:", json.dumps({k: data[k] for k in before}, ensure_ascii=False))
        return 0

    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{path} → {data['dateLabel']} ({data['generatedAt']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
