"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

interface Props {
  value: string;
  height?: number;
  width?: number;
  fontSize?: number;
}

export default function BarcodeSvg({
  value,
  height = 42,
  width = 1.6,
  fontSize = 12,
}: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        lineColor: "#0f172a",
        width,
        height,
        displayValue: true,
        fontSize,
        margin: 4,
      });
    } catch (err) {
      console.error("Barcode render error:", err);
    }
  }, [value, height, width, fontSize]);

  return <svg ref={svgRef} className="max-w-full" />;
}
