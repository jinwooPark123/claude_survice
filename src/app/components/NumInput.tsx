"use client";

import { useState, useEffect } from "react";
import { fmt } from "@/lib/utils";

export default function NumInput({
  value,
  onChange,
  placeholder = "0",
  className = "",
}: {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  className?: string;
}) {
  const [raw, setRaw] = useState(value > 0 ? fmt(value) : "");

  useEffect(() => {
    setRaw(value > 0 ? fmt(value) : "");
  }, [value]);

  return (
    <input
      type="text"
      inputMode="numeric"
      value={raw}
      placeholder={placeholder}
      onChange={(e) => {
        const s = e.target.value.replace(/[^0-9]/g, "");
        const n = parseInt(s, 10) || 0;
        setRaw(s ? fmt(n) : "");
        onChange(n);
      }}
      className={className}
    />
  );
}
