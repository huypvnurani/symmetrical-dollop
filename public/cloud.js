// Lưu tiến trình lên Firestore: saves/{mã tiệm}. Không có mạng / chưa có config → game vẫn chạy bằng bản lưu trên máy.
const V = 'https://www.gstatic.com/firebasejs/12.6.0/';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 ký tự, bỏ I O 0 1 cho dễ đọc

export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ABC[b % 32]).join('');
export const showCode = (c) => c.replace(/(.{4})(?=.)/g, '$1-');
export const cleanCode = (s) => { const c = s.toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-HJ-NP-Z2-9]{12}$/.test(c) ? c : null; };

let ready = null;
function connect() {
  ready ||= (async () => {
    const [{ firebaseConfig }, { initializeApp }, A, F] = await Promise.all([
      import('./firebase-config.js'), import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore-lite.js')]);
    const app = initializeApp(firebaseConfig);
    const auth = A.getAuth(app);
    await auth.authStateReady();
    if (!auth.currentUser) await A.signInAnonymously(auth);
    const db = F.getFirestore(app);
    return { F, ref: (code) => F.doc(db, 'saves', code) };
  })().catch((e) => { ready = null; throw e; }); // lỗi thì lần sau thử lại
  return ready;
}

// → bản lưu trên mây, hoặc null nếu mã chưa có. Lỗi mạng thì throw.
export async function pull(code) {
  const { F, ref } = await connect();
  const s = await F.getDoc(ref(code));
  return s.exists() ? JSON.parse(s.data().data) : null;
}
export async function push(code, save) {
  const { F, ref } = await connect();
  await F.setDoc(ref(code), { earned: save.earned, data: JSON.stringify(save), at: F.serverTimestamp() });
}
