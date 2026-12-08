"""Run from any directory with Python, ReportLab and Pillow installed."""
from pathlib import Path
import json, re
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.utils import simpleSplit

ev = Path(__file__).resolve().parent
root = ev.parent
api = json.loads((ev/'api-results.json').read_text(encoding='utf-8-sig'))
sizes = json.loads((ev/'bundles.json').read_text(encoding='utf-8-sig'))
W,H=landscape(A4)
pdf=canvas.Canvas(str(root/'24DCE065_SetA_Report.pdf'),pagesize=(W,H))
pdf.setTitle('SwiftParcel | ITUE301 Set A | 24DCE065')
ink='#173640'
def line(x,y,s,size=13,font='Helvetica',color=ink):
    pdf.setFillColor(HexColor(color));pdf.setFont(font,size);pdf.drawString(x,y,s)
def start(title):
    line(40,H-35,'CHARUSAT  /  DEPSTAR                                      ITUE301  /  SET A',10,'Helvetica-Bold','#16756b')
    line(40,H-82,title,27,'Helvetica-Bold')
    line(40,22,'Mahavir Makwana  /  24DCE065',9)
    line(W-80,22,str(pdf.getPageNumber()),10)
def paragraph(s,y):
    for row in simpleSplit(s,'Helvetica',13,W-85):
        line(40,y,row);y-=20
    return y-12
def figure(name,title,caption):
    start(title); img=ImageReader(str(ev/name));w,h=img.getSize();ratio=min((W-80)/w,(H-165)/h)
    pdf.drawImage(img,40+(W-80-w*ratio)/2,70,width=w*ratio,height=h*ratio)
    line(40,45,caption,10);pdf.showPage()
start('SwiftParcel')
line(40,H-135,'Courier Booking & Tracking System',31,'Helvetica-Bold','#08766b')
line(40,H-205,'ITUE301 - Advanced Web Development Frameworks',20)
line(40,H-239,'Open-Book Practical Examination  /  Set A',17)
line(40,H-320,'Mahavir Makwana',20,'Helvetica-Bold');line(40,H-349,'24DCE065',17)
paragraph('Customers book and track shipments across regional hubs. Agents advance delivery status and manage hub availability. MongoDB persists shipment records and the API calculates the authoritative charge.',155)
pdf.showPage()
figure('my-parcels.png','Customer shipment dashboard','Production React UI with saved parcels, status filter, service types and charges.')
figure('compass-parcel.png','MongoDB storage','Compass inspection of swiftparcelDB.Parcel after booking and agent updates.')
start('Production bundles and hub latency')
line(40,465,'Build configuration',14,'Helvetica-Bold');line(300,465,'Main JavaScript (raw bytes)',14,'Helvetica-Bold')
line(40,437,'Static import');line(300,437,str(sizes['staticMain']['Length']))
line(40,413,'Lazy import');line(300,413,str(sizes['lazyMain']['Length']))
paragraph(f"Main bundle reduction {sizes['reductionPercent']}%. Separate chunk {sizes['agent']['Name']} ({sizes['agent']['Length']} bytes).",370)
line(40,312,'Trial',14,'Helvetica-Bold');line(170,312,'MISS (ms)',14,'Helvetica-Bold');line(310,312,'HIT (ms)',14,'Helvetica-Bold')
for i,row in enumerate(api['cache']+[{'trial':'Average',**api['average']}]):
    y=282-i*25;line(40,y,str(row['trial']));line(170,y,str(row['missMs']));line(310,y,str(row['hitMs']))
paragraph('Node Fetch measured elapsed time through JSON decoding. Each pair started with an agent PATCH and both response headers were verified. Cache hits had a lower mean across these three local trials.',154)
pdf.showPage()
for name,title,cap in [('build-output.png','Production build output','Screenshot of the actual Vite build transcript.'),('notification-console.png','Asynchronous notification','Selected lines from the recorded server console in original order.'),('devtools-slow-3g.png','Agent bundle on demand','Chrome DevTools Network captured against the production preview.'),('postman-201.png','Successful booking','Postman response to POST /parcels.'),('postman-400.png','Request validation','Postman error response.'),('postman-miss.png','Hub cache miss','Response headers in Postman.'),('postman-hit.png','Hub cache hit','Response headers in Postman.')]:
    figure(name,title,cap)
start('Verification and evidence status')
y=paragraph(f"{len(api['passed'])} API checks and 11 browser workflow checks passed. The test suite used an isolated MongoDB database. The browser used the production build and live demo database.",465)
y=paragraph(f"Booking returned HTTP {api['booking']['status']} in {api['booking']['ms']} ms with charge INR 135. Duplicate registration returned HTTP {api['duplicate']['status']}. The server transcript confirms the request finished before notification completion.",y)
paragraph('Postman returned HTTP 201 for the express booking and HTTP 400 for a zero-weight parcel. The hub response headers show a cache MISS followed by a HIT.',y)
pdf.showPage();pdf.save()
