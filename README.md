![worldcup](public/thumbnail.png)

# 이상형 월드컵

> 둘 중 하나만 남기세요. 직접 만들고, 같이 고르는 BRAG 이상형 월드컵.

![React](https://img.shields.io/badge/React-19-2E4FC7?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-2E4FC7?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-FF3D9A?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-FF3D9A?logo=tailwindcss&logoColor=white)
![BRAG](https://img.shields.io/badge/backend-BRAG_API-1B1630)

## 🔗 라이브 데모

**https://brag.io.kr/apps/worldcup/**

BRAG 백엔드(계정·이미지 업로드·문서/카운터 API)를 같은 origin 에서 쓰는 첫 사이드 앱이라, Vercel 이 아니라 `brag.io.kr/apps/worldcup/` 에서만 서비스합니다.

## 주요 기능

- 🏟️ **월드컵 목록** — 인기순(플레이 수) / 최신순, 첫 두 항목을 사선으로 붙인 표지, 더 보기 페이지네이션
- ⚔️ **1:1 대결** — 4·8·16·32·64강 중 항목 수에 맞는 판 선택, 무작위 추출·셔플. 데스크톱은 좌우, 모바일은 상하 대결. 방향키로도 선택 가능
- 🏆 **우승 화면** — 우승 항목 크게 + 지금까지의 우승률 즉시 표시, 공유·랭킹·다시하기
- 📊 **결과 랭킹** — 전체 유저 통계: 항목별 우승 횟수, 우승 비율, 1:1 승률 막대
- ✍️ **만들기 / 수정** — BRAG 계정으로 로그인, 이미지 여러 장을 한 번에 올리면 파일 이름이 항목 이름으로. 업로드 전 브라우저에서 긴 변 1024px JPEG 로 리사이즈
- 🗂️ **내 월드컵** — 내가 만든 목록에서 수정·삭제
- 🔗 **공유** — Web Share API, 없으면 링크 복사 (`https://brag.io.kr/apps/worldcup/?t=<번호>`)
- 🚩 **신고하기** — 각 월드컵 하단에서 BRAG 문의 페이지로

## 기술 스택

| 영역 | 사용 |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS v4 |
| 빌드 | Vite 8 (`--base=/apps/worldcup/` 서브패스 빌드) |
| 라우팅 | URL 쿼리 파라미터 (`?t=`, `?view=`) + `history.pushState` |
| 백엔드 | BRAG `/api` — 인증 공유, `/uploads/images`, `/public/app-data/worldcup/tournament` |
| 서체 | Gasoek One, SUIT Variable |

## 로컬 실행

```bash
npm install && npm run dev        # /api → http://localhost:48080 프록시 (BRAG 백엔드 필요)
npm run dev:mock                  # 백엔드 없이 인메모리 목 API 로 실행 (VITE_MOCK=1)
npm run build                     # tsc + vite build --base=/apps/worldcup/
```

목 모드에서 비로그인 화면을 보려면 브라우저 콘솔에서 `localStorage.setItem('worldcup:mock-out','1')` 후 새로고침하세요.

## 스크린샷

![앱 스크린샷](docs/screenshot.png)

| 모바일 대결 | 모바일 우승 |
| --- | --- |
| ![](docs/shots/mobile-duel.png) | ![](docs/shots/mobile-champion.png) |
