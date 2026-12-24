# ABC 투자전략 계산기

적립 → 거치 → 인출 단계의 투자 결과를 계산하는 웹페이지입니다. 모든 계산은 브라우저에서 이루어집니다.

## 개발

Node.js 24가 필요합니다.

| 명령 | 설명 |
| --- | --- |
| `npm install` | 패키지 설치 |
| `npm run dev` | 개발 서버 실행 |
| `npm test` | 자동 테스트 |
| `npm run build` | 타입 검사 후 `dist/`에 빌드 |

## 배포

`main` 브랜치에 푸시하면 GitHub Actions가 테스트와 빌드 후 GitHub Pages에 배포합니다.
저장소의 Settings → Pages → Source를 **GitHub Actions**로 설정해야 합니다.
