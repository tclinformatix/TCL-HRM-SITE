'use client';

import { useState, useEffect } from 'react';

const DEFAULT_WIDTH = 1200;
const DEFAULT_HEIGHT = 800;

const useViewPort = () => {
  // Deterministic initial dimensions keep SSR and initial client hydration identical.
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [height, setHeight] = useState(DEFAULT_HEIGHT);

  useEffect(() => {
    const handleWindowResize = () => {
      setWidth(window.innerWidth);
      setHeight(window.innerHeight);
    };
    handleWindowResize();
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  return {
    width,
    height,
  };
};

export default useViewPort;