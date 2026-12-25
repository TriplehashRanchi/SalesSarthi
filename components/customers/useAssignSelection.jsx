'use client';
// Pick customers in a folder list and assign them to staff (admin), the same way as on "All Customers".
// rows: the customers in the list ({ id, full_name, user_id, assigned_to_name }). onDone: after an assignment is saved.
import { useEffect, useRef, useState } from 'react';
import AssignCustomersModal from './AssignCustomersModal';

export default function useAssignSelection({ rows, onDone }) {
  const [ids, setIds] = useState([]);
  const [assigning, setAssigning] = useState(null); // null | the customers in the popup
  const timer = useRef(null);
  const longPressed = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Someone who left the list (removed, taken out) is no longer picked.
  const selected = rows.filter((r) => ids.includes(r.id));
  const isSelected = (id) => selected.some((r) => r.id === id);
  const toggle = (id) => setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const clear = () => setIds([]);

  // Header checkbox for the rows on screen: ticks them all, or unticks them if all are ticked.
  const allOf = (list) => {
    const shown = list.map((r) => r.id);
    const picked = shown.filter((id) => ids.includes(id)).length;
    return {
      checked: shown.length > 0 && picked === shown.length,
      indeterminate: picked > 0 && picked < shown.length,
      onChange: () => setIds((prev) => (picked === shown.length ? prev.filter((id) => !shown.includes(id)) : [...new Set([...prev, ...shown])])),
    };
  };

  // Phone: press and hold a card to start picking; after that a tap picks. A normal tap runs open().
  const cancelPress = () => clearTimeout(timer.current);
  const cardProps = (id, open) => ({
    onTouchStart: () => {
      longPressed.current = false;
      cancelPress();
      timer.current = setTimeout(() => {
        longPressed.current = true;
        if (navigator.vibrate) navigator.vibrate(30);
        setIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      }, 500);
    },
    onTouchMove: cancelPress,
    onTouchEnd: cancelPress,
    onTouchCancel: cancelPress,
    onContextMenu: (e) => e.preventDefault(),
    onClick: () => {
      if (longPressed.current) longPressed.current = false; // the click that ends a long press
      else if (selected.length) toggle(id);
      else open();
    },
  });

  const modal = (
    <AssignCustomersModal
      opened={!!assigning}
      customers={assigning || []}
      onClose={() => setAssigning(null)}
      onDone={() => {
        clear();
        onDone?.();
      }}
    />
  );

  return { count: selected.length, isSelected, toggle, clear, allOf, cardProps, assignSelected: () => setAssigning(selected), assignOne: (row) => setAssigning([row]), modal };
}
