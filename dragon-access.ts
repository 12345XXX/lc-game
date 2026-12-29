import { fleet, carIndex } from "./garage.ts";

export function dragonGate(pin: string | undefined) {
  const attempts = new Map<string, { until: number; errors: number }>();
  return (car: unknown, value: unknown, address: string, now = Date.now()) => {
    if (fleet[carIndex(car)].kind !== "dragon") return "";
    if (!pin || !/^\d{4}$/.test(pin)) return "金龙口令暂未配置";
    const prev = attempts.get(address);
    const entry =
      prev && prev.until > now ? prev : { until: now + 60000, errors: 0 };
    if (entry.errors >= 5) return "尝试次数过多，请稍后再试";
    if (typeof value !== "string" || value !== pin) {
      if (!prev)
        for (const [key, item] of attempts)
          if (item.until <= now) attempts.delete(key);
      entry.errors++;
      attempts.set(address, entry);
      return "金龙口令错误，请重新输入";
    }
    attempts.delete(address);
    return "";
  };
}
