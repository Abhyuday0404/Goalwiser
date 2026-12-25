import React, { useEffect, useState } from 'react';

/** Button in the bottom right corner, shown once the top of the page is out of view. */
export default function ToTop() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const check = () => setShown(window.scrollY > 500);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);

  return (
    <button type="button" className={`to-top ${shown ? 'shown' : ''}`} onClick={() => window.scrollTo({ top: 0 })} aria-label="Back to top" title="Back to top">
      <span className="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
    </button>
  );
}
