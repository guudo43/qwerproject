# QA

## 검증 범위

| 대상 | 검증 내용 |
| --- | --- |
| Vitest | 자유 낙하와 점프, 60·120·144Hz 고정 스텝 일치, 네트 양면 충돌과 최대 속도 충돌, 중복 접촉 방지, 공격 타이밍과 사거리, 점수·세트, 궤적 예측, 난이도 조합 160경기 |
| Playwright Chromium | 게임과 설정 흐름, 2인 동시 키 입력, 일시 정지·재개, 백그라운드 입력 정리, 실제 물리로 완료한 경기와 재경기, 연습 및 런처 |
| Playwright WebKit | 태블릿 에뮬레이션에서 메뉴, 터치 서브, 경기, 설정, 연습, 뷰포트 |
| Playwright Chromium 모바일 | 실제 브라우저 세 접점 동시 입력과 취소, 개별 포인터 해제 처리, 터치 버튼과 연습 도구 영역 분리 |
| 뷰포트 | 1920 × 1080, 1366 × 768, 1024 × 768, 1180 × 820, 844 × 390, 세로 390 × 844 |

Playwright의 개별 포인터 해제 검사는 여러 브라우저 접점 중 하나의 `pointerup`을 직접 발생시킵니다. 동시 접점 입력과 전체 취소는 Chromium의 실제 브라우저 터치 이벤트로 검사합니다.

## 시각 검토

[메인](screenshots/01-main.png) · [설정](screenshots/02-settings.png) · [선수](screenshots/03-athletes.png) · [코트](screenshots/04-courts.png) · [경기](screenshots/05-match.png) · [결과](screenshots/06-result.png) · [터치 연습](screenshots/07-touch-practice.png)

실제 iPad 및 iPad Chrome은 이 워크스페이스에 연결되어 있지 않습니다. WebKit 태블릿과 Chromium 모바일 에뮬레이션에서 확인한 결과입니다.
