import { useCallback, useRef, useState } from 'react';

// Column header sort cycle: 1st click ascending, 2nd descending, 3rd back to the table's default order.
// Returns [sortStatus, setSortStatus, onSortStatusChange]; give the last one to <DataTable>.
/**
 * @template T
 * @param {T} initial
 * @returns {[T, (value: T) => void, (value: T) => void]}
 */
export default function useSortStatus(initial) {
  const initialRef = useRef(initial);
  const [sortStatus, setSortStatus] = useState(initial);

  const onSortStatusChange = useCallback((next) => {
    setSortStatus((prev) => {
      const { columnAccessor } = initialRef.current;
      // The default column has nothing else to fall back to, so it just flips between the two.
      const thirdClick = next.columnAccessor === prev.columnAccessor
        && prev.direction === 'desc'
        && prev.columnAccessor !== columnAccessor;
      return thirdClick ? initialRef.current : next;
    });
  }, []);

  return [sortStatus, setSortStatus, onSortStatusChange];
}
