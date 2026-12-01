#!/usr/bin/env python3
#
#  serve.py
#  FairShare web
#
#  Tiny local web server for development.
#  Unlike "python3 -m http.server" it tells the browser NOT to cache files,
#  so every edit shows up when you refresh the page.
#
#  Run it inside the web folder:   python3 serve.py
#  Then open:                      http://localhost:5173   (add ?demo=1 for sample data)
#

import http.server
import socketserver

PORT = 5173


class NoCacheHandler( http.server.SimpleHTTPRequestHandler ):

    def end_headers( self ):
        self.send_header( "Cache-Control", "no-store" )
        super().end_headers()


socketserver.TCPServer.allow_reuse_address = True

with socketserver.TCPServer( ( "127.0.0.1", PORT ), NoCacheHandler ) as server:
    print( f"FairShare web running at http://localhost:{PORT}" )
    server.serve_forever()
