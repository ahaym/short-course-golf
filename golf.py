"""Local golf game and Garmin Golf E6-compatible TCP receiver."""
import asyncio
import json
import os
import socket
from pathlib import Path

import garmin_bridge

PORT = 2483
ROOT = Path(__file__).resolve().parent
# Only serve the game assets. Never resolve a client-supplied filesystem path.
PAGE_ASSETS = {
    b"/": (ROOT / "index.html", "text/html"),
    b"/golf.css": (ROOT / "golf.css", "text/css"),
}


def game_assets():
    assets = PAGE_ASSETS.copy()
    for folder in ("js", "js/courses", "vendor"):
        for script in (ROOT / folder).glob("*.js"):
            assets[b"/" + script.relative_to(ROOT).as_posix().encode()] = (script, "text/javascript")
    return assets


assets = game_assets()
clients = set()
phones = set()


def lan_address():
    # UDP connect selects a route without sending a packet.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        try:
            sock.connect(("192.0.2.1", 80))
            return sock.getsockname()[0]
        except OSError:
            return "Your computer's Wi-Fi IP"


def status():
    return dict(connected=bool(phones), host=lan_address(), port=PORT)


def event(writer, payload):
    writer.write(b"data: " + json.dumps(payload).encode() + b"\n\n")


def publish(payload):
    for client in clients:
        if not client.is_closing():
            event(client, payload)


async def web(reader, writer):
    global assets
    try:
        request = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 5)
        method, target, _ = request.split(b"\r\n", 1)[0].split()
        path = target.partition(b"?")[0] if method == b"GET" else None
        # Pick up new course scripts when the page reloads, keeping the R10 connected.
        if path == b"/":
            assets = game_assets()
        if path in assets:
            asset, mime = assets[path]
            writer.write(f"HTTP/1.1 200 OK\r\nContent-Type: {mime}; charset=utf-8\r\n"
                         "Cache-Control: no-cache\r\nConnection: close\r\n\r\n".encode())
            writer.write(asset.read_bytes())
        elif path == b"/events":
            writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\n"
                         b"Cache-Control: no-cache\r\nConnection: close\r\n\r\n")
            clients.add(writer)
            event(writer, status())
            while not reader.at_eof():
                await writer.drain()
                await asyncio.sleep(5)
                writer.write(b": heartbeat\n\n")
        else:
            writer.write(b"HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n")
        await writer.drain()
    except (ConnectionError, ValueError, asyncio.IncompleteReadError, asyncio.LimitOverrunError, asyncio.TimeoutError):
        pass
    finally:
        clients.discard(writer)
        writer.close()


def normalize(ball, club=None):
    if not isinstance(ball, dict):
        raise ValueError("Missing ball data")
    shot = {}
    for key, field, low, high in [
        ("speed", "BallSpeed", 0.1, 250),
        ("launch", "LaunchAngle", -90, 90),
        ("aim", "LaunchDirection", -90, 90),
        ("spin", "TotalSpin", 0, 30000),
        ("axis", "SpinAxis", -360, 360),
    ]:
        value = ball.get(field)
        if type(value) not in (float, int) or not low <= value <= high:
            raise ValueError(f"Missing or invalid {field}")
        shot[key] = value
    # Garmin reports left-positive tilt, sometimes wrapped into 0..360.
    shot["axis"] = (180 - shot["axis"]) % 360 - 180
    # Face angle is optional. A measured zero is a square face.
    face = club.get("ClubAngleFace") if isinstance(club, dict) else None
    if type(face) in (int, float) and -90 <= face <= 90:
        shot["face"] = face
    return shot


async def messages(reader, writer):
    # TCP may split a JSON object or deliver several in one read.
    decoder = json.JSONDecoder()
    pending = b""
    while chunk := await reader.read(4096):
        pending += chunk
        # A phone browser can check the same LAN port without an R10.
        if pending.startswith(b"GET / HTTP/") and b"\r\n\r\n" in pending:
            writer.write(b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n"
                         b"Cache-Control: no-store\r\nConnection: close\r\n\r\n"
                         b"Garmin receiver reached. Return to Garmin Golf.")
            await writer.drain()
            print("Browser connection check received", flush=True)
            return
        if len(pending) > 65536:
            raise ValueError("Oversized message")
        while pending:
            pending = pending.lstrip(b" \r\n\t\0")
            try:
                data = pending.decode()
                obj, end = decoder.raw_decode(data)
            except (UnicodeDecodeError, json.JSONDecodeError):
                break
            pending = data[end:].encode()
            if not isinstance(obj, dict) or not isinstance(obj.get("Type"), str):
                raise ValueError("Invalid message")
            yield obj


