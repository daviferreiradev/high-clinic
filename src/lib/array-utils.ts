/**
 * Utility function to move an item from one position to another in an array
 */
export function arrayMove<T>(array: T[], from: number, to: number): T[] {
  const newArray = array.slice();
  newArray.splice(to < 0 ? newArray.length + to : to, 0, newArray.splice(from, 1)[0]);
  return newArray;
}

/**
 * Utility function to insert an item at a specific position in an array
 */
export function arrayInsert<T>(array: T[], index: number, item: T): T[] {
  const newArray = array.slice();
  newArray.splice(index, 0, item);
  return newArray;
}

/**
 * Utility function to remove an item at a specific position in an array
 */
export function arrayRemove<T>(array: T[], index: number): T[] {
  const newArray = array.slice();
  newArray.splice(index, 1);
  return newArray;
}
