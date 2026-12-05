// XOAY MẪU (anh 05/12/2026: "mỗi lần sx bắt buộc phải đa dạng mẫu. Sau tao thêm 10000000 mẫu mày cũng phải chọn đa dạng giữa chúng. Cấm chỉ dùng 1 mẫu xuyên suốt").
// Thuần, không phụ thuộc số mẫu: lấy mẫu ÍT DÙNG NHẤT trong các lượt gần đây của cùng máy; hoà thì mẫu lâu chưa dùng nhất; vẫn hoà thì theo thứ tự sổ.
// Thêm mẫu mới vào sổ = mẫu đó có 0 lượt → được chọn ngay các lượt kế, cả sổ rải đều mà không phải sửa gì ở đây.

/** `ganDay`: mẫu các lượt trước của cùng máy, MỚI NHẤT TRƯỚC (null / mẫu đã bỏ khỏi sổ thì bỏ qua). */
export function xoayMau<T extends string>(ds: readonly T[], ganDay: readonly (string | null | undefined)[]): T {
  if (!ds.length) throw new Error('xoayMau: sổ mẫu rỗng');
  const co = new Set<string>(ds), luot = ganDay.filter((x): x is T => !!x && co.has(x));
  let tot = ds[0]!, totDem = Infinity, totCach = -1;
  for (const m of ds) {
    const dem = luot.filter((x) => x === m).length, i = luot.indexOf(m), cach = i < 0 ? Infinity : i;   // cach lớn = lâu chưa dùng
    if (dem < totDem || (dem === totDem && cach > totCach)) { tot = m; totDem = dem; totCach = cach; }
  }
  return tot;
}
