// 대구중구지역사회보장협의체 전자결재시스템 - 설정
// 비어 있으면 "체험 모드"로 열립니다. (데이터는 이 기기에만 임시 저장)
self.APP_CONFIG = {
  TITLE: '대구중구지역사회보장협의체 전자결재시스템',
  SHORT_TITLE: '협의체 전자결재',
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
