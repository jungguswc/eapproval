// 전자결재시스템 - 이 협의체의 설정 (지역마다 다른 값은 모두 여기에만 둡니다)
// 다른 협의체가 복사해 쓸 때는 설치 도우미(setup.html)가 만들어 준 내용으로 이 파일 전체를 바꿉니다.
// API_URL 이나 FIREBASE 가 비어 있으면 "체험 모드"로 열립니다. (데이터는 이 기기에만 임시 저장)
self.APP_CONFIG = {
  TITLE: '대구중구지역사회보장협의체 전자결재시스템',
  SHORT_TITLE: '협의체 전자결재',
  ORG_NAME: '중구지역사회보장협의체',          // 홈 화면 내 정보 칸에 표시
  SUBTITLE: '사무국장 · 실무위원장 · 공동위원장 문서 결재', // 로그인 화면 안내 문구
  PLACE_EXAMPLE: '중구청 3층 대회의실',        // 일정 장소 입력칸의 예시
  // 이 앱이 열리는 주소. 다른 주소(복사해 간 곳)에서 열면 이 설정을 쓰지 않고 체험 모드로 열립니다.
  APP_URL: 'https://jungguswc.github.io/eapproval/',
  // 앱스 스크립트 웹 앱 주소 (https://script.google.com/macros/s/..../exec)
  API_URL: 'https://script.google.com/macros/s/AKfycbwRebncyt9gzZ2AqMZpHp_l9nWwpaYg0348Pii5KeWhxaSh3KrJNq0jni_S4S29qLU/exec',
  // Firebase 콘솔 > 프로젝트 설정 > 일반 > 내 앱 > SDK 설정 및 구성
  FIREBASE: {
    apiKey: 'AIzaSyC6KOHH-oekzvaYN9UxZO2LTNgWLbzcfd0',
    authDomain: 'junggu-eapproval.firebaseapp.com',
    projectId: 'junggu-eapproval',
    storageBucket: 'junggu-eapproval.firebasestorage.app',
    messagingSenderId: '330773048470',
    appId: '1:330773048470:web:8b9d8e42afe67dda99e6b7',
  },
  // Firebase 콘솔 > 프로젝트 설정 > 클라우드 메시징 > 웹 푸시 인증서 > 키 쌍
  VAPID_KEY: 'BHBU0wtLxjWzSXKaBYmlDhk2YHODLeQSzRedyM1I-NWwdf39OBcI6aaZQS7sY0Z5rfxVnzjP0v0T6146toF8hLQ',
};
