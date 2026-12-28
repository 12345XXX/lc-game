import { networkInterfaces } from "node:os";

// Only an explicit --lan launch of the built game may bind a private interface.
export function lanAddress(
  requested: string | undefined,
  addresses = Object.values(networkInterfaces())
    .flat()
    .filter((a) => a?.family === "IPv4" && !a.internal)
    .map((a) => a.address),
) {
  const choices = addresses.filter((a) =>
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a),
  );
  if (requested && choices.includes(requested)) return requested;
  if (!requested && choices.length === 1) return choices[0];
  if (!choices.length) throw new Error("没有可用的局域网 IPv4 地址");
  throw new Error("请在 --lan 后指定一个本机地址 " + choices.join(" / "));
}
