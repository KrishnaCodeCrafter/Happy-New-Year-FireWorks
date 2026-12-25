const $=id=>document.getElementById(id);
const clean=s=>Array.from((s||'').replace(/\s+/g,' ').trim()).slice(0,20).join('');
/* link: #to=Name&from=Name&theme=newyear */
function param(k){const m=location.hash.match(new RegExp('[#&]'+k+'=([^&]*)'));if(!m)return'';try{return clean(decodeURIComponent(m[1]))}catch(e){return clean(m[1])}}
let NAME=param('to'),FROM=param('from'),NY=param('theme')==='newyear';
const cv=$('c'),g=cv.getContext('2d');g.scale(2,2);
const CW=4,CH=5,COLS=120,ROWS=126,TAU=Math.PI*2;
const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rnd=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};

/* shapes are painted on a tiny canvas (1px = 1 character cell), then redrawn as characters */
const low=mk(COLS,ROWS),l=low.getContext('2d',{willReadFrequently:true});
const atlas={};
function glyph(ch,col){const k=ch+col;if(!atlas[k]){const a=mk(8,10),x=a.getContext('2d');x.font='bold 11px monospace';x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;x.fillText(ch,4,5);atlas[k]=a}return atlas[k]}
function sample(){const d=l.getImageData(0,0,COLS,ROWS).data,out=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const i=(y*COLS+x)*4;if(d[i+3]<110)continue;const q=v=>Math.min(255,Math.round(v/24)*24);out.push({x,y,col:`rgb(${q(d[i])},${q(d[i+1])},${q(d[i+2])})`,lum:(d[i]+d[i+1]+d[i+2])/3})}return out}
const RAMP=':-=+*#%@';
function paint(ctx,cells,alpha){for(const c of cells){const a=alpha?alpha(c):1;if(a<=0)continue;ctx.globalAlpha=a;ctx.drawImage(glyph(RAMP[Math.min(7,c.lum/32|0)],c.col),c.x*CW,c.y*CH,CW+.6,CH+.6)}ctx.globalAlpha=1}
const poly=(p,col)=>{l.fillStyle=col;l.beginPath();p.forEach(([x,y],i)=>i?l.lineTo(x,y):l.moveTo(x,y));l.fill()};
const oval=(x,y,rx,ry,col)=>{l.fillStyle=col;l.beginPath();l.ellipse(x,y,rx,ry,0,0,TAU);l.fill()};
const box=(x,y,w,h,col)=>{l.fillStyle=col;l.fillRect(x,y,w,h)};

/* room: drawn once */
const TREE=[[44,10,62],[54,15,78],[68,19,94],[82,23,112]]; /* apex y, half width, base y */
function makeRoom(){l.clearRect(0,0,COLS,ROWS);
 box(0,0,COLS,ROWS,'#1c1012');box(0,114,COLS,12,'#3a2216');for(let x=0;x<COLS;x+=14)box(x,114,1,12,'#22130c');
 box(5,8,48,66,'#8a5434');box(8,11,42,60,'#18204e');box(28,11,2,60,'#8a5434');box(8,40,42,2,'#8a5434');box(3,73,52,3,'#a0653f');
 oval(39,22,5,5,'#f4eec8');
 for(let i=0;i<9;i++){const x=8+i*5,h=8+rnd(i)*14;box(x,71-h,4,h,'#2a3460');for(let j=0;j<5;j++)if(rnd(i,j+3)>.45)box(x+1+(j%2)*2,73-h+j*3,1,1,'#f0c860')}
 box(93,110,7,8,'#6a3a1c');
 [...TREE].reverse().forEach(([t,w,b])=>{poly([[96,t],[96+w,b],[96-w,b]],'#1f7a42');poly([[96,t],[96,b],[96-w,b]],'#2a9455');
  for(let x=96-w+2;x<96+w;x+=5)poly([[x-3,b-1],[x+3,b-1],[x,b+4]],'#1f7a42')});
 /* fireplace: brick surround, dark opening, stockings */
 box(1,84,33,32,'#7a3428');for(let y=88;y<116;y+=5){box(1,y,33,1,'#4a1c18');for(let x=(y%10?4:9);x<34;x+=10)box(x,y-4,1,4,'#4a1c18')}
 box(0,81,36,4,'#b98552');box(8,93,19,23,'#160a08');box(10,113,15,3,'#5a3418');
 [[3,'#c8303c'],[29,'#2f8f57']].forEach(([x,c])=>{box(x,85,4,8,c);box(x,91,6,4,c);box(x,85,4,2,'#eee6dc')});
 [[82,113,13,9,'#c23442'],[103,109,14,13,'#3a78bc'],[96,117,8,6,'#e0a83c']].forEach(([x,y,w,h,c])=>{box(x,y,w,h,c);box(x+w/2-1,y,2,h,'#f4d67a');box(x,y-1,w,1,'#f4d67a')});
 return sample()}
