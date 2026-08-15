import { useEffect, useRef, useState } from "react";
import type { NetworkInterface } from "@/types/system";

export interface InterfaceRates {
  name: string;
  rxBytesPerSec: number;
  txBytesPerSec: number;
}

/**
 * Compute per-second network transfer rates by comparing successive samples.
 * The first sample establishes a baseline and reports zero rates.
 */
export function useNetworkRates(interfaces: NetworkInterface[] | null): InterfaceRates[] {
  const previous = useRef<{ ts: number; rx: number; tx: number } | null>(null);
  const [rates, setRates] = useState<InterfaceRates[]>([]);

  useEffect(() => {
    if (!interfaces || interfaces.length === 0) {
      setRates([]);
      return;
    }
    const now = performance.now();
    const rxTotal = interfaces.reduce((sum, i) => sum + i.rxBytes, 0);
    const txTotal = interfaces.reduce((sum, i) => sum + i.txBytes, 0);

    const prev = previous.current;
    if (prev) {
      const elapsedSec = Math.max((now - prev.ts) / 1000, 0.001);
      const rxRate = Math.max(0, (rxTotal - prev.rx) / elapsedSec);
      const txRate = Math.max(0, (txTotal - prev.tx) / elapsedSec);
      setRates([
        {
          name: "All interfaces",
          rxBytesPerSec: rxRate,
          txBytesPerSec: txRate,
        },
      ]);
    } else {
      setRates([{ name: "All interfaces", rxBytesPerSec: 0, txBytesPerSec: 0 }]);
    }

    previous.current = { ts: now, rx: rxTotal, tx: txTotal };
  }, [interfaces]);

  return rates;
}
