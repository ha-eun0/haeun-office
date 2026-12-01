# 🥬 채소 오피스 — 8개 부서 웹 UI (v2)

8개 부서 · 23명의 AI 사원이 일하는 **비서실 데모 페이지**입니다.
정적 파일만으로 동작하므로 `ha-eun0/haeun-office` 같은 GitHub Pages 저장소 루트에 그대로 올리면 바로 열립니다.

---

## 폴더 구성

```
haeun-office-v2/
├── index.html              # 화면 뼈대 (헤더 · 오피스 광장 · 브리핑 · 부서 그리드 · 전체 한눈에 · 모달)
├── css/style.css           # 크림 + 네이비 + 앰버 톤, 모바일(390px) / 데스크톱(1280px) 대응
├── js/
│   ├── sprites.js          # 12×18 도트 사람 사원 생성기 (헤어·정장·안경·스커트 등 조합)
│   ├── plaza.js            # 오피스 광장 캔버스 엔진 (배회 · 집합 모션 · 말풍선)
│   └── app.js              # JSON 로딩, 부서 카드 · 브리핑 · 모달 렌더링, 클릭/키보드 처리
├── data/daily-office.json  # ★ 매일 바뀌는 데이터 (날짜 · 부서 상태 · 브리핑 · 사원별 업무)
├── assets/                 # 부서 이미지 800px WebP/JPG (team1~8) + 전체 한눈에(overview)
├── tools/set-day.py        # 하루치 날짜 도장만 바꿔 주는 도구 (23:59 갱신 작업용)
└── preview/                # 검증용 스크린샷 (배포에는 올리지 않아도 됩니다)
```

---

## 로컬에서 보기

`fetch()`로 JSON을 읽기 때문에 `index.html`을 더블클릭(`file://`)하면 데이터가 비어 보입니다.
아래처럼 간단한 서버로 열어 주세요.

```bash
cd haeun-office-v2
python3 -m http.server 8765
# 브라우저에서 http://localhost:8765/ 열기
```

---

## GitHub Pages에 올리기

1. 저장소 `ha-eun0/haeun-office`의 **루트**에 이 폴더의 내용물(`index.html`, `css/`, `js/`, `data/`, `assets/`)을 올립니다.
   `preview/`, `tools/`, `check_visual.py`, `README.md`는 올리지 않아도 됩니다.
2. `Settings → Pages → Deploy from a branch → main / (root)` 저장.
3. 1~2분 뒤 `https://ha-eun0.github.io/haeun-office/` 에서 확인합니다.

> 이미 v1이 올라가 있다면, 새 파일로 덮어쓰면 그대로 v2가 됩니다.
> 기존 페이지를 남기고 싶다면 `v2/` 하위 폴더에 올리고 `https://ha-eun0.github.io/haeun-office/v2/` 로 열면 됩니다.

---

## 매일 23:59 자동 갱신 설계

화면은 **`data/daily-office.json` 하나만** 읽어서 그려집니다. HTML을 고칠 필요 없이 이 파일만 새로 쓰면 다음 날 화면이 바뀝니다.

```json
{
  "schemaVersion": 2,
  "date": "2026-12-01",
  "dateLabel": "12월 1일 화요일",
  "generatedAt": "2026-12-01T23:59:00+09:00",
  "office":   { "name": "채소 오피스", "tagline": "...", "status": "가동 중", "statusCode": "active" },
  "briefing": { "title": "오늘의 브리핑", "summary": "...", "items": [ { "time": "09:00", "deptId": "main", "text": "..." } ] },
  "departments": [
    {
      "id": "main", "no": "01", "name": "메인비서실", "nameEn": "MAIN OFFICE",
      "lead": "감자", "status": "가동 중", "statusCode": "active",
      "tagline": "...", "focus": "오늘의 초점", "progress": 88, "image": "team1",
      "tasks":   [ { "title": "오늘의 브리핑 3건 정리", "done": true } ],
      "members": [ { "name": "감자", "role": "총괄 비서", "task": "…", "note": "…", "look": { "hair": "bob", "outfit": "suit", "outfitColor": "#2c3a55" } } ]
    }
  ]
}
```

### 자주 쓰는 값

| 필드 | 값 |
| --- | --- |
| `statusCode` | `active`(가동 중) · `focus`(집중 근무) · `check`(점검 중) · `idle`(대기 중) |
| `progress` | 0~100 (카드·모달 진행 바) |
| `image` | `team1` ~ `team8` (assets의 파일 이름) |
| `look.hair` | `short` · `bob` · `long` · `perm` · `buzz` |
| `look.outfit` | `suit` · `shirt` · `cardigan` · `blouse` · `vest` |
| `look.skin` | `light` · `mid` · `tan` |

### 날짜 도장 바꾸기

```bash
python3 tools/set-day.py 2026-12-02 --dry-run   # 미리 보기
python3 tools/set-day.py 2026-12-02             # date / dateLabel / generatedAt 갱신
```

자동화(매일 23:59)에서는 ① 오늘의 브리핑·부서 상태·업무를 새 값으로 채우고 ② `set-day.py`로 날짜를 맞춘 뒤 ③ 저장소에 커밋·푸시하면 됩니다.
GitHub Actions로 돌린다면 `data/daily-office.json`만 커밋하는 job 하나로 충분합니다.

---

## 화면에서 되는 일

- **오피스 광장**: 도트 사원 23명이 걸어다니고, 멈춰서 일하고, 인사합니다. 광장(또는 페이지 배경)을 누르면 모두 그 자리로 달려와 줄을 맞춰 서고 `집합!` `보고 준비!` `네!` 말풍선이 뜹니다. 헤더의 `집합!` 버튼도 같은 동작입니다.
- **부서 카드 8개**: 클릭하면 상세 모달이 열립니다. 부서 이미지 · 상태 · 진행률 · 소속 사원(이름/역할/샘플 업무/한 줄 메모) · 오늘의 업무를 볼 수 있습니다.
- **키보드**: 카드에 포커스 후 Enter/Space로 열기, Esc로 닫기.
- **모션 줄이기**: 운영체제에서 `동작 줄이기`를 켜면 사원들이 천천히 움직이고 전환 효과가 사라집니다.
- **모바일**: 390px 기준 단일 컬럼, 모달은 아래에서 올라오는 시트 형태.

---

## 데이터·개인정보 원칙

- 이 페이지의 모든 문구·수치·업무는 **데모용 샘플**입니다. 실제 사람, 계정, 일정, 결제 정보와 연결되어 있지 않습니다.
- 실제 이름 · 회사명 · 이메일 · 전화번호 · 계좌 · 청첩장 정보는 넣지 않았습니다.
- 부서 이미지는 생성한 일러스트이며, 그 안의 이름표도 채소 이름(감자·당근·토마토 등)뿐입니다.
- 나중에 내용을 바꿀 때도 이 원칙(샘플 데이터만)을 유지하면 페이지를 그대로 공개해도 됩니다.

---

## 검증 기록

`check_visual.py`는 로컬 서버를 띄운 상태에서 데스크톱(1280×900)과 모바일(390×844)을 열어
① 부서 카드 8개 ② 부서 이미지 8장 로드 ③ 광장 클릭 시 집합 모션·말풍선 ④ 모달 열림/사원 수
를 확인하고 `preview/`에 스크린샷을 남깁니다.
