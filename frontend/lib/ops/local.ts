/**
 * Is this request from the laptop itself? Used by proxy.ts to hide /ops (the status page) from the tunnel.
 * Through ngrok the Host is the ngrok domain and X-Forwarded-For carries the phone's address; on the laptop the Host is
 * localhost and any X-Forwarded-For is loopback (Next fills it in itself). Anything else is treated as remote.
 */
const LOCAL_HOST = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;
const LOOPBACK_IP = /^(?:127(?:\.\d{1,3}){3}|::1|::ffff:127(?:\.\d{1,3}){3})$/i;

export function isLocalRequest(h: { get(name: string): string | null }): boolean {
  const host = h.get("host") ?? "";
  const fwdHost = h.get("x-forwarded-host");
  const xff = h.get("x-forwarded-for");
  return (
    LOCAL_HOST.test(host) &&
    (!fwdHost || LOCAL_HOST.test(fwdHost)) &&
    (!xff || xff.split(",").every((ip) => LOOPBACK_IP.test(ip.trim())))
  );
}