/* twinkling lights strung in swags across the tree */
const LIGHTS=TREE.flatMap(([t,w,b],k)=>Array.from({length:6+k*2},(_,i,a)=>{const u=(i+.5)/(6+k*2),half=w*.85;return[(96-half+u*half*2)*CW,(b-6+Math.sin(u*Math.PI)*3-rnd(i,k)*3)*CH]}));
const SX=96*CW,SY=42*CH;
function treetop(t,a){star(SX,SY,30+4*Math.sin(t*3),a);g.globalAlpha=a;g.fillStyle='#ffe9a0';g.beginPath();for(let i=0;i<10;i++){const r=i%2?5:13,q=i*Math.PI/5-Math.PI/2;g.lineTo(SX+Math.cos(q)*r,SY+Math.sin(q)*r)}g.fill();g.globalAlpha=1}
function fire(t){const cx=17.5*CW,by=114*CH;star(cx,by-30,95+8*Math.sin(t*11)+5*Math.sin(t*17),.4);
 [['#e2531f',30,58],['#ff9a2e',21,43],['#ffe28a',11,25]].forEach(([col,w,h],k)=>{g.fillStyle=col;for(let i=-1;i<=1;i++){const x=cx+i*w*.55,hh=h*(i?.65:1)*(1+.18*Math.sin(t*(9+k*2)+i*2.1)),s=Math.sin(t*7+i+k)*4;g.beginPath();g.moveTo(x-w*.4,by);g.quadraticCurveTo(x-w*.45,by-hh*.5,x+s,by-hh);g.quadraticCurveTo(x+w*.45,by-hh*.5,x+w*.4,by);g.fill()}})}
/* snow in two depths, only behind the glass */
function snow(t){g.save();g.beginPath();g.rect(32,55,168,300);g.rect(112,55,8,300);g.rect(32,200,168,10);g.clip('evenodd');
 for(const [n,size,speed,a,seed] of[[60,1.6,12,.55,0],[24,3,30,.95,200]]){g.fillStyle=`rgba(225,235,255,${a})`;
  for(let i=seed;i<seed+n;i++){const x=32+rnd(i)*168+Math.sin(t*1.6+i)*5,y=55+(rnd(i,4)*300+t*speed*(1+rnd(i,6)*.5))%300;g.beginPath();g.arc(x,y,size*(.7+rnd(i,8)*.5),0,TAU);g.fill()}}
 g.restore()}
let room,roomLayer,starCells;