def report_shot(club_type, ball, club):
    key = os.environ.get("TEXTQL_API_KEY", "").strip()
    if not key:
        return
    # Keep network latency off the Garmin handshake and game event loop.
    asyncio.get_running_loop().run_in_executor(
        None, garmin_bridge.push_shot_sync,
        garmin_bridge.make_rpc_url(os.environ.get("TEXTQL_HOST", garmin_bridge.DEFAULT_HOST)),
        key, os.environ.get("TEXTQL_APP_ID", garmin_bridge.DEFAULT_APP_ID),
        os.environ.get("GOLF_SESSION", "Default"), club_type, ball,
        club if isinstance(club, dict) else {},
    )


async def garmin(reader, writer):
    async def send(kind, **fields):
        writer.write(json.dumps(dict(Type=kind, **fields), allow_nan=False).encode())
        await writer.drain()

    async def heartbeat():
        while True:
            await asyncio.sleep(10)
            await send("SimCommand", SubType="Ping")

    ping = None
    club_type = "Unknown"
    ball = club = None
    peer = writer.get_extra_info("peername")
    print("Receiver connection", peer, flush=True)
    stream = messages(reader, writer)
    try:
        while True:
            msg = await asyncio.wait_for(stream.__anext__(), 40)
            kind = msg["Type"]
            if kind in ("Handshake", "Challenge", "Disconnect"):
                print("Garmin", peer, kind, flush=True)
            if kind == "Handshake":
                await send("Handshake", Challenge="", E6Version="", ProtocolVersion="",
                           RequiredProtocolVersion="")
                continue
            if kind == "Challenge":
                await send("Authentication", Success="true")
                if not ping:
                    ping = asyncio.create_task(heartbeat())
                    phones.add(writer)
                    publish(status())
                continue
            if kind == "Disconnect":
                break
            if kind == "Pong":
                continue
            if not ping:
                break
            if kind == "SetClubType":
                club_type = msg.get("ClubType") or club_type
            elif kind == "SetBallData":
                ball = msg.get("BallData")
            elif kind == "SetClubData":
                club = msg.get("ClubData")
            elif kind == "SendShot":
                try:
                    shot = normalize(ball, club)
                    report_shot(club_type, ball, club)
                    print("Shot", shot, flush=True)
                    publish(dict(shot=shot))
                except ValueError as error:
                    publish(dict(error=str(error)))
                await send("SimCommand", SubType="Disarm")
                await asyncio.sleep(.5)
                # The browser owns the simulation. Only acknowledge capture here.
                details = dict(BallData=ball, ClubData=club, BallInHole=False,
                               BallLocation="Fairway", Apex=0, DistanceToPin=0,
                               CarryDeviationAngle=0, TotalDeviationAngle=0,
                               CarryDeviationFeet=0, TotalDeviationFeet=0,
                               CarryDistance=0, TotalDistance=0)
                ball = club = None
                await send("SimCommand", SubType="ShotComplete", Details=details)
                await asyncio.sleep(.5)
                await send("SimCommand", SubType="Arm")
            await send("ACK", SubType=kind, Details="Success.")
    except StopAsyncIteration:
        pass
    except (OSError, asyncio.TimeoutError, ValueError, RecursionError) as exc:
        print("Receiver error", peer, repr(exc), flush=True)
    finally:
        if ping:
            ping.cancel()
            phones.discard(writer)
            publish(status())
        writer.close()


async def main():
    game = await asyncio.start_server(web, "127.0.0.1", 8000)
    receiver = await asyncio.start_server(garmin, "0.0.0.0", PORT)
    print(f"Game   http://127.0.0.1:8000/\nGarmin Golf   {lan_address()}   port {PORT}", flush=True)
    if os.environ.get("TEXTQL_API_KEY", "").strip():
        print("TextQL shot reporting enabled", flush=True)
    async with game, receiver:
        await asyncio.gather(game.serve_forever(), receiver.serve_forever())


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
