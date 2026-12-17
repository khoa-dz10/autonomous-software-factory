from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json
import re
ROOT = Path(__file__).resolve().parent
PROJECTS = ROOT.parent
STAGES = ['Discovery','Requirements','UI UX','Architecture','Implementation','Testing','Release']
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT/'web'),**kw)
    def reply(self,data,status=200):
        body=json.dumps(data).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        if self.path=='/api/projects':
            self.reply([json.loads(p.read_text(encoding='utf-8')) for p in PROJECTS.glob('*/studio-project.json')]); return
        super().do_GET()
    def do_POST(self):
        if self.path!='/api/projects': return self.reply({'error':'Not found'},404)
        try:
            n=int(self.headers.get('Content-Length',0)); assert 0<n<=8192
            d=json.loads(self.rfile.read(n)); name=d['name'].strip(); assert re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,63}',name) and name.lower() not in {'studio','con','prn','aux','nul'} and not re.fullmatch(r'(com|lpt)[1-9]',name.lower())
            target=PROJECTS/name; target.mkdir(exist_ok=False)
            for folder in ['docs','src','tests','design','release']: (target/folder).mkdir()
            data={'name':name,'goal':str(d.get('goal',''))[:2000],'stages':STAGES,'stage':0}
            (target/'studio-project.json').write_text(json.dumps(data,indent=2),encoding='utf-8')
            (target/'docs'/'requirements.md').write_text('# '+name+'\n\n'+data['goal'],encoding='utf-8'); self.reply(data,201)
        except (ValueError,KeyError,AssertionError,FileExistsError,TypeError,AttributeError): self.reply({'error':'Invalid or existing project'},400)
if __name__=='__main__': ThreadingHTTPServer(('127.0.0.1',8765),Handler).serve_forever()