/* kitten (original drawing). o: eyes 'shut'|'half'|'open', mouth ''|'yawn'|'mew', ear 0|1, look -1..1, paw 0..2 */
function kitten(o){const {eyes='shut',mouth='',ear=0,look=0,paw=0,tail=0}=o;l.clearRect(0,0,COLS,ROWS);
 const S='#bdb8cc',P='#f08cb0';
 const fur=(x,y,r)=>{const gr=l.createRadialGradient(x-r*.25,y-r*.45,r*.1,x,y,r*1.15);gr.addColorStop(0,'#fffdff');gr.addColorStop(.6,'#ded9e8');gr.addColorStop(1,'#a9a3bd');return gr};
 l.save();l.translate(56,123);l.scale(.86,.86);l.translate(-56,-123);l.lineCap='round';
 /* tail, curling at the tip */
 const tx=89+tail*7,ty=96+Math.abs(tail)*3;l.strokeStyle='#cfcadb';l.lineWidth=8;l.beginPath();l.moveTo(72,112);l.bezierCurveTo(88,120,100+tail*4,108,tx,ty);l.stroke();
 oval(tx-1,ty,4.5,4.5,'#fffdff');
 oval(56,100,18,22,fur(56,100,22));oval(42,110,9,11,fur(42,110,11));oval(70,110,9,11,fur(70,110,11));
 oval(56,97,10,13,'#fffdff');[[50,93],[55,96],[61,93],[53,103],[59,103]].forEach(([x,y])=>box(x,y,1,3,'#d8d2e4'));
 oval(49,119,6.5,4.5,fur(49,119,7));oval(63,119,6.5,4.5,fur(63,119,7));box(55,103,2,19,S);
 [46,49,52,60,63,66].forEach(x=>box(x,120,1,3,'#7d7794'));
 l.save();l.translate(56,82);l.rotate(o.tilt||0);l.translate(-56,-82);
 const e=ear*5;
 poly([[32,62],[33,31],[52,48]],'#d9d4e4');poly([[80,62],[79+e,31+e*1.2],[60,48]],'#d9d4e4');
 poly([[35,54],[36,38],[47,49]],P);poly([[77,54],[76+e*.8,38+e],[65,49]],P);
 poly([[37,52],[37,43],[43,49]],'#ffc4da');poly([[75,52],[75+e*.6,43+e],[69,49]],'#ffc4da');
 oval(56,64,26,20,fur(56,62,26));
 oval(56,76,11,7,'#fffdff');
 [49,55,61].forEach(x=>box(x,45,2,8,'#8d889e'));[[31,66],[78,66]].forEach(([x,y])=>{box(x,y,4,1,'#8d889e');box(x+1,y+3,4,1,'#8d889e')});
 oval(37,73,5,3,'#f5b6cc');oval(75,73,5,3,'#f5b6cc');
 for(const x of[45,67]){
  if(eyes==='shut'){l.strokeStyle='#26202c';l.lineWidth=2;l.beginPath();l.arc(x,62,5,.3,Math.PI-.3);l.stroke()}
  else if(eyes==='half'){oval(x,67,6.5,4,'#17121c');oval(x+look,68,4,2.2,'#46b86a');oval(x+look,67,2.2,3,'#17121c');box(x-4,63,9,1,'#4a3a4c')}
  else{oval(x,65,7,7.5,'#17121c');oval(x+look,68,5,3.5,'#46b86a');oval(x+look*2,65,3.2,5,'#17121c');box(x-4+look,60,3,3,'#fff');box(x+2+look,68,1,1,'#fff')}}
 poly([[53,71],[59,71],[56,74]],P);
 if(mouth==='yawn'){oval(56,79,5,5.5,'#2a0c16');oval(56,82,3,2,P)}
 else if(mouth==='mew')oval(56,78,3,3,'#5a1c30');
 else{l.strokeStyle='#4a3a4c';l.lineWidth=1;l.beginPath();l.arc(53,75,3,0,Math.PI);l.arc(59,75,3,Math.PI,0,true);l.stroke()}
 l.strokeStyle=S;l.lineWidth=1;for(const s of[-1,1])for(const dy of[-3,2]){l.beginPath();l.moveTo(56+s*20,73);l.lineTo(56+s*35,73+dy);l.stroke()}
 l.restore();
 const R='#d8283c';poly([[56,86],[42,80],[42,93]],R);poly([[56,86],[70,80],[70,93]],R);poly([[54,87],[47,101],[53,100]],R);poly([[58,87],[65,101],[59,100]],R);oval(56,86,3.5,3.5,'#ff5064');
 if(paw){const px=paw===1?80:91,py=paw===1?104:96;l.strokeStyle='#8f89a6';l.lineWidth=10;l.beginPath();l.moveTo(65,99);l.quadraticCurveTo(75,107,px,py);l.stroke();l.strokeStyle='#e8e4f0';l.lineWidth=8;l.stroke();oval(px,py,6,5,'#fffdff');box(px+3,py-2,1,4,'#c0869c')}
 l.restore();
 return sample()}

/* finished kitten frames, cached by pose (least recently used dropped) */
const BX=80,BY=170,BW=340,BH=465,poses=new Map();
function pose(o){const k=Object.values(o).join('|');let c=poses.get(k);
 if(c)poses.delete(k);else{c=mk(BW*2,BH*2);const x=c.getContext('2d');x.scale(2,2);x.translate(-BX,-BY);paint(x,kitten(o));if(poses.size>=40)poses.delete(poses.keys().next().value)}
 poses.set(k,c);return c}

