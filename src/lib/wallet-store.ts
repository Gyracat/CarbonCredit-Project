import { useEffect, useState } from "react";

const KEY = "carbonmaps_wallet_v1";
const EVENT = "carbonmaps:wallet-change";

function read(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY);
}

function emit() {
  window.dispatchEvent(new Event(EVENT));
}

export function generateFakeAddress(): string {
  const hex = "0123456789abcdef";
  let out = "0x";
  for (let i = 0; i < 40; i++) out += hex[Math.floor(Math.random() * 16)];
  return out;
}

export function connectWallet(): string {
  const addr = generateFakeAddress();
  window.localStorage.setItem(KEY, addr);
  emit();
  return addr;
}

export function disconnectWallet() {
  window.localStorage.removeItem(KEY);
  emit();
}

export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => {
    setAddress(read());
    const handler = () => setAddress(read());
    window.addEventListener(EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);
  return address;
}

export function shortAddress(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}