import React, { useEffect, useState } from "react";
import emblem from "../web/emblem.png";

export default function Splash() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 2000);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="gl-splash" aria-hidden="true">
      <i />
      <i />
      <img src={emblem} alt="" />
    </div>
  );
}