/* outline of the sleeping kitten, ordered around its centre, for the comet */
let outline,furTop,furBot;
function prepare(){const cells=kitten({}),has=new Set(cells.map(c=>c.y*COLS+c.x));
 outline=cells.filter(c=>[1,-1,COLS,-COLS].some(o=>!has.has(c.y*COLS+c.x+o)));
 outline.forEach(c=>c.a=((Math.atan2(c.y-87,c.x-58)/TAU)+1.75)%1);outline.sort((a,b)=>a.a-b.a);
 furTop=Math.min(...cells.map(c=>c.y));furBot=Math.max(...cells.map(c=>c.y))}
const furAlpha=t=>c=>clamp((t-2.1-.9*clamp((furBot-c.y)/(furBot-furTop))-rnd(c.x,c.y)*.12)*4);

/* what the kitten is doing at time t; tap is when it was last tapped */
function act(t){const o={eyes:'open',mouth:'',ear:0,look:0,paw:0,tail:Math.round(Math.sin(t*2.2)*3)/3,tilt:0};
 if(t<5.4)o.eyes='shut';else if(t<6.2){o.eyes='shut';o.mouth='yawn'}else if(t<6.8)o.eyes='shut';else if(t<7.15)o.eyes='half';
 if(t>7.3&&t<8.5)o.look=1;
 if(t>7.5&&t<8.05)o.paw=t<7.6||t>7.92?1:2;
 if(t>8.6&&t<9.3||tap&&t-tap<.6)o.mouth='mew';
 if(t>7.15&&[9.9,12.4,15.2,18.6].some(a=>(t-a)%12>=0&&(t-a)%12<.14))o.eyes='shut';
 if([4.2,10.9,14.1,17.4].some(a=>(t-a)%11>=0&&(t-a)%11<.16))o.ear=1;
 const u=t-8.6;if(u>0)o.tilt=Math.round(.14*(1-Math.exp(-5*u)*Math.cos(12*u))*50)/50;
 return o}
/* breathing, and a stretch on waking */
function body(t){const s=t>4.7&&t<5.4?Math.sin((t-4.7)/.7*Math.PI):0;return{sx:1-.035*s,sy:1+.07*s+.008*Math.sin(t*2.4)}}

