# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 개요

인스타 릴스·유튜브에서 모은 운동 영상을 태그로 정리하고, 운동 중에는 한 화면에서 하나씩 재생(화면 꺼짐 방지·다음/이전·휴식 타이머)하는 개인용 PWA. 로그인·서버 없이 모든 데이터는 브라우저(IndexedDB)에 저장된다. UI는 한국어. 주 사용 기기는 아이폰 Safari / 홈화면 PWA.

## 명령어

```bash
npm run dev      # Vite 개발 서버 (http://localhost:5173)
npm run build    # tsc -b (타입체크) → vite build → dist/
npm run preview  # 빌드된 dist/ 미리보기
npm run lint     # oxlint (설정: .oxlintrc.json)
```

테스트 스위트는 없다. `npm run build`가 타입체크 게이트 역할을 한다 — 번들링 전에 `tsc -b`가 먼저 돌기 때문에 타입 오류가 있으면 빌드가 실패한다.

## 아키텍처

**스택:** React 19 + TypeScript + Vite 8. 상태 기반, **라우터 없음**.

**화면 전환**은 `App.tsx`의 단일 `view` 상태(`"library" | "routines" | "history" | "add" | "routineEdit" | "settings" | "workout"`)로 처리한다. 라우팅이 아니라 조건부 렌더링이다. `library`/`routines`/`history`는 하단 탭으로 오가고(FAB는 library/routines에서만), 운동 모드는 일반 헤더/메인 레이아웃보다 먼저 early return 하는 전체화면 화면이다.

**데이터 흐름 — 로컬 우선, 백엔드 없음:**
- `src/lib/db.ts` — IndexedDB를 감싼 Dexie 래퍼(`WorkoutDB`). 테이블은 `clips`·`routines`·`logs`(운동 기록). 모든 저장은 export된 헬퍼(`addClip`/`updateClip`/`deleteClip`/`markWatched`, `addRoutine`/`updateRoutine`/`deleteRoutine`/`touchRoutine`, `addWorkoutLog`/`deleteWorkoutLog`)를 통한다. 스키마 문자열이 인덱스를 정의한다(`*bodyParts`/`*equipment`는 multiEntry 태그 인덱스). **스키마 변경 시 새 `.version(n)` 블록을 추가**해야 한다 — 기존 version 블록을 직접 수정하면 안 된다(현재 v4까지). JSON 백업/복원은 `src/lib/backup.ts`.
- `Library.tsx`는 `useLiveQuery`(from `dexie-react-hooks`)로 반응형 조회 — DB 쓰기가 있으면 UI가 자동 갱신된다. **검색/필터는 Dexie 쿼리가 아니라 JS(`useMemo`)로 클라이언트 측에서** 처리한다 — 전체 클립을 불러온 뒤 메모리에서 필터링.
- `Clip`이 단일 도메인 모델(`src/types.ts`).

**앱에 링크 담기 (iOS 우회):** iOS PWA는 공유 시트에 등록할 수 없어서, 링크를 URL 쿼리 파라미터로 받는다. `App.tsx#readSharedUrl`이 `?add=` / `?url=` / `?text=`를 읽어 담기 화면을 링크가 채워진 채로 열고, `replaceState`로 쿼리를 지운다. 사용자는 `https://<host>/?add=[url]`을 가리키는 iOS 단축어로 이를 연결한다.

**링크 처리 (`src/lib/parse.ts`):** `parseLink`가 붙여넣은 URL에서 플랫폼과 영상 ID를 추출한다. 유튜브 메타데이터(제목/작성자/썸네일)는 **YouTube oEmbed**로 자동 채움 — API 키 불필요, CORS 허용. 인스타는 해당 엔드포인트가 없어 제목/태그를 수동 입력. `youtubeEmbed`/`instagramEmbed`는 `Player.tsx`가 쓰는 iframe URL을 만든다.

**재생 (`Player.tsx`):** 유튜브 → 임베드 iframe; 인스타 → 임베드 iframe + "앱에서 열기" 대체 버튼(공개 게시물만 임베드됨); 그 외 → 링크 열기. 임베드는 업로더(유튜브)나 비공개 게시물(인스타)에 의해 막힐 수 있고, 이때 대체 링크는 버그가 아니라 의도된 동작이다.

**화면 꺼짐 방지 (`src/lib/useWakeLock.ts`):** 운동 모드에서 화면을 켜둔다. `visibilitychange` 시 lock을 재획득한다(탭이 백그라운드로 가면 OS가 lock을 해제함). **HTTPS 필요** — 일반 `http://`(LAN IP 포함)에서는 조용히 동작하지 않으므로, 화면 꺼짐 방지는 배포된 HTTPS URL이나 터널에서만 테스트할 수 있다.

**태그 (`src/lib/tags.ts`):** `BODY_PARTS`, `EQUIPMENT`, `DIFFICULTY`가 분류 어휘의 단일 원천이며, `AddForm`(TagPicker)과 `Library`(필터 칩) 양쪽에서 쓰인다. 카테고리 추가/이름 변경은 여기서 한다.

## 컨벤션

- UI 문자열과 대부분의 코드 주석은 **한국어** — 수정 시 이 스타일을 따를 것.
- `verbatimModuleSyntax` 활성화: 타입은 `import type { ... }`로 임포트.
- unused-locals/params 엄격 체크 활성화(tsconfig) — 죽은 코드는 타입체크에서 실패한다.
- 배포는 정적 호스팅 전용(Vercel/Netlify): 빌드 명령 `npm run build`, 출력 디렉터리 `dist`.

## 알려진 제약 (설계상 의도, "고치지" 말 것)

- 인스타 저장목록 자동 가져오기 불가(공개 API 없음).
- 인스타 릴스 커버 이미지 자동 조회 불가(oEmbed 폐지·CORS·cross-origin iframe 캡쳐 불가) → 사용자가 캡쳐 이미지를 직접 첨부(`src/lib/image.ts`로 축소해 로컬 저장).
- 데이터는 기기/브라우저별로만 저장, 자동 동기화 없음. 기기 이동·백업은 **JSON 내보내기/가져오기**(`src/lib/backup.ts`, ⚙ 데이터 백업)로 수동 처리.
- 오프라인은 서비스워커(`public/sw.js`, 프로덕션 빌드에서만 등록)로 앱 셸을 캐시. 유튜브/인스타 임베드 재생 자체는 네트워크 필요.
