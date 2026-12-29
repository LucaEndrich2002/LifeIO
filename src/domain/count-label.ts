export function countLabel(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}