/* greeting: pre-rendered smooth glowing lettering */
let lines=[],backing;
function makeText(){const rows=[[NY?'Happy':'Merry',52,50,9.9],[NY?'New Year 2027':'Christmas',106,58,10.3],[NAME||'to you',164,48,11.1]];
 if(FROM)rows.push(['from '+FROM,205,24,12]);
 lines=rows.map(([s,y,size,t])=>{
 const c=mk(960,200),x=c.getContext('2d');x.scale(2,2);x.textAlign='center';x.textBaseline='middle';
 const f=()=>x.font=`italic bold ${size}px "Segoe Script","Snell Roundhand","Dancing Script",cursive`;f();
 while(x.measureText(s).width>420&&size>18){size--;f()}
 const w=Math.min(420,x.measureText(s).width);
 x.shadowColor='#ffb43c';x.shadowBlur=22;x.fillStyle='#ffdf9a';x.fillText(s,240,50,420);
 x.shadowBlur=6;x.fillStyle='#fff8e4';x.fillText(s,240,50,420);
 return{t,c,y,x0:240-w/2-14,w:w+28}});
 backing=mk(480,240);const x=backing.getContext('2d');x.translate(240,105);x.scale(1,.5);
 const gr=x.createRadialGradient(0,0,40,0,0,240);gr.addColorStop(0,'rgba(0,0,0,.82)');gr.addColorStop(.6,'rgba(0,0,0,.65)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(-240,-240,480,480)}

const CODE=`def comet(t):
    # draws the outline in one go
    angle = TAU * (t - 0.4) / 1.6
    return edge_of(KITTEN, angle)

def fur(cell):
    # fills from the paws up
    wait = 0.9 * height(cell)
    return glyph(shade(cell), 2.1 + wait)

def bulbs():
    for i, spot in enumerate(string()):
        yield bulb(spot, PASTEL[i % 5])

def room(t):
    # light spreads out from the star
    ring = 420 * (t - 3.3)
    for cell in WINDOW + TREE + GIFTS:
        if far(cell, STAR) < ring:
            yield cell

def snow(t):
    for flake in range(84):
        yield fall(flake, t)

def face(t):
    if t < 5.0:
        return "asleep"
    if t < 6.2:
        return "yawning"
    if 8.6 < t < 9.3:
        return "mew!"
    return "wide awake"

def hearts():
    for beat in range(7):
        yield heart(8.8 + 0.55 * beat)

def greeting():
    # written by hand, for one person
    yield write("Merry", 9.9)
    yield write("Christmas", 10.3)
    yield write(NAME, 11.1)`.split('\n');
function setCode(){const i=CODE.findIndex(s=>/write\("(Merry|Happy)"/.test(s));CODE[i]=`    yield write("${NY?'Happy':'Merry'}", 9.9)`;CODE[i+1]=`    yield write("${NY?'New Year 2027':'Christmas'}", 10.3)`}

const glow=mk(128,128);{const x=glow.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,250,220,1)');gr.addColorStop(.3,'rgba(255,205,90,.5)');gr.addColorStop(1,'rgba(255,190,60,0)');x.fillStyle=gr;x.fillRect(0,0,128,128)}
function star(x,y,r,a=1){g.globalAlpha=clamp(a);g.drawImage(glow,x-r,y-r,r*2,r*2);g.globalAlpha=1}
function heart(x,y,s){g.fillStyle='#ef6f9a';[' ## ## ','#######','#######',' ##### ','  ###  ','   #   '].forEach((r,j)=>[...r].forEach((c,i)=>c=='#'&&g.fillRect(x+i*s,y+j*s,s-.5,s-.5)))}

/* New Year fireworks, repeating for as long as the page is open */
const BURSTS=[[90,230],[385,300],[240,130],[150,320],[330,205],[60,140],[420,150]];
function fireworks(t){BURSTS.forEach(([x,y],k)=>{const u=(t-9-k*.45)%3.2;if(t<9+k*.45||u>1.8)return;
 g.fillStyle=['#ffd76a','#ff7aa8','#8fd3ff','#b6f59a','#d3a8ff'][k%5];
 if(u<.4){star(x,y+(1-u/.4)*140,8);return}
 const a=u-.4,r=90*(1-Math.exp(-3.5*a));g.globalAlpha=clamp(1-a/1.4);
 for(let i=0;i<34;i++){const q=i/34*TAU+k,v=r*(.65+rnd(i,k)*.45);g.fillRect(x+Math.cos(q)*v,y+Math.sin(q)*v+30*a*a,3,3)}g.globalAlpha=1;if(a<.25)star(x,y,50,1-a*4)})}

function draw(t){
 g.fillStyle='#000';g.fillRect(0,0,480,850);
 /* room revealed by a ring of light from the star */
 if(t>3.3){g.save();g.beginPath();g.arc(SX,SY,420*(t-3.3),0,TAU);g.clip();g.drawImage(roomLayer,0,0,480,630);snow(t);fire(t);
  LIGHTS.forEach(([x,y],i)=>{const col=['#ffd76a','#ff7a7a','#8fd3ff','#fff2b0'][i%4],tw=.6+.4*Math.sin(t*3+i*1.9);star(x,y,9,tw*.7);g.globalAlpha=tw;g.fillStyle=col;g.beginPath();g.arc(x,y,2.4,0,TAU);g.fill();g.globalAlpha=1});g.restore()}
 if(t>2.8)treetop(t,clamp((t-2.8)*2));
 if(NY)fireworks(t);
 /* comet traces the outline */
 const p=clamp((t-.4)/1.6),n=Math.floor(p*outline.length);
 if(t<3)paint(g,outline.slice(0,n),()=>1-clamp((t-2.6)/.4));
 if(p>0&&p<1){const h=outline[n];for(let i=1;i<30;i++){const c=outline[Math.max(0,n-i*3)];star(c.x*4,c.y*5,6,1-i/30)}
  for(let i=0;i<22;i++){const age=(t*2.2+rnd(i,7))%1,c=outline[Math.max(0,n-Math.floor(age*40))];g.globalAlpha=1-age;g.fillStyle=i%3?'#ffe9a8':'#fff';g.fillRect(c.x*4+(rnd(i,2)-.5)*44*age,c.y*5+(rnd(i,3)-.5)*30*age+22*age*age,2.5,2.5)}g.globalAlpha=1;star(h.x*4,h.y*5,24)}
 /* kitten */
 if(t>2.1){if(t<3.6)paint(g,kitten(act(t)),furAlpha(t));
  else{const b=body(t),base=123*CH;g.save();g.translate(224,base);g.scale(b.sx,b.sy);g.translate(-224,-base);g.drawImage(pose(act(t)),BX,BY,BW,BH);g.restore()}}
 /* bulbs and bauble */
 if(t>2.4){for(let i=0;i<16;i++){const x=155+i*11.5,y=535+Math.sin(i*.8)*14+i%2*6,a=clamp((t-2.4)*3-i*.12);
   if(!a)continue;const col=['#ff8fa3','#8fd3ff','#ffe58f','#a8f0a0','#d3a8ff'][i%5];g.globalAlpha=a*(.75+.25*Math.sin(t*5+i));g.fillStyle=col;g.shadowColor=col;g.shadowBlur=10;g.beginPath();g.arc(x,y,3.5,0,TAU);g.fill();g.shadowBlur=0}
  g.globalAlpha=1;const sw=t<7.7?.16*Math.sin(2.3*t):.7*Math.exp(-(t-7.7)*.8)*Math.sin(3*t),bx=352+Math.sin(sw)*110,by=390+Math.cos(sw)*110;
  g.strokeStyle='#887';g.beginPath();g.moveTo(352,390);g.lineTo(bx,by);g.stroke();g.fillStyle='#c9202e';g.beginPath();g.arc(bx,by,13,0,TAU);g.fill();g.fillStyle='#f2c14e';g.fillRect(bx-13,by-2,26,4)}
 if(t>8.6&&t<9.6){g.fillStyle='#ffb3c9';g.font='bold 20px monospace';g.fillText('mew!',350,270)}
 for(let b=0;b<7;b++){const u=t-8.8-.55*b;if(u>0&&u<2.4){g.globalAlpha=1-u/2.4;heart((b%2?372:92)+rnd(b,2)*24+Math.sin(u*4+b)*8,340-u*55,3+rnd(b)*1.5);g.globalAlpha=1}}
 /* hearts and mew after a tap */
 if(tap){const u=t-tap;if(u<.8){g.fillStyle='#ffb3c9';g.font='bold 20px monospace';g.fillText('mew!',350,270)}
  if(u<1.8)for(let i=0;i<5;i++){g.globalAlpha=clamp(1-u/1.8);heart(120+i*55+Math.sin(u*4+i)*8,360-u*(60+rnd(i)*40),3.5)}g.globalAlpha=1}
 /* greeting, revealed left to right */
 if(t>9.6){g.globalAlpha=clamp((t-9.6)*2);g.drawImage(backing,0,0);g.globalAlpha=1}
 for(const s of lines){const q=clamp((t-s.t)/.9);if(!q)continue;g.save();g.beginPath();g.rect(0,s.y-50,s.x0+s.w*q,100);g.clip();g.drawImage(s.c,0,s.y-50,480,100);g.restore();if(q<1)star(s.x0+s.w*q,s.y,22)}
 /* info line and code panel */
 g.textAlign='left';g.font='11px monospace';g.fillStyle='#ccc';g.fillText((NAME?'for '+NAME:'for you')+(FROM?' · from '+FROM:''),10,646);
 g.fillStyle='#667';g.fillText(`frame ${frames}   t ${t.toFixed(2)}s`,10,660);
 g.fillStyle='#0d1117';g.fillRect(0,670,480,180);g.fillStyle='#ccc';g.fillText('kitten.py',10,686);g.fillStyle='#4ade80';g.fillText(`● running · ${fps} fps`,355,686);
 const pos=clamp(t/13)*(CODE.length-1),top=clamp(pos-6,0,CODE.length-13);
 g.save();g.beginPath();g.rect(0,694,480,156);g.clip();
 for(let i=Math.floor(top);i<CODE.length&&i<top+14;i++){const y=708+(i-top)*12,s=CODE[i];
  if(i==Math.round(pos)){g.fillStyle='#1c2430';g.fillRect(0,y-9,480,12)}
  g.fillStyle='#556';g.fillText(i+1,10,y);g.fillStyle=/^\s*#/.test(s)?'#6a737d':/^def/.test(s)?'#ff7b72':/"/.test(s)?'#a5d6ff':'#c9d1d9';g.fillText(s,38,y)}
 g.restore()}

/* sound: an original music-box tune, purr, mew and sparkle, all synthesised */
let ac,master,out,noise,muted=false;
try{muted=localStorage.getItem('kitten-muted')==='1'}catch(e){}
function tone(f,at,dur,vol,type='sine',to){const o=ac.createOscillator(),v=ac.createGain(),s=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+dur);v.gain.setValueAtTime(.0001,s);v.gain.exponentialRampToValueAtTime(vol,s+.012);v.gain.exponentialRampToValueAtTime(.0001,s+dur);o.connect(v).connect(out);o.start(s);o.stop(s+dur+.05)}
const note=(m,at,vol=.11)=>{const f=440*2**((m-69)/12);tone(f,at,1.4,vol);tone(f*2,at,.6,vol*.25);tone(f*3.01,at,.25,vol*.12)};
/* a voiced cry: buzzy source through a moving formant */
function mew(at){const s=ac.currentTime+at,o=ac.createOscillator(),band=ac.createBiquadFilter(),v=ac.createGain(),vib=ac.createOscillator(),depth=ac.createGain();
 o.type='sawtooth';o.frequency.setValueAtTime(620,s);o.frequency.exponentialRampToValueAtTime(960,s+.14);o.frequency.exponentialRampToValueAtTime(560,s+.55);
 vib.frequency.value=11;depth.gain.value=16;vib.connect(depth).connect(o.frequency);
 band.type='bandpass';band.Q.value=4;band.frequency.setValueAtTime(900,s);band.frequency.exponentialRampToValueAtTime(2300,s+.18);band.frequency.exponentialRampToValueAtTime(1100,s+.55);
 v.gain.setValueAtTime(.0001,s);v.gain.exponentialRampToValueAtTime(.45,s+.07);v.gain.exponentialRampToValueAtTime(.0001,s+.6);
 o.connect(band).connect(v).connect(out);o.start(s);vib.start(s);o.stop(s+.65);vib.stop(s+.65)}
/* purr: low buzz pulsing about 24 times a second, swelling with each breath */
function purr(at,dur){const s=ac.currentTime+at,o=ac.createOscillator(),lp=ac.createBiquadFilter(),am=ac.createGain(),lfo=ac.createOscillator(),depth=ac.createGain(),v=ac.createGain();
 o.type='sawtooth';o.frequency.value=52;lp.type='lowpass';lp.frequency.value=260;am.gain.value=.5;lfo.frequency.value=24;depth.gain.value=.5;lfo.connect(depth).connect(am.gain);
 v.gain.setValueAtTime(.0001,s);for(let i=0;i<dur/1.3;i++){v.gain.linearRampToValueAtTime(.22,s+i*1.3+.6);v.gain.linearRampToValueAtTime(.05,s+i*1.3+1.25)}v.gain.linearRampToValueAtTime(.0001,s+dur+.1);
 o.connect(lp).connect(am).connect(v).connect(out);o.start(s);lfo.start(s);o.stop(s+dur+.15);lfo.stop(s+dur+.15)}
const TUNE=[[76,.4],[79,.9],[84,1.4],[83,2.15],[79,2.4],[81,2.9],[77,3.4],[74,3.9],[76,4.65],[79,4.9],[81,5.4],[83,5.9],[84,6.4],[79,7.15],[81,7.65],[77,8.15],
 [76,9.9],[79,10.3],[84,10.7],[88,11.1],[86,11.6],[83,11.85],[84,12.35]];
function sound(){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination)}
 ac.resume();master.gain.value=muted?0:1;if(out)out.disconnect();out=ac.createGain();out.connect(master);
 TUNE.forEach(([m,at])=>note(m,at));[[48,.4],[53,2.9],[55,5.4],[48,9.9],[60,12.35]].forEach(([m,at])=>note(m,at,.07));
 for(let i=0;i<14;i++)tone(2400+rnd(i)*2600,.4+i*.115,.16,.018);
 purr(2.2,3);mew(8.6);if(NY)BURSTS.forEach((_,k)=>boom(9.4+k*.45))}catch(e){}}
