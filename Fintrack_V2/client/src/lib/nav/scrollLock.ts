/** Ref-counted lock: `apply(true)` on the first holder, `apply(false)` when the last one lets go. */
export function createScrollLock(apply: (locked: boolean) => void) {
  let n = 0;
  return {
    lock(): () => void {
      if (n++ === 0) apply(true);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        if (--n === 0) apply(false);
      };
    },
  };
}
