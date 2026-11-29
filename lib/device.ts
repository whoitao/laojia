// 触屏/移动端降级判定：主指针为 coarse 视为移动端
export function isCoarsePointer() {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}