function boom(at){if(!noise){noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd(i)*2-1}
 const s=ac.currentTime+at,n=ac.createBufferSource(),lp=ac.createBiquadFilter(),v=ac.createGain();n.buffer=noise;lp.type='lowpass';lp.frequency.setValueAtTime(1800,s);lp.frequency.exponentialRampToValueAtTime(200,s+.8);
 v.gain.setValueAtTime(.16,s);v.gain.exponentialRampToValueAtTime(.0001,s+.9);n.connect(lp).connect(v).connect(out);n.start(s);n.stop(s+1)}
function setMuted(m){muted=m;try{localStorage.setItem('kitten-muted',m?'1':'0')}catch(e){}if(master)master.gain.value=m?0:1;
 const b=$('mute');b.textContent=m?'🔇':'🔊';b.setAttribute('aria-label',m?'Turn sound on':'Mute sound');b.setAttribute('aria-pressed',m)}
$('mute').onclick=()=>setMuted(!muted);setMuted(muted);
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

let tap=0,start=null,raf,frames=0,fps=60,last=0;
function play(){$('ui').hidden=true;$('after').hidden=true;frames=0;last=0;tap=0;sound();cancelAnimationFrame(raf);start=performance.now();
 const step=now=>{const t=Math.max(0,(now-start)/1000);frames++;if(last&&now>last)fps=Math.round(fps*.9+100/(now-last));last=now;draw(t);if(t>13){$('after').hidden=false;$('share').hidden=!NAME}raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)}
