// Count trusted hops from the application, never from the client-supplied left edge.
export function clientAddress(headers: Headers, peer?: string) {
  const hops = Number(process.env.TRUSTED_PROXY_HOPS ?? 1);
  const chain = headers.get('x-forwarded-for')?.split(',') || [];
  const value = Number.isInteger(hops) && hops > 0 && hops <= 10
    ? chain.at(-hops)?.trim() || (hops === 1 ? headers.get('x-real-ip')?.trim() : undefined)
    : peer;
  const ip = value?.replace(/^::ffff:/i, '');
  if (!ip || !/^[0-9a-f:.]{2,45}$/i.test(ip)) return 'anonymous';
  return ip === '::1' || ip === '0:0:0:0:0:0:0:1' ? '127.0.0.1' : ip;
}
