#!/usr/bin/env python3
"""Garmin Golf (TruGolf E6 Connect) TCP :2483 -> TextQL Data App bridge."""

import argparse
import asyncio
import json
import os
import socket
import sys
import urllib.error
import urllib.request

DEFAULT_HOST = "https://textql.textql.com"
DEFAULT_APP_ID = "93f9a96b-8274-40f8-8e44-9bb4ed5ded22"
DEFAULT_PORT = 2483


def lan_address() -> str:
    # UDP connect selects a route without sending a packet.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        try:
            sock.connect(("192.0.2.1", 80))
            return sock.getsockname()[0]
        except OSError:
            return "Your computer's Wi-Fi IP"


def make_rpc_url(host: str) -> str:
    return f"{host.rstrip('/')}/rpc/public/textql.rpc.public.app.AppService/InvokeAppComputeFunction"


def push_shot_sync(
    rpc_url: str,
    api_key: str,
    app_id: str,
    session_name: str,
    club_type: str,
    ball_data: dict,
    club_data: dict,
) -> bool:
    params = {
        "session_name": session_name,
        "club_type": club_type or "Unknown",
        "ball_data": ball_data or {},
        "club_data": club_data or {},
        "raw_json": json.dumps(
            {
                "club_type": club_type or "Unknown",
                "ball_data": ball_data or {},
                "club_data": club_data or {},
            }
        ),
    }
    body = json.dumps(
        {
            "app_id": app_id,
            "function_name": "ingest_shot",
            "params_json": json.dumps(params),
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        rpc_url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "garmin-bridge/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            resp_body = resp.read().decode(errors="replace")
            print(
                f"[textql] OK {resp.status} club={club_type} "
                f"ball_speed={(ball_data or {}).get('BallSpeed')} resp={resp_body[:200]}",
                flush=True,
            )
            return True
    except urllib.error.HTTPError as e:
        print(
            f"[textql] HTTP {e.code}: {e.read().decode(errors='replace')}",
            flush=True,
        )
        return False
    except Exception as e:
        print(f"[textql] error: {e}", flush=True)
        return False


async def messages(reader: asyncio.StreamReader, writer: asyncio.StreamWriter, debug: bool):
    # TCP may split a JSON object or deliver several in one read.
    decoder = json.JSONDecoder()
    pending = b""
    while chunk := await reader.read(4096):
        if debug:
            print(f"[<- garmin] {chunk!r}", flush=True)
        pending += chunk
        # A phone browser can check the same LAN port without an R10.
        if pending.startswith(b"GET / HTTP/") and b"\r\n\r\n" in pending:
            writer.write(
                b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n"
                b"Cache-Control: no-store\r\nConnection: close\r\n\r\n"
                b"Garmin bridge reached. Return to Garmin Golf."
            )
            await writer.drain()
            print("[garmin] browser connection check received", flush=True)
            return
        if len(pending) > 65536:
            raise ValueError("Oversized message")
        while pending:
            pending = pending.lstrip(b" \r\n\t\0")
            if not pending:
                break
            try:
                data = pending.decode()
                obj, end = decoder.raw_decode(data)
            except (UnicodeDecodeError, json.JSONDecodeError):
                break
            pending = data[end:].encode()
            if not isinstance(obj, dict) or not isinstance(obj.get("Type"), str):
                raise ValueError("Invalid message")
            yield obj


async def handle_garmin(
    reader: asyncio.StreamReader,
    writer: asyncio.StreamWriter,
    rpc_url: str,
    api_key: str,
    app_id: str,
    session_name: str,
    debug: bool,
) -> None:
    async def send(kind: str, **fields) -> None:
        payload = json.dumps(dict(Type=kind, **fields), allow_nan=False).encode("utf-8")
        if debug:
            print(f"[-> garmin] {payload.decode()}", flush=True)
        writer.write(payload)
        await writer.drain()

    async def heartbeat() -> None:
        while True:
            await asyncio.sleep(10)
            await send("SimCommand", SubType="Ping")

    ping = None
    club_type = "Unknown"
    ball = club = None
    peer = writer.get_extra_info("peername")
    print("[garmin] connected", peer, flush=True)
    stream = messages(reader, writer, debug)
    try:
        while True:
            msg = await asyncio.wait_for(stream.__anext__(), 40)
            kind = msg["Type"]
            if kind in ("Handshake", "Challenge", "Disconnect"):
                print("[garmin]", peer, kind, flush=True)
            if kind == "Handshake":
                await send(
                    "Handshake",
                    Challenge="",
                    E6Version="",
                    ProtocolVersion="",
                    RequiredProtocolVersion="",
                )
                continue
            if kind == "Challenge":
                await send("Authentication", Success="true")
                if not ping:
                    ping = asyncio.create_task(heartbeat())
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
                shot_ball = dict(ball) if isinstance(ball, dict) else {}
                shot_club = dict(club) if isinstance(club, dict) else {}
                print(f"[garmin] shot club={club_type} ball={shot_ball}", flush=True)
                asyncio.create_task(
                    asyncio.to_thread(
                        push_shot_sync,
                        rpc_url,
                        api_key,
                        app_id,
                        session_name,
                        club_type,
                        shot_ball,
                        shot_club,
                    )
                )
                await send("SimCommand", SubType="Disarm")
                await asyncio.sleep(0.5)
                details = dict(
                    BallData=ball,
                    ClubData=club,
                    BallInHole=False,
                    BallLocation="Fairway",
                    Apex=0,
                    DistanceToPin=0,
                    CarryDeviationAngle=0,
                    TotalDeviationAngle=0,
                    CarryDeviationFeet=0,
                    TotalDeviationFeet=0,
                    CarryDistance=0,
                    TotalDistance=0,
                )
                ball = club = None
                await send("SimCommand", SubType="ShotComplete", Details=details)
                await asyncio.sleep(0.5)
                await send("SimCommand", SubType="Arm")
            await send("ACK", SubType=kind, Details="Success.")
    except StopAsyncIteration:
        pass
    except (OSError, asyncio.TimeoutError, ValueError, RecursionError) as exc:
        print("[garmin] error", peer, repr(exc), flush=True)
    finally:
        if ping:
            ping.cancel()
        writer.close()
        print("[garmin] disconnected", peer, flush=True)


async def serve(args, rpc_url: str) -> None:
    receiver = await asyncio.start_server(
        lambda r, w: handle_garmin(
            r, w, rpc_url, args.api_key, args.app_id, args.session, args.debug
        ),
        "0.0.0.0",
        args.port,
    )
    print(
        f"Garmin Golf   {lan_address()}   port {args.port}\n"
        f"TextQL App    {args.host.rstrip('/')}/app/{args.app_id}",
        flush=True,
    )
    async with receiver:
        await receiver.serve_forever()


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Garmin E6 Connect TCP :2483 -> TextQL Data App bridge"
    )
    parser.add_argument("--host", default=os.environ.get("TEXTQL_HOST", DEFAULT_HOST))
    parser.add_argument("--app-id", default=os.environ.get("TEXTQL_APP_ID", DEFAULT_APP_ID))
    parser.add_argument("--api-key", default=os.environ.get("TEXTQL_API_KEY", ""))
    parser.add_argument("--session", default=os.environ.get("GOLF_SESSION", "Default"))
    parser.add_argument(
        "--port", type=int, default=int(os.environ.get("GARMIN_PORT", str(DEFAULT_PORT)))
    )
    parser.add_argument(
        "--debug", action="store_true", default=os.environ.get("DEBUG", "0") == "1"
    )
    parser.add_argument(
        "--test-shot",
        action="store_true",
        help="Send one sample 7-iron shot to TextQL and exit",
    )
    args = parser.parse_args()

    if not args.api_key:
        print("Error: set TEXTQL_API_KEY or pass --api-key <key>", file=sys.stderr)
        sys.exit(2)

    rpc_url = make_rpc_url(args.host)

    if args.test_shot:
        ok = push_shot_sync(
            rpc_url,
            args.api_key,
            args.app_id,
            args.session,
            "7Iron",
            {
                "BallSpeed": 118.4,
                "LaunchAngle": 16.2,
                "LaunchDirection": -1.4,
                "TotalSpin": 6850,
                "SpinAxis": 3.1,
            },
            {
                "ClubHeadSpeed": 86.0,
                "ClubAngleFace": 0.5,
                "ClubAnglePath": -1.2,
                "AttackAngle": -3.8,
            },
        )
        sys.exit(0 if ok else 1)

    try:
        asyncio.run(serve(args, rpc_url))
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
