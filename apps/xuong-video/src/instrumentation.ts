// Khởi động studio (anh 30/11/2026: phần chữ phải tự chạy, deploy giữa chừng không được làm chết việc nền):
// việc nền đăng ký chạy tiếp (viec-nen.ts › dangKyChayTiep) mà còn dở từ lần chạy trước → chạy tiếp dưới tên người đã bấm.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  setTimeout(async () => {
    try {
      const { getDb } = await import('@mos2/db');
      await import('./lib/actions-studio2');   // nạp để các việc đăng ký chạy tiếp
      const { chayTiepViecNgat } = await import('./lib/viec-nen');
      const db = getDb(); if (!db) return;
      const n = await chayTiepViecNgat(db);
      if (n) console.log(`[khởi động] chạy tiếp ${n} việc nền bị ngắt`);
    } catch (e) { console.error('[khởi động] chạy tiếp việc nền', e); }
  }, 8000);
}
