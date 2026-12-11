"""
NEKO SABER BEAT! (BuzzDemo11) - deterministic promo exporter.
Python stdlib only (run it with Blender's bundled Python) + headless Chrome/Edge (CDP) + ffmpeg.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\5.3\\python\\bin\\python.exe" scripts/capture_promo.py [all|shots|video|cover]

Outputs (promo/):
  shot_1_party_fever.png, shot_2_tutorial.png, shot_3_roguelike_pick.png, shot_4_princess_rescue.png  (720x1280)
  promo_15s_sns_vertical.mp4 (720x1280), promo_15s_sns_wide.mp4 (1280x720)  H.264 yuv420p + baked Web Audio track
  cover_animated_630x500.gif (seamless loop, <= 3.0 MB)
The page is driven in virtual time (window.NSB.step), so every frame is exact regardless of capture speed.
"""
import base64, functools, glob, http.server, json, os, shutil, socket, struct, subprocess, sys, tempfile, threading, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PROMO = os.path.join(ROOT, "promo")
os.makedirs(PROMO, exist_ok=True)

CHROMES = [r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]


def find_ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    for pat in [os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*\ffmpeg*\bin\ffmpeg.exe"), r"C:\ffmpeg\bin\ffmpeg.exe"]:
        hits = glob.glob(pat)
        if hits:
            return hits[0]
    raise RuntimeError("ffmpeg not found")


FFMPEG = find_ffmpeg()


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


# ------------------------------------------------------------------ static server
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".glb": "model/gltf-binary", ".js": "application/javascript"}

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def start_server():
    port = free_port()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(QuietHandler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port


# ------------------------------------------------------------------ tiny websocket client (RFC 6455) for CDP
class WS:
    def __init__(self, url):
        assert url.startswith("ws://")
        hostport, path = url[5:].split("/", 1)
        host, port = hostport.split(":")
        self.s = socket.create_connection((host, int(port)))
        key = base64.b64encode(os.urandom(16)).decode()
        req = f"GET /{path} HTTP/1.1\r\nHost: {hostport}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        self.s.sendall(req.encode())
        resp = b""
        while b"\r\n\r\n" not in resp:
            resp += self.s.recv(4096)
        if b" 101 " not in resp.split(b"\r\n")[0]:
            raise RuntimeError("ws handshake failed: " + resp[:200].decode(errors="ignore"))
        self.buf = resp.split(b"\r\n\r\n", 1)[1]
        self.id = 0

    def _recvn(self, n):
        while len(self.buf) < n:
            chunk = self.s.recv(1 << 20)
            if not chunk:
                raise RuntimeError("ws closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, text):
        data = text.encode()
        hdr = bytearray([0x81])
        n = len(data)
        if n < 126:
            hdr.append(0x80 | n)
        elif n < 65536:
            hdr.append(0x80 | 126); hdr += struct.pack(">H", n)
        else:
            hdr.append(0x80 | 127); hdr += struct.pack(">Q", n)
        mask = os.urandom(4)
        hdr += mask
        self.s.sendall(bytes(hdr) + _mask(data, mask))

    def recv(self):
        msg = b""
        while True:
            b0, b1 = self._recvn(2)
            op, fin = b0 & 0x0F, b0 & 0x80
            n = b1 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._recvn(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._recvn(8))[0]
            payload = self._recvn(n)
            if op == 9:  # ping
                continue
            msg += payload
            if fin:
                return msg.decode()

    def call(self, method, params=None, timeout=300):
        self.id += 1
        mid = self.id
        self.send(json.dumps({"id": mid, "method": method, "params": params or {}}))
        t0 = time.time()
        while True:
            m = json.loads(self.recv())
            if m.get("id") == mid:
                if "error" in m:
                    raise RuntimeError(f"{method}: {m['error']}")
                return m.get("result", {})
            if time.time() - t0 > timeout:
                raise RuntimeError("CDP timeout " + method)


def _mask(data, mask):
    # fast XOR mask for large payloads
    import itertools
    m = (mask * (len(data) // 4 + 1))[:len(data)]
    return (int.from_bytes(data, "big") ^ int.from_bytes(m, "big")).to_bytes(len(data), "big")


# ------------------------------------------------------------------ browser session
class Browser:
    def __init__(self):
        exe = next(p for p in CHROMES if os.path.exists(p))
        self.port = free_port()
        self.prof = tempfile.mkdtemp(prefix="nsb11_chrome_")
        args = [exe, "--headless=new", f"--remote-debugging-port={self.port}", f"--user-data-dir={self.prof}", "--no-first-run",
                "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "--autoplay-policy=no-user-gesture-required",
                "--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11", "--enable-unsafe-swiftshader",
                "--force-device-scale-factor=1", "--window-size=1280,1280", "about:blank"]
        self.proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{self.port}/json/list", timeout=1).read())
                page = next(t for t in tabs if t.get("type") == "page")
                self.ws = WS(page["webSocketDebuggerUrl"])
                break
            except Exception:
                time.sleep(0.2)
        else:
            raise RuntimeError("chrome did not start")
        self.ws.call("Page.enable"); self.ws.call("Runtime.enable")

    def ev(self, expr, await_promise=False, timeout=300):
        r = self.ws.call("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": await_promise}, timeout)
        if r.get("exceptionDetails"):
            raise RuntimeError("JS error: " + json.dumps(r["exceptionDetails"])[:600])
        return r.get("result", {}).get("value")

    def open(self, url, w, h):
        self.ws.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": 1, "mobile": False})
        self.ws.call("Page.navigate", {"url": url})
        for _ in range(600):
            time.sleep(0.1)
            try:
                if self.ev("!!(window.NSB && window.NSB.ready)"):
                    return
            except Exception:
                pass
        raise RuntimeError("page not ready: " + url)

    def shot(self, path, fmt="png"):
        p = {"format": fmt}
        if fmt == "jpeg":
            p["quality"] = 94
        data = self.ws.call("Page.captureScreenshot", p)["data"]
        with open(path, "wb") as f:
            f.write(base64.b64decode(data))

    def close(self):
        try:
            self.ws.call("Browser.close", timeout=5)
        except Exception:
            pass
        time.sleep(0.5)
        self.proc.kill()
        shutil.rmtree(self.prof, ignore_errors=True)


def ff(*args):
    cmd = [FFMPEG, "-y", "-hide_banner", "-loglevel", "error", *args]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("ffmpeg failed: " + r.stderr[-1500:])


# ------------------------------------------------------------------ jobs
def do_shots(b, base):
    names = {1: "shot_1_party_fever.png", 2: "shot_2_tutorial.png", 3: "shot_3_roguelike_pick.png", 4: "shot_4_princess_rescue.png"}
    for n, name in names.items():
        b.open(f"{base}/?shot={n}", 720, 1280)
        time.sleep(0.4)
        b.ev("NSB.render && NSB.render()")
        time.sleep(0.2)
        out = os.path.join(PROMO, name)
        b.shot(out)
        print("[shot]", name, os.path.getsize(out), "bytes", flush=True)


def do_video(b, base, w, h, name, fps=30, seconds=15.0):
    tmp = tempfile.mkdtemp(prefix="nsb11_frames_")
    b.open(f"{base}/?autopro=1&cap=1", w, h)
    n = int(round(fps * seconds))
    t0 = time.time()
    for i in range(n):
        b.ev(f"NSB.step({1.0 / fps})")
        b.shot(os.path.join(tmp, f"f{i:04d}.jpg"), "jpeg")
        if i % 60 == 0:
            print(f"  [{name}] frame {i}/{n}  {time.time() - t0:.1f}s", flush=True)
    wav_b64 = b.ev(f"NSB.audio({seconds})", await_promise=True, timeout=600)
    wav = os.path.join(tmp, "audio.wav")
    with open(wav, "wb") as f:
        f.write(base64.b64decode(wav_b64))
    out = os.path.join(PROMO, name)
    ff("-framerate", str(fps), "-i", os.path.join(tmp, "f%04d.jpg"), "-i", wav, "-t", f"{seconds - 0.1:.2f}",
       "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(fps),
       "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out)
    # representative frames for QA
    qa = os.path.join(ROOT, "promo", "_qa")
    os.makedirs(qa, exist_ok=True)
    for sec in (1, 4, 8.5, 12.8, 14.5):
        src = os.path.join(tmp, f"f{min(n - 1, int(sec * fps)):04d}.jpg")
        shutil.copy(src, os.path.join(qa, f"{os.path.splitext(name)[0]}_{str(sec).replace('.', '_')}s.jpg"))
    shutil.rmtree(tmp, ignore_errors=True)
    print("[video]", name, os.path.getsize(out), "bytes", flush=True)


def do_cover(b, base, fps=15):
    tmp = tempfile.mkdtemp(prefix="nsb11_cover_")
    b.open(f"{base}/?cover=1&cap=1", 630, 500)
    P = 2 * 4 * 60 / 128.0           # 2 bars = 3.75s loop
    X = 0.4                          # crossfade seconds
    NP, NX = int(round(P * fps)), int(round(X * fps))
    for i in range(NP + NX):
        b.shot(os.path.join(tmp, f"c{i:04d}.png"))
        b.ev(f"NSB.step({1.0 / fps})")
    out = os.path.join(PROMO, "cover_animated_630x500.gif")

    def make(colors, dither):
        fc = (f"[0]split[s1][s2];[s1]trim=start_frame={NX},setpts=PTS-STARTPTS[c1];"
              f"[s2]trim=end_frame={NX},setpts=PTS-STARTPTS[c2];"
              f"[c1][c2]xfade=transition=fade:duration={X}:offset={(NP - NX) / fps:.4f},split[o1][o2];"
              f"[o1]palettegen=max_colors={colors}:stats_mode=full[p];[o2][p]paletteuse=dither={dither}")
        ff("-framerate", str(fps), "-i", os.path.join(tmp, "c%04d.png"), "-filter_complex", fc, "-loop", "0", out)
        return os.path.getsize(out)

    size = 0
    for colors, dither in ((192, "bayer:bayer_scale=3"), (128, "bayer:bayer_scale=3"), (96, "bayer:bayer_scale=2"), (64, "bayer:bayer_scale=2")):
        size = make(colors, dither)
        print(f"[cover] colors={colors} -> {size / 1048576:.2f} MB", flush=True)
        if size <= 3.0 * 1048576:
            break
    shutil.copy(os.path.join(tmp, f"c{NX + 10:04d}.png"), os.path.join(PROMO, "_qa", "cover_frame.png"))
    shutil.rmtree(tmp, ignore_errors=True)


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    os.makedirs(os.path.join(PROMO, "_qa"), exist_ok=True)
    srv, port = start_server()
    base = f"http://127.0.0.1:{port}"
    b = Browser()
    try:
        info = b.ev("1")
        if what in ("all", "shots"):
            do_shots(b, base)
        if what in ("all", "cover"):
            do_cover(b, base)
        if what in ("all", "video", "vertical"):
            do_video(b, base, 720, 1280, "promo_15s_sns_vertical.mp4")
        if what in ("all", "video", "wide"):
            do_video(b, base, 1280, 720, "promo_15s_sns_wide.mp4")
    finally:
        b.close()
        srv.shutdown()
    print("DONE")


if __name__ == "__main__":
    main()
