# 협의체 전자결재시스템 (e승인)

협의체 사무국 → 위원장들 문서 결재용 설치형 웹앱(PWA)입니다. 휴대폰에 설치하고, 결재 차례가 오면 알림을 받습니다.
대구중구지역사회보장협의체 운영 주소: https://jungguswc.github.io/eapproval/

## 다른 협의체에서 쓰기
**[설치안내서.md](설치안내서.md)** 를 따라 하면 약 30분 만에 우리 협의체 전용 앱을 만들 수 있습니다.
각 협의체가 자기 GitHub·Firebase·구글 계정을 쓰므로 데이터는 서로 완전히 분리됩니다.
설정값은 **설치 도우미**(`setup.html`)가 만들어 줍니다.

## 파일 구성
- `config.js`: 이 협의체의 설정(앱 제목, 협의체 이름, 서버 주소, Firebase 값). **지역마다 다른 값은 이 파일에만** 있습니다. 설정의 `APP_URL` 과 다른 주소에서 열리면 체험 모드로 열립니다.
- `manifest.webmanifest`: 휴대폰 홈 화면에 보일 앱 이름.
- `index.html`, `app.js`, `styles.css`, `sw.js`, `icons/`: 앱 화면 (GitHub Pages).
- `apps-script/Code.gs`: 구글 앱스 스크립트 서버 (결재 처리, 드라이브 저장, 시트 기록, 푸시 알림). 맨 위 「설정 시작~설정 끝」 칸만 지역별로 채웁니다.
- `setup.html`: 설치 도우미 (입력값으로 Code.gs·config.js·manifest 를 만들어 줌, 브라우저 안에서만 동작).

로그인·알림은 Firebase 무료 요금제(Auth, Cloud Messaging)를 씁니다. 결재자 이메일과 비밀 값(서비스 계정 키)은 이 저장소에 넣지 않습니다.
