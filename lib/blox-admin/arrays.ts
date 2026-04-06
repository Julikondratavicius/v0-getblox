export function reorder<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list
  }
  const next = [...list]
  const [removed] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, removed as T)
  return next
}

export function moveUp<T>(list: T[], index: number): T[] {
  if (index <= 0) return list
  return reorder(list, index, index - 1)
}

export function moveDown<T>(list: T[], index: number): T[] {
  if (index >= list.length - 1) return list
  return reorder(list, index, index + 1)
}