function setup(){makeText();setCode();
 $('title').textContent=NAME?`A little surprise for ${NAME} ${NY?'🎆':'🎄'}`:`Send someone a ${NY?'New Year':'Christmas'} kitten ${NY?'🎆':'🎄'}`;
 $('go').textContent=NAME?'▶ Tap to open':'▶ Preview';
 $('maker').style.display=NAME?'none':'contents';$('ny').checked=NY;draw(0)}
$('go').onclick=play;$('again').onclick=play;
cv.onclick=e=>{if(start===null)return;const t=(performance.now()-start)/1000,r=cv.getBoundingClientRect(),y=(e.clientY-r.top)/r.height*850;
 if(t<13||y<230||y>620)return;tap=t;try{mew(0)}catch(err){}};
const greetingLink=()=>location.href.split('#')[0]+'#to='+encodeURIComponent(NAME)+(FROM?'&from='+encodeURIComponent(FROM):'')+(NY?'&theme=newyear':'');
const readMaker=()=>{NAME=clean($('name').value);FROM=clean($('from').value);NY=$('ny').checked;makeText();setCode()};
$('share').onclick=async()=>{const b=$('share'),url=greetingLink(),say=m=>{b.textContent=m;setTimeout(()=>b.textContent='↗ Share',2500)};
 if(location.protocol==='file:')return say('Put the page online first');
 if(navigator.share){try{await navigator.share({title:'A kitten for '+NAME,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url);say('Link copied ✓')}catch(e){prompt('Copy this link',url)}};
$('own').onclick=()=>{history.replaceState(null,'',location.href.split('#')[0]);location.reload()};
$('make').onclick=()=>{readMaker();if(!NAME){$('name').focus();return}
 const url=greetingLink();$('link').value=url;$('link').hidden=false;$('link').select();
 navigator.clipboard?.writeText(url).then(()=>$('make').textContent='Link copied ✓',()=>{});
 $('go').textContent='▶ Preview';draw(0)};
['name','from','ny'].forEach(id=>$(id).oninput=()=>{$('make').textContent='Make their link';$('link').hidden=true;readMaker();draw(0)});
window.onhashchange=()=>location.reload();
room=makeRoom();roomLayer=mk(960,1260);{const x=roomLayer.getContext('2d');x.scale(2,2);x.globalAlpha=1;paint(x,room,()=>.8)}
prepare();setup();
