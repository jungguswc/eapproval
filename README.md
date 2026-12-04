# 대구중구지역사회보장협의체 전자결재시스템

사무국장 → 실무위원장 → 공동위원장 3인 결재용 설치형 웹앱(PWA)입니다.
앱 주소: https://jungguswc.github.io/eapproval/

- 맨 위 폴더(index.html, app.js 등): 휴대폰에 설치되는 앱 화면 (GitHub Pages). `config.js`가 비어 있으면 체험 모드로 열립니다.
- `apps-script/`: 구글 앱스 스크립트 서버 (결재 처리, 구글드라이브 저장, 구글시트 기록, 푸시 알림 발송). 이 폴더는 앱 주소에 쓰이지 않고 보관용입니다.

로그인·알림은 Firebase 무료 요금제(Auth, Cloud Messaging)를 씁니다. 비밀 값(서비스 계정 키)은 이 저장소에 넣지 않습니다.
