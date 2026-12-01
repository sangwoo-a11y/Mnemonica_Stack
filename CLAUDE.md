# 작업 규칙

- 코드를 수정하면 커밋·푸시 후 **자동으로 `main` 대상 Pull Request를 만들고, 테스트 후 바로 머지한다** (따로 묻지 않음).
- 머지 후에는 작업 브랜치를 최신 `main`으로 맞춘다.
- 사이트는 GitHub Pages(`main` 브랜치 루트)로 배포되는 정적 사이트다. 빌드 과정 없이 `index.html`, `styles.css`, `app.js`와 PWA 파일(`manifest.webmanifest`, `sw.js`, `icons/`)만 사용한다.
- 디자인 원칙: 흑백 미니멀, 불필요한 설명 문구 없음, 둥글고 부드러운 애니메이션.
- `styles.css`·`app.js`를 수정하면 `index.html`의 `?v=` 숫자를 1 올리고, `sw.js`의 `CACHE` 이름과 `CORE` 목록의 버전도 같이 올린다.
