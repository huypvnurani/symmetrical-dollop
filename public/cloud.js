// Lưu tiến trình lên Firestore: saves/{mã tiệm}; bảng xếp hạng: board/{SHA-256 của mã tiệm}. Không có mạng / chưa có config → game vẫn chạy bằng bản lưu trên máy.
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
    return { F, db, uid: () => auth.currentUser.uid, ref: (code) => F.doc(db, 'saves', code) };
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

// ---------- bảng xếp hạng ----------
export const BOARD_PAGE = 50; export const BOARD_CAP = 1000; // luật Firestore chỉ cho đếm / liệt kê tối đa 1000
export async function boardId(code) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('');
}
// Gọi sau push(): luật so doanh thu với bản lưu trên mây
export async function pushBoard(code, { name, earned, lv, branch }) {
  const [{ F, db, uid }, id] = await Promise.all([connect(), boardId(code)]);
  const b = F.writeBatch(db);
  b.set(F.doc(db, 'boardKeys', uid()), { code });
  b.set(F.doc(db, 'board', id), { name, earned, lv, branch, at: F.serverTimestamp() });
  await b.commit();
}
// Một trang bảng xếp hạng, doanh thu cao xuống thấp; after = `last` của trang trước
export async function boardPage(after) {
  const { F, db } = await connect();
  const s = await F.getDocs(F.query(F.collection(db, 'board'), F.orderBy('earned', 'desc'), ...(after ? [F.startAfter(after)] : []), F.limit(BOARD_PAGE)));
  return { rows: s.docs.map((d) => ({ id: d.id, ...d.data() })), last: s.docs.length === BOARD_PAGE ? s.docs.at(-1) : null };
}
// → { total, above }: tổng số tiệm và số tiệm có doanh thu cao hơn (đếm tối đa BOARD_CAP)
export async function boardCount(earned) {
  const { F, db } = await connect(); const c = F.collection(db, 'board');
  const n = async (...q) => (await F.getCount(F.query(c, ...q, F.limit(BOARD_CAP)))).data().count;
  const [total, above] = await Promise.all([n(), n(F.where('earned', '>', earned))]);
  return { total, above };
}
