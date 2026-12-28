# RALLY RUSH

독창적인 선수 4명과 코트 3곳을 선택해 즐기는 2D 아케이드 배구입니다. AI 대전, 한 키보드로 즐기는 2인 대전, 공 발사 조건과 궤적을 조정하는 연습 모드를 지원합니다.

## 실행

Node.js 22.12 이상과 npm이 필요합니다.

```sh
npm install
npm run dev
```

기본 개발 주소는 `http://localhost:3000/`입니다. 프로덕션 빌드는 `npm run build`로 생성되며 결과물은 `dist/`에 있습니다. `npm run preview`로 로컬 빌드를 확인하거나 `dist/` 전체를 정적 HTTP 서버에 배포할 수 있습니다.

## Windows 테스트 플레이

[RALLY-RUSH-Windows-Playtest.zip](downloads/RALLY-RUSH-Windows-Playtest.zip)을 내려받아 압축을 푼 뒤 `RALLY RUSH.html`을 Microsoft Edge 또는 Google Chrome에서 엽니다. 게임 코드, 그림, 폰트가 HTML에 내장되어 있어 설치와 인터넷 연결 없이 실행됩니다.

소스에서 테스트용 HTML을 다시 만들려면 `npm run build:playtest`를 실행합니다. 결과는 `playtest/windows/`에 있습니다. 개발 검증 명령은 `npm run test:playtest`입니다. Playwright Chromium이 필요하며, Windows에 설치된 Edge로 검사할 때는 PowerShell에서 `$env:RALLY_PLAYTEST_CHANNEL = 'msedge'`를 설정한 뒤 같은 검증 명령을 실행합니다.

## 조작

2인 대전에서는 같은 화면의 왼쪽과 오른쪽에서 각각 선수 1과 선수 2를 선택합니다. 코트 선택 화면 아래에서 플레이어 이름을 입력할 수 있습니다. 이름은 해당 경기의 전광판과 결과 화면에 표시되며, 경기를 마치면 다음 경기의 이름 입력값은 비워집니다. 비워 둔 자리는 플레이어 1 또는 플레이어 2로 표시됩니다. AI 상대는 컴퓨터로 표시됩니다.

| 동작 | 플레이어 1 | 플레이어 2 |
| --- | --- | --- |
| 이동 | A / D | ← / → |
| 점프 | W | ↑ |
| 공격 및 서브 | F | 오른쪽 Ctrl |
| 낮게 조준 | S | ↓ |
| 일시 정지 / 재개 | Esc | Esc |

- 공이 캐릭터의 몸에 닿으면 자동으로 리시브합니다. 공중에서 공격 버튼을 눌러 스매시를 하고, 공이 적절한 위치에 들어올 때 맞히면 퍼펙트 스매시가 발생합니다.
- 공중에서 네트보다 충분히 높은 공을 낮게 조준하고 공격하면 페인트를 시도합니다. 공격 중 상대 진영을 향해 움직이면 강하게 떨어뜨리고, 반대로 움직이면 더 긴 코스를 노릴 수 있습니다.
- 지상에서 방향을 입력하며 공격하면 다이빙합니다. 다이빙 뒤에는 회복 시간이 있습니다.
- 5·7·11·15점 경기와 3판 2선승제를 설정에서 고릅니다. 듀스는 2점 차이며 최대 점수는 목표 점수에 4를 더한 값입니다. 득점한 선수가 다음 서브를 합니다.
- 가로 화면에서는 터치로 이동, 점프, 공격과 낮게 조준을 동시에 조작할 수 있습니다. 터치는 AI 대전과 연습에서 지원합니다. 키 조작 및 터치 설정은 이 브라우저에 저장됩니다.

## AI 난이도

| 난이도 | 경기 방식 |
| --- | --- |
| 쉬움 | 반응이 느리고 리시브 위주라 기본 조작과 위치 잡기를 연습하기 좋습니다. |
| 보통 | 공의 궤도를 따라 수비하고 기회가 오면 스매시합니다. |
| 어려움 | 빠르게 공을 추적하며 다이빙 수비와 빈 공간 공격을 시도합니다. |
| 마스터 | 실제 게임 물리로 여러 이동과 공격을 예측해, 리시브·퍼펙트 스매시·드롭샷 중 상대가 받기 어려운 선택을 합니다. |

## 검증

```sh
npx playwright install chromium webkit
npm run test
npm run test:e2e
```

Playwright 테스트는 실제 Chromium, 모바일 Chromium 에뮬레이션, WebKit 태블릿 에뮬레이션으로 실행합니다. Linux에서 브라우저 시스템 라이브러리가 빠져 있다면 Playwright의 각 배포판 설치 절차가 필요합니다. 브라우저 테스트의 결과 화면은 실제 고정 스텝으로 경기를 끝내되 테스트 대기 시간을 줄이기 위해 스텝을 연속 실행합니다. 스크린샷은 `docs/screenshots/`에 생성됩니다.

개발 서버에서 F3를 누르면 진행 중인 경기의 충돌·공격 영역, 궤적, AI 목표 및 조정 패널을 표시합니다. 물리와 AI 튜닝 값은 해당 실행 세션에만 반영됩니다.

## 구조

- `src/physics`, `src/entities`, `src/gameplay`에 120Hz 물리, 경기 규칙, 예측 AI가 있습니다.
- `src/rendering`, `src/animation`, `src/effects`가 Canvas 그래픽과 연출을 처리합니다.
- `src/core`, `src/scenes`, `src/ui`가 입력, 오디오, 저장, 연습과 화면 전환을 관리합니다.
- [개발 기록](PROGRESS.md) · [게임 설계](GAME_DESIGN.md) · [QA 결과](docs/QA.md) · [QA 이슈](BUG_REPORT.md) · [에셋 크레딧](ASSETS_LICENSE.md)
