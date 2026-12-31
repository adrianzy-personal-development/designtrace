import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTS = new Set(['localhost', 'localhost.localdomain']);
const BLOCKED_SUFFIXES = ['.local', '.internal', '.localhost', '.lan', '.home', '.corp'];

const blocklist = new net.BlockList();
const V4: Array<[string, number]> = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];
for (const [addr, prefix] of V4) blocklist.addSubnet(addr, prefix, 'ipv4');
blocklist.addAddress('::', 'ipv6');
blocklist.addAddress('::1', 'ipv6');
blocklist.addSubnet('fc00::', 7, 'ipv6');
blocklist.addSubnet('fe80::', 10, 'ipv6');
blocklist.addSubnet('fec0::', 10, 'ipv6');
blocklist.addSubnet('ff00::', 8, 'ipv6');
blocklist.addSubnet('2001:db8::', 32, 'ipv6');
blocklist.addSubnet('64:ff9b::', 96, 'ipv6');

export async function validateRemoteUrl(raw: string): Promise<URL> {
  let input = raw.trim();
  if (!input) throw new Error('URL kosong. Isi dengan alamat website.');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) input = `https://${input}`;

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error('URL tidak valid. Contoh: https://example.com');
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Hanya http/https yang diizinkan.');
  }
  if (url.username || url.password) {
    throw new Error('URL dengan credentials tidak diizinkan.');
  }

  let host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (host.startsWith('[') && host.endsWith(']')) host = host.slice(1, -1);

  if (!host) throw new Error('Host tidak valid.');
  if (BLOCKED_HOSTS.has(host) || BLOCKED_SUFFIXES.some(s => host.endsWith(s))) {
    throw new Error('Host lokal/internal tidak diizinkan.');
  }

  let addresses: string[];
  if (net.isIP(host)) {
    addresses = [host];
  } else {
    try {
      addresses = (await dns.lookup(host, { all: true })).map(({ address }) => address);
    } catch {
      throw new Error('Domain tidak ditemukan. Cek lagi penulisan URL.');
    }
  }

  if (!addresses.length || addresses.some(isPrivate)) {
    throw new Error('IP private/internal tidak dapat dipindai.');
  }

  return url;
}

function unmapV4(ip: string): string | null {
  const lower = ip.toLowerCase();
  const dotted = lower.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (dotted) return dotted[1];
  const hex = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) {
    const a = parseInt(hex[1], 16);
    const b = parseInt(hex[2], 16);
    return `${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`;
  }
  return null;
}

export function isPrivate(ip: string): boolean {
  if (net.isIPv4(ip)) return blocklist.check(ip, 'ipv4');
  if (net.isIPv6(ip)) {
    const mapped = unmapV4(ip);
    if (mapped) return blocklist.check(mapped, 'ipv4');
    return blocklist.check(ip, 'ipv6');
  }
  return true;
}
