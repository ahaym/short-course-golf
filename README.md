# Augusta Par 3 · Hole 01

Run `python3 golf.py` with Python 3.9+ and open http://127.0.0.1:8000/ on the same computer. Leave the terminal running while you play. Ctrl+C stops the server. Opening AugustaGolf.html directly still works for manual play.

## Connect your Approach R10

1. Pair the R10 with Garmin Golf on your phone. Put the phone and computer on the same trusted Wi-Fi network.
2. In Garmin Golf, choose the R10's TruGolf E6 Connect option and **Play on PC**. Enter the computer's LAN address printed in the terminal and port **2483**. Test the connection, then start play and keep Garmin Golf active.
3. Wait for **Ready for shot** in the game and confirm the radar itself is ready. Hit along the R10 alignment line to aim at the pin. To change your virtual target, use negative degrees for left or positive for right. The game adds the reported launch direction to that target.
4. Wait for each animation to finish. Shots during replay, manual mode or after the hole ends are ignored. Use **Use manual** for short chips the radar misses. Landing and stopping on the green triggers the original expected-putts scoring. **Play again** returns to the tee.

The R10 panel shows the reported launch values with spin axis converted to right-positive degrees. The browser calculates flight and ground results. Read distances and scores in the browser. The phone receives a shot completion acknowledgement with placeholder distances.

## Troubleshooting

If the app can't connect, allow Python to receive incoming TCP on port 2483, grant Garmin Golf local network access, and check that guest Wi-Fi isolation or a VPN isn't blocking the connection. If the printed IP belongs to a VPN, use the computer's Wi-Fi IPv4 address. The receiver accepts unauthenticated shots on all IPv4 interfaces. Keep it on a trusted LAN and avoid port forwarding.

This is an unofficial integration. See [Garmin's setup guide](https://support.garmin.com/en-US/?faq=8WvjbznynK8WHhmkhwHs48) and the [community R10 adapter](https://github.com/mholow/gsp-r10-adapter/blob/main/src/connections/R10Connection.cs) for the connection workflow and message conventions.
