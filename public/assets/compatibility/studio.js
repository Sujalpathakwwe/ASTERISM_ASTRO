const {calculateChart,vedicMatching,westernComparison,CATEGORIES,nearestAspect,aspectValue,fmt,SIGN_LORD,SIGNS,nakshatraInfo}=window.calc
const $=id=>document.getElementById(id),form=document.querySelector('form'),tabs=['Vedic Matching','Western Synastry','Combined Report']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const pair=(x,y)=>'<div class="pair">'+x+y+'</div>',table=(heads,rows)=>'<table><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const note=s=>'<div class="call">'+s+'</div>',card=(h,s)=>'<article><h3>'+h+'</h3>'+(s.startsWith('<')?s:'<p>'+s+'</p>')+'</article>',planet=(c,n)=>c.planets.find(p=>p.name===n),moon=c=>planet(c,'Moon').sidereal,metric=(n,x,m)=>'<article class="metric"><small>'+n+'</small><div class="score">'+x+' <span>/ '+m+'</span></div><meter max="'+m+'" value="'+x+'"></meter></article>'
let charts,active=2,example=false
const abbr=p=>p.name.slice(0,2)
const vpos=p=>p.divisional||p.sidereal
const asc=c=>c.ascendant.sidereal||c.ascendant
const vh=(c,p)=>(vpos(p).signIndex-asc(c).signIndex+12)%12+1
const deg=Math.PI/180,norm=x=>((x%360)+360)%360
const westernName=p=>p.name==='Rahu'?'North Node':p.name==='Ketu'?'South Node':p.name
function zodiac(x){
 const s=Math.floor(norm(x)*3600)
 return SIGNS[Math.floor(s/108000)]+' '+Math.floor(s/3600)%30+'° '+String(Math.floor(s/60)%60).padStart(2,'0')+'′ '+String(s%60).padStart(2,'0')+'″'
}
function geometry(c,mode){
 const eps=Math.acos(window.calc.Rotation_EQD_ECT(c.utcDate).rot[1][1])
 const lat=c.input.latitude*deg
 const theta=norm(window.calc.SiderealTime(c.utcDate)*15+c.input.longitude)
 const lon=ra=>norm(Math.atan2(Math.sin(ra*deg),Math.cos(ra*deg)*Math.cos(eps))/deg)
 const mc=lon(theta),asc=norm(Math.atan2(Math.cos(theta*deg),-Math.sin(theta*deg)*Math.cos(eps)-Math.tan(lat)*Math.sin(eps))/deg)
 const polar=Math.abs(lat)+eps>=Math.PI/2
 if(polar&&mode==='Placidus')mode='Equal'
 const cusps=Array.from({length:12},(_,j)=>norm((mode==='Whole sign'?Math.floor(asc/30)*30:asc)+30*j))
 if(mode==='Placidus'){
  // Solve the semi-arc fraction at each ecliptic longitude by bisection.
  function intermediate(start,end,f,night){
   let lo=start,hi=start+norm(end-start)
   for(let k=0;k<55;k++){
    const l=(lo+hi)/2,r=l*deg
    const ra=Math.atan2(Math.sin(r)*Math.cos(eps),Math.cos(r))/deg
    const dec=Math.asin(Math.sin(eps)*Math.sin(r))
    const arc=90+Math.asin(Math.tan(lat)*Math.tan(dec))/deg
    const target=theta+(night?180-f*(180-arc):f*arc)
    if(norm(ra-target+180)<180)lo=l;else hi=l
   }
   return norm((lo+hi)/2)
  }
  cusps[9]=mc;cusps[10]=intermediate(mc,asc,1/3,false);cusps[11]=intermediate(mc,asc,2/3,false)
  cusps[1]=intermediate(asc,mc+180,2/3,true);cusps[2]=intermediate(asc,mc+180,1/3,true)
  for(let j=9;j<=14;j++)cusps[(j+6)%12]=norm(cusps[j%12]+180)
 }
 return {asc,mc,mode,cusps,polar}
}
function wh(c,p){
 const h=c.geo.cusps,u=p.tropical.longitude
 return 1+h.findIndex((x,j)=>norm(u-x)<norm(h[(j+1)%12]-x))
}
function setup(a,b,w){
 const mode=$('houseMode').value||'Equal'
 a.geo=geometry(a,mode);b.geo=geometry(b,mode)
 const mid=(x,y)=>norm(x+(norm(y-x+180)-180)/2)
 const asc=mid(a.geo.asc,b.geo.asc)
 w.composite.geo={asc,mc:mid(a.geo.mc,b.geo.mc),mode:'Equal',cusps:Array.from({length:12},(_,j)=>norm(asc+30*j))}
 w.overlays.forEach(o=>{o.aInB=wh(b,planet(a,o.name));o.bInA=wh(a,planet(b,o.name))})
}
const ink=['#976719','#346d89','#985251']
function label(x,y,s,size=12,tone=0){
 return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" data-tone="'+tone+'">'+s+'</text>'
}
function vedicGrid(c){
 const xy=[[150,75],[75,25],[25,75],[75,150],[25,225],[75,275],[150,225],[225,275],[275,225],[225,150],[275,75],[225,25]]
 return '<svg role="img" aria-label="North Indian chart, first house at the top" viewBox="0 0 300 300"><path fill="none" stroke="currentColor" d="M2 2H298V298H2Z M2 2L298 298M2 298L298 2M150 2L298 150L150 298L2 150Z"/>'+xy.map(([x,y],j)=>{
 const sign=SIGNS[(asc(c).signIndex+j)%12],ps=c.planets.filter(p=>vh(c,p)===j+1).sort((p,q)=>vpos(p).longitude-vpos(q).longitude)
 const rows=[]
 for(let n=0;n<ps.length;n+=3)rows.push(ps.slice(n,n+3).map(abbr).join(' '))
 const size=rows.length>2?6.4:8.2,top=y+3-rows.length*size*.65
 return label(x,top,(j?'H'+(j+1):'Asc')+' '+sign.slice(0,3),size,1)+rows.map((r,n)=>label(x,top+(n+1)*size*1.3,r,size)).join('')
 }).join('')+'</svg>'
}
// Open the circle at the widest empty arc, then fan crowded labels out in orbital order.
function spread(planets,gap){
 const list=planets.map(p=>({p,u:p.tropical.longitude})).sort((a,b)=>a.u-b.u)
 let cut=0,best=-1
 list.forEach(({u},i)=>{const d=(list[(i+1)%list.length].u-u+360)%360;if(d>best){best=d;cut=i+1}})
 const seq=list.slice(cut).concat(list.slice(0,cut))
 const start=seq[0].u-best/2+gap/2
 let prev=start-gap
 return seq.map(({p,u},i)=>{
  const actual=u<seq[0].u?u+360:u
  const angle=Math.min(start+360-(seq.length-i)*gap,Math.max(actual,prev+gap))
  prev=angle;return {p,u,angle}
 })
}
const glyphs=["M50.0 0.0Q50.0 20.79 35.36 35.39Q20.72 50.0 -0.07 50.0Q-20.72 50.0 -35.36 35.39Q-50.0 20.79 -50.0 0.0Q-50.0 -12.97 -43.28 -25.03Q-36.56 -37.1 -24.53 -43.55Q-12.5 -50.0 -0.07 -50.0Q12.57 -50.0 24.6 -43.55Q36.63 -37.1 43.32 -25.1Q50.0 -13.1 50.0 0.0ZM-45.12 0.0Q-45.12 18.72 -31.95 31.85Q-18.78 44.99 -0.07 44.99Q18.65 44.99 31.82 31.85Q44.99 18.72 44.99 0.0Q44.99 -11.83 38.97 -22.59Q32.95 -33.36 22.13 -39.17Q11.3 -44.99 -0.07 -44.99Q-11.43 -44.99 -22.26 -39.17Q-33.09 -33.36 -39.1 -22.59Q-45.12 -11.83 -45.12 0.0ZM12.5 0.0Q12.5 5.21 8.86 8.86Q5.21 12.5 0.0 12.5Q-5.15 12.5 -8.82 8.86Q-12.5 5.21 -12.5 0.0Q-12.5 -3.28 -10.83 -6.28Q-9.16 -9.29 -6.15 -10.9Q-3.14 -12.5 0.0 -12.5Q3.14 -12.5 6.15 -10.9Q9.16 -9.29 10.83 -6.28Q12.5 -3.28 12.5 0.0Z", "M-20.47 -50.0Q5.95 -50.0 24.15 -24.78Q31.24 -13.21 31.24 0.03Q31.24 26.25 4.75 43.44Q-7.22 50.0 -19.0 50.0H-22.27Q-25.42 50.0 -30.84 49.0V48.6Q-12.31 43.31 -3.95 31.47Q6.42 17.96 6.42 0.03Q6.42 -26.72 -15.92 -41.71Q-25.02 -47.06 -31.24 -48.13V-48.33Q-31.24 -49.06 -21.27 -50.0ZM-18.6 -45.85V-45.65Q11.97 -32.47 11.97 0.43Q11.97 27.32 -10.57 42.84L-13.44 44.45V44.72H-13.04Q-7.29 44.72 3.28 39.16Q18.86 29.0 24.35 12.68Q26.29 6.45 26.29 0.23V-0.37Q26.29 -21.57 3.08 -39.03Q-7.83 -45.85 -18.39 -45.85Z", "M14.32 -27.21Q16.67 -25.69 18.78 -23.58Q26.57 -15.91 26.57 -4.83Q26.57 6.18 18.83 13.44Q12.51 19.3 4.13 20.12V32.37L16.78 32.25V38.11L3.9 38.17L3.95 50.0H-3.6L-3.66 38.11H-15.5V32.37H-3.66L-3.78 20.12Q-12.39 19.36 -18.78 13.44Q-26.57 6.18 -26.57 -4.83Q-26.57 -15.91 -18.78 -23.58Q-16.67 -25.69 -14.32 -27.21Q-16.67 -28.68 -18.78 -30.84Q-26.57 -38.52 -26.57 -49.53V-50.0H-18.25V-49.41Q-18.25 -41.8 -12.92 -36.53Q-7.94 -31.66 -1.08 -31.25H1.14Q7.94 -31.66 12.92 -36.53Q18.25 -41.8 18.25 -49.41V-50.0H26.57V-49.53Q26.57 -38.52 18.78 -30.84Q16.67 -28.68 14.32 -27.21ZM1.14 -23.11H-1.08Q-7.94 -22.76 -12.92 -17.84Q-18.25 -12.62 -18.25 -5.01Q-18.25 2.61 -12.89 7.59Q-7.53 12.57 0.09 12.57Q7.53 12.57 12.89 7.59Q18.25 2.61 18.25 -5.01Q18.25 -12.62 12.92 -17.84Q7.94 -22.76 1.14 -23.11Z", "M0.0 -39.8Q-9.34 -39.8 -15.93 -33.3Q-22.51 -26.81 -22.51 -17.46Q-22.51 -8.18 -15.93 -2.02Q-9.34 4.13 0.0 4.13Q9.17 4.13 15.84 -2.02Q22.51 -8.18 22.51 -17.46Q22.51 -26.81 15.84 -33.3Q9.17 -39.8 0.0 -39.8ZM-23.13 5.04Q-32.76 -3.9 -32.76 -17.46Q-32.76 -31.08 -23.19 -40.54Q-13.62 -50.0 0.0 -50.0Q13.45 -50.0 23.11 -40.54Q32.76 -31.08 32.76 -17.46Q32.76 -3.85 23.13 5.04Q15.38 12.22 5.13 13.25V28.29H20.63V35.36H5.13V50.0H-5.13V35.36H-20.63V28.29H-5.13V13.19Q-15.44 12.22 -23.13 5.04Z", "M-12.64 -12.67Q-23.29 -12.67 -30.8 -5.26Q-38.3 2.14 -38.3 12.8Q-38.3 23.46 -30.8 30.47Q-23.29 37.49 -12.64 37.49Q-2.18 37.49 5.43 30.47Q13.03 23.46 13.03 12.8Q13.03 2.14 5.43 -5.26Q-2.18 -12.67 -12.64 -12.67ZM14.13 38.21Q3.22 48.86 -12.64 48.86Q-27.91 48.86 -38.95 38.56Q-50.0 28.27 -50.0 12.8Q-50.0 -2.66 -38.79 -13.74Q-27.58 -24.82 -12.64 -24.24Q2.18 -23.72 9.45 -17.02L32.91 -39.64H8.8L17.9 -48.86H50.0V-16.89L40.71 -7.6V-31.84L17.45 -9.23Q24.72 0.26 24.72 12.8Q24.72 27.88 14.13 38.21Z", "M-9.09 14.51V14.44Q-0.94 14.44 4.75 8.72Q10.43 3.01 10.43 -5.08Q10.43 -13.17 4.78 -18.88Q-0.87 -24.6 -9.09 -24.6Q-17.18 -24.6 -22.89 -18.88Q-28.61 -13.17 -28.61 -5.08V-4.95H-38.64Q-38.64 -17.31 -30.01 -26.0Q-21.39 -34.69 -9.09 -34.69Q3.41 -34.69 12.03 -26.0Q20.66 -17.31 20.66 -4.95Q20.66 6.28 13.37 14.51H28.54V-50.0H38.64V50.0H28.54V24.6H-38.64V14.51Z", "M-24.26 -27.87H-31.35V-37.97H-24.26V-50.0H-14.1V-37.97H-2.21V-27.87H-14.1V-2.01Q-6.68 -9.29 3.48 -9.29Q15.37 -9.29 23.36 -0.67Q31.35 7.95 31.35 20.45Q31.35 26.47 26.67 34.12Q21.99 41.78 21.99 49.87V50.0H11.9Q11.9 41.18 16.61 33.22Q21.32 25.27 21.32 20.45Q21.32 12.23 16.14 6.58Q10.96 0.94 3.54 0.94Q-3.81 0.94 -8.96 6.62Q-14.1 12.3 -14.1 20.45V50.0H-24.26Z", "M-9.02 32.49Q-9.02 36.3 -6.38 38.9Q-3.74 41.51 0.0 41.51Q3.68 41.51 6.32 38.9Q8.96 36.3 8.96 32.49Q8.96 28.81 6.35 26.17Q3.74 23.53 0.0 23.53Q-3.74 23.53 -6.38 26.17Q-9.02 28.81 -9.02 32.49ZM5.08 15.84Q9.16 17.05 12.37 20.25Q17.45 25.33 17.45 32.55Q17.45 39.77 12.37 44.89Q7.29 50.0 0.0 50.0Q-7.15 50.0 -12.27 44.89Q-17.38 39.77 -17.38 32.55Q-17.38 25.33 -12.3 20.25Q-9.16 16.98 -5.01 15.84V-10.63H-24.26V18.58H-44.72V8.49H-34.36V-39.84H-44.72V-50.0H-24.26V-20.72H-5.01V-50.0H5.08V-20.72H24.33V-50.0H44.72V-39.84H34.49V8.49H44.72V18.58H24.33V-10.63H5.08Z", "M5.11 37.5V50.0H-4.98V37.5H-16.74V27.41H-4.98V18.11Q-16.01 16.64 -24.16 8.49Q-34.19 -1.54 -34.26 -15.91V-21.52L-43.88 -12.03L-43.95 -21.39L-34.26 -31.62H-24.1L-14.47 -21.39V-12.03L-24.1 -21.52V-15.91H-23.96V-15.78H-24.1Q-24.03 -5.68 -17.08 1.27Q-11.86 6.55 -4.98 7.89V-39.84L-14.67 -30.41L-14.74 -39.71L-4.98 -50.0H5.11L14.81 -39.71V-30.41L5.11 -39.84V7.82Q11.86 6.48 17.01 1.27Q24.1 -5.82 24.1 -15.84V-15.91H24.16V-21.86L14.54 -12.37L14.47 -21.72L24.16 -31.95H34.32L43.95 -21.72V-12.37L34.32 -21.86V-15.91H34.39V-15.64Q34.32 -1.54 24.3 8.49Q16.14 16.58 5.11 18.11V27.41H16.81V37.5Z", "M-27.91 -50.0H-0.57Q19.62 -50.0 26.3 -36.1Q28.44 -30.95 28.44 -24.6Q28.44 -6.82 11.66 -0.67Q7.72 0.47 4.11 0.47H-18.75V40.24H23.63L24.16 40.78V49.47L23.63 50.0H-27.91L-28.44 49.47V-49.4ZM-18.75 -40.64V-8.82H3.04Q11.73 -8.82 16.54 -17.51Q17.61 -19.25 18.15 -24.6Q18.15 -35.56 7.32 -39.57Q4.85 -40.64 -0.57 -40.64Z", "M18.85 27.55Q18.85 32.2 22.13 35.48Q25.41 38.76 30.13 38.76Q34.78 38.76 38.09 35.48Q41.4 32.2 41.4 27.55Q41.4 22.83 38.12 19.55Q34.84 16.27 30.13 16.27Q25.41 16.27 22.13 19.55Q18.85 22.83 18.85 27.55ZM-30.19 16.27Q-34.84 16.27 -38.15 19.55Q-41.46 22.83 -41.46 27.55Q-41.46 32.2 -38.15 35.51Q-34.84 38.82 -30.19 38.82Q-25.48 38.82 -22.2 35.51Q-18.92 32.2 -18.92 27.55Q-18.92 22.83 -22.2 19.55Q-25.48 16.27 -30.19 16.27ZM41.21 10.86Q42.8 11.94 44.2 13.34Q50.0 19.2 50.0 27.48Q50.0 35.7 44.2 41.53Q38.41 47.36 30.13 47.36Q21.91 47.36 16.11 41.53Q10.32 35.7 10.32 27.48Q10.32 19.2 16.05 13.34Q21.21 8.18 28.28 7.61Q35.99 0.29 35.99 -9.46Q35.99 -20.92 25.32 -28.98Q14.65 -37.04 -0.64 -37.04Q-15.92 -37.04 -26.59 -28.98Q-37.26 -20.92 -37.26 -9.46Q-37.26 0.29 -29.55 7.55Q-21.59 7.8 -16.05 13.34Q-10.32 19.2 -10.32 27.48Q-10.32 35.76 -16.11 41.59Q-21.91 47.42 -30.19 47.42Q-38.34 47.42 -44.17 41.59Q-50.0 35.76 -50.0 27.48Q-50.0 19.2 -44.2 13.34Q-43.06 12.26 -41.85 11.31Q-49.62 2.26 -49.62 -9.33Q-49.62 -25.13 -35.35 -36.27Q-21.08 -47.42 -0.64 -47.42Q20.0 -47.42 34.27 -36.27Q48.54 -25.13 48.54 -9.33Q48.54 1.94 41.21 10.86Z", "M41.4 -27.29Q41.4 -31.94 38.09 -35.25Q34.78 -38.57 30.13 -38.57Q25.41 -38.57 22.13 -35.25Q18.85 -31.94 18.85 -27.29Q18.85 -22.58 22.13 -19.3Q25.41 -16.02 30.13 -16.02Q34.84 -16.02 38.12 -19.3Q41.4 -22.58 41.4 -27.29ZM-18.92 -27.29Q-18.92 -32.01 -22.2 -35.29Q-25.48 -38.57 -30.19 -38.57Q-34.84 -38.57 -38.15 -35.29Q-41.46 -32.01 -41.46 -27.29Q-41.46 -22.64 -38.15 -19.36Q-34.84 -16.08 -30.19 -16.08Q-25.48 -16.08 -22.2 -19.36Q-18.92 -22.64 -18.92 -27.29ZM48.54 9.2Q48.54 24.94 34.27 36.05Q20.0 47.17 -0.64 47.17Q-21.08 47.17 -35.35 36.05Q-49.62 24.94 -49.62 9.2Q-49.62 -2.26 -41.85 -11.24Q-43.06 -12.2 -44.2 -13.34Q-50.0 -19.14 -50.0 -27.36Q-50.0 -35.57 -44.17 -41.37Q-38.34 -47.17 -30.19 -47.17Q-21.91 -47.17 -16.11 -41.37Q-10.32 -35.57 -10.32 -27.36Q-10.32 -19.14 -16.05 -13.34Q-21.59 -7.74 -29.55 -7.55Q-37.26 -0.29 -37.26 9.33Q-37.26 20.8 -26.59 28.79Q-15.92 36.78 -0.64 36.78Q14.65 36.78 25.32 28.79Q35.99 20.8 35.99 9.33Q35.99 -0.35 28.28 -7.55Q21.21 -8.12 16.05 -13.28Q10.32 -19.14 10.32 -27.36Q10.32 -35.57 16.11 -41.37Q21.91 -47.17 30.13 -47.17Q38.41 -47.17 44.2 -41.37Q50.0 -35.57 50.0 -27.36Q50.0 -19.14 44.2 -13.28Q42.8 -11.88 41.21 -10.8Q48.54 -1.94 48.54 9.2Z", "M-3.85 45.42Q-3.85 9.04 -12.52 -14.4Q-21.19 -37.84 -31.44 -37.84Q-39.27 -37.84 -40.3 -31.87Q-41.33 -25.89 -41.33 -23.83Q-41.33 -16.07 -36.23 -8.31H-44.36Q-50.0 -16.31 -50.0 -26.08Q-50.0 -34.08 -45.06 -39.75Q-40.12 -45.42 -31.26 -45.42Q-8.7 -45.42 -0.76 1.46Q-0.27 4.43 0.03 6.85Q0.27 4.43 0.76 1.46Q8.76 -45.42 31.26 -45.42Q40.18 -45.42 45.09 -39.75Q50.0 -34.08 50.0 -26.08Q50.0 -16.31 44.36 -8.31H36.23Q41.39 -16.07 41.39 -23.89Q41.39 -25.96 40.36 -31.9Q39.33 -37.84 31.44 -37.84Q21.26 -37.84 12.58 -14.4Q3.91 9.04 3.91 45.42Z", "M-0.07 -7.49Q-9.89 -7.49 -16.78 -0.57Q-23.66 6.35 -23.66 16.18Q-23.66 26.0 -16.78 32.89Q-9.89 39.77 -0.07 39.77Q9.76 39.77 16.68 32.89Q23.6 26.0 23.6 16.18Q23.6 6.35 16.74 -0.57Q9.89 -7.49 -0.07 -7.49ZM-0.07 -17.51Q8.69 -17.85 13.77 -21.93Q19.52 -26.34 22.76 -32.35Q26.0 -38.37 31.38 -44.18Q36.76 -50.0 49.13 -50.0V-42.78Q40.91 -42.78 35.33 -32.35Q29.75 -21.93 20.99 -14.71Q19.59 -13.44 18.05 -12.43Q21.12 -10.43 24.0 -7.69Q33.76 2.27 33.76 16.31Q33.76 30.28 23.9 40.14Q14.04 50.0 -0.07 50.0Q-13.97 50.0 -23.86 40.14Q-33.76 30.28 -33.76 16.31Q-33.76 2.27 -23.86 -7.69Q-21.12 -10.49 -17.91 -12.5Q-19.52 -13.44 -20.92 -14.71Q-29.55 -21.93 -35.26 -32.35Q-40.98 -42.78 -49.13 -42.78V-50.0Q-36.76 -50.0 -30.55 -44.18Q-24.33 -38.37 -21.93 -32.35Q-19.52 -26.34 -13.84 -21.93Q-8.69 -17.85 -0.07 -17.51Z", "M-25.83 -35.18Q-37.05 -36.65 -48.4 -40.12V-50.0Q-25.23 -43.99 0.13 -43.99Q25.5 -43.99 48.4 -50.0V-39.92Q36.65 -36.78 25.57 -35.18V35.18Q36.65 36.72 48.4 39.85V50.0Q25.5 43.93 0.13 43.93Q-25.23 43.93 -48.4 50.0V40.12Q-37.05 36.58 -25.83 35.18ZM-15.69 34.38Q-7.94 33.51 -0.13 33.51Q-0.13 33.51 15.42 34.38V-34.45Q7.68 -33.58 -0.13 -33.58Q-0.13 -33.58 -15.69 -34.45Z", "M24.24 35.41Q31.08 35.41 35.92 30.57Q40.76 25.73 40.76 18.81Q40.76 11.9 35.95 7.1Q31.15 2.29 24.24 2.29Q17.32 2.29 12.52 7.1Q7.71 11.9 7.71 18.81Q7.71 25.73 12.52 30.57Q17.32 35.41 24.24 35.41ZM10.33 48.29Q-12.37 48.14 -25.62 46.69Q-38.86 45.23 -50.0 42.1V33.08Q-31.59 39.19 -18.34 39.99Q-5.09 40.79 -0.8 40.79Q8.66 40.79 8.08 38.9Q-1.46 31.04 -1.46 18.89Q-1.46 8.19 6.0 0.66Q13.46 -6.88 24.16 -6.88Q35.01 -6.88 42.5 0.66Q50.0 8.19 50.0 18.89Q50.0 29.59 42.43 37.08Q37.12 42.69 28.17 45.45Q19.21 48.22 10.33 48.29ZM-24.24 -2.29Q-17.39 -2.29 -12.55 -7.1Q-7.71 -11.9 -7.71 -18.81Q-7.71 -25.73 -12.55 -30.53Q-17.39 -35.33 -24.24 -35.33Q-31.08 -35.33 -35.95 -30.53Q-40.83 -25.73 -40.83 -18.81Q-40.83 -11.9 -35.99 -7.1Q-31.15 -2.29 -24.24 -2.29ZM-10.41 -48.29Q12.37 -48.14 25.62 -46.65Q38.86 -45.16 50.0 -42.03V-33.08Q31.59 -39.19 18.41 -39.96Q5.24 -40.72 1.02 -40.72Q-8.66 -40.72 -8.08 -38.83Q1.46 -30.97 1.46 -18.89Q1.46 -8.11 -6.0 -0.58Q-13.46 6.95 -24.16 6.95Q-35.01 6.95 -42.5 -0.58Q-50.0 -8.11 -50.0 -18.89Q-50.0 -29.51 -42.43 -37.01Q-37.12 -42.61 -28.2 -45.41Q-19.29 -48.22 -10.41 -48.29Z", "M-17.21 23.53Q-12.2 21.59 -10.53 17.81Q-8.86 14.04 -8.86 11.43Q-8.86 9.09 -9.79 6.75Q-11.73 1.74 -15.51 0.07Q-19.28 -1.6 -21.89 -1.6Q-24.3 -1.6 -26.64 -0.67Q-31.65 1.34 -33.29 5.05Q-34.93 8.76 -34.93 11.36Q-34.93 13.7 -33.99 16.11Q-31.99 21.19 -28.28 22.83Q-24.57 24.47 -21.96 24.47Q-19.62 24.47 -17.21 23.53ZM-16.41 -25.8Q-16.41 -36.56 -8.96 -43.28Q-1.5 -50.0 10.53 -50.0Q22.03 -50.0 29.31 -42.61Q36.6 -35.23 36.6 -23.46Q36.6 -10.96 26.91 5.82Q17.21 22.59 17.21 34.63Q17.48 42.91 26.44 43.11Q31.18 43.11 37.87 37.23L42.21 42.05Q33.72 50.0 26.3 50.0Q19.69 50.0 14.87 45.96Q10.06 41.91 10.06 34.49Q10.06 21.19 19.65 5.11Q29.24 -10.96 29.24 -23.93Q29.24 -32.89 23.76 -38.4Q18.28 -43.92 9.46 -43.92Q0.97 -43.92 -4.04 -38.74Q-9.06 -33.56 -9.06 -24.93Q-9.06 -20.92 -7.52 -16.08Q-5.98 -11.23 -4.31 -7.09Q-1.84 -0.53 -1.54 3.74Q-1.24 8.02 -1.24 9.16Q-1.24 14.97 -3.38 19.52Q-6.78 27.21 -14.54 30.21Q-18.28 31.68 -22.03 31.68Q-26.04 31.68 -31.82 29.18Q-37.6 26.67 -40.74 18.65Q-42.21 15.04 -42.21 11.3Q-42.21 7.29 -40.41 3.28Q-37.0 -4.34 -29.18 -7.42Q-25.5 -8.82 -21.82 -8.82Q-16.74 -8.82 -11.8 -6.08Q-11.26 -6.08 -11.26 -6.95Q-11.26 -8.69 -13.84 -14.84Q-16.41 -20.99 -16.41 -25.8Z", "M-12.73 -50.0Q-9.36 -50.0 -6.17 -44.69Q-2.98 -39.38 -2.98 -32.52Q-0.83 -38.9 4.48 -44.45Q9.79 -50.0 13.81 -50.0Q17.13 -50.0 19.33 -45.52Q21.53 -41.05 21.53 -29.3V-18.47Q24.1 -25.17 27.61 -28.36Q31.13 -31.55 34.77 -31.55Q37.99 -31.55 40.67 -25.34Q43.35 -19.12 43.35 -4.48Q43.35 17.4 22.92 34.61Q22.98 39.65 30.8 50.0H21.8Q19.33 47.8 15.36 39.17Q6.41 44.58 -2.98 44.96V38.74Q7.27 37.24 13.91 32.57L13.43 20.94V-24.91Q13.43 -25.87 13.43 -26.78Q13.43 -41.85 10.97 -41.9Q7.86 -41.85 4.29 -36.03Q0.72 -30.21 -2.65 -19.49V30.21H-10.75V-19.22Q-10.75 -36.43 -11.58 -39.28Q-12.41 -42.12 -14.29 -42.12Q-14.29 -42.12 -14.34 -42.12Q-14.34 -42.12 -14.4 -42.12Q-16.6 -42.12 -21.39 -36.06Q-26.19 -30.0 -27.21 -18.47V30.21H-35.2V-28.18Q-35.2 -38.36 -43.35 -48.61H-35.74Q-29.41 -44.37 -27.48 -34.93Q-26.25 -39.92 -21.34 -44.96Q-16.43 -50.0 -12.73 -50.0ZM21.53 -2.92V27.1Q35.36 13.7 36.65 -4.42Q36.65 -14.77 35.44 -18.5Q34.24 -22.23 32.73 -22.23Q32.73 -22.23 32.52 -22.23Q30.91 -22.23 27.08 -16.7Q23.24 -11.18 21.53 -2.92Z", "M-50.0 30.99H50.0V41.16H-50.0ZM-12.72 14.46H-50.0V4.28H-26.31Q-30.79 -2.68 -30.79 -11.45Q-30.79 -23.83 -22.19 -32.5Q-13.59 -41.16 -1.2 -41.16Q11.24 -41.16 19.91 -32.5Q28.58 -23.83 28.58 -11.45Q28.58 -2.68 24.03 4.28H50.0V14.46H10.31V4.28H10.24Q11.45 3.41 12.58 2.28Q18.34 -3.41 18.34 -11.51Q18.34 -19.68 12.65 -25.37Q6.96 -31.06 -1.2 -31.06Q-9.37 -31.06 -15.06 -25.37Q-20.75 -19.68 -20.75 -11.51Q-20.75 -3.41 -15.06 2.28Q-13.99 3.41 -12.72 4.28Z", "M21.28 22.31Q21.28 28.84 24.31 32.52Q27.34 36.2 32.58 36.26H37.82V29.31H38.05L50.0 39.49L38.05 49.79L37.82 49.56V42.61H32.58Q20.63 42.61 16.63 35.55Q14.04 31.19 13.57 24.25L12.33 -22.25Q12.33 -23.31 12.33 -24.31Q12.33 -40.85 9.62 -40.91Q6.21 -40.85 2.3 -34.46Q-1.62 -28.08 -5.33 -16.3V38.26H-14.21V-16.01Q-14.21 -34.9 -15.13 -38.02Q-16.04 -41.14 -18.1 -41.14Q-18.1 -41.14 -18.16 -41.14Q-18.16 -41.14 -18.22 -41.14Q-20.63 -41.14 -25.9 -34.49Q-31.17 -27.84 -32.28 -15.19V38.26H-41.05V-25.84Q-41.05 -37.02 -50.0 -48.26H-41.64Q-34.7 -43.61 -32.58 -33.25Q-31.22 -38.73 -25.84 -44.26Q-20.45 -49.79 -16.39 -49.79Q-12.68 -49.79 -9.18 -43.97Q-5.68 -38.14 -5.68 -30.61Q-3.33 -37.61 2.5 -43.7Q8.33 -49.79 12.74 -49.79Q16.39 -49.79 18.81 -44.88Q21.22 -39.96 21.22 -27.07V-15.19L21.28 22.25Z", "M39.85 1.3V-32.63L-7.25 14.46L13.93 35.64L6.71 42.85L-14.46 21.68L-42.79 50.0L-42.85 49.93L-49.93 42.85L-50.0 42.79L-21.68 14.46L-42.85 -6.71L-42.79 -6.78L-35.7 -13.86L-35.64 -13.93L-14.46 7.25L32.63 -39.85H-1.3V-50.0H50.0V1.3Z", "M-4.41 -50.0Q2.74 -50.0 5.45 -21.06Q8.16 7.89 9.83 7.62Q17.11 -7.15 30.15 -7.15Q38.24 -7.15 43.35 -0.8Q48.46 5.55 48.46 12.43Q48.46 22.13 43.68 27.84Q38.9 33.56 29.41 33.56Q19.05 33.56 10.9 24.67Q7.95 35.36 3.74 42.55Q-0.47 49.73 -9.69 50.0H-20.92V42.11L-10.63 42.05Q-2.47 41.78 4.55 16.64Q1.2 15.57 -0.94 -10.8Q-3.07 -37.17 -6.95 -37.17Q-9.36 -37.17 -14.51 -21.56Q-19.65 -5.95 -19.65 7.09Q-19.65 8.09 -19.65 9.02L-30.21 9.16Q-30.21 -7.75 -34.93 -24.33Q-39.64 -40.91 -48.46 -41.31V-47.79Q-38.64 -47.79 -33.26 -40.37Q-27.87 -32.95 -25.2 -14.57Q-22.13 -28.01 -19.12 -33.89Q-16.38 -39.97 -12.3 -44.99Q-8.22 -50.0 -4.41 -50.0ZM14.71 15.91Q20.92 25.6 29.61 25.6Q40.37 25.6 40.98 12.43Q40.51 1.94 29.88 0.67Q19.72 0.67 14.71 15.91Z", "M-50.0 22.69Q-28.08 4.42 -20.33 4.42Q-17.3 4.42 -16.42 7.11Q-14.8 11.9 -11.02 11.9Q-7.25 11.9 -1.45 7.11Q4.35 2.33 8.13 2.33Q11.77 2.33 13.39 7.11Q15.14 11.9 18.98 11.9Q22.83 11.9 28.62 7.11Q31.52 4.69 34.29 4.69Q42.65 4.69 50.0 25.99L43.66 29.43Q39.41 16.96 33.01 16.96Q29.57 16.96 25.52 20.53Q19.72 25.66 15.95 25.66Q12.17 25.66 10.49 20.6Q8.6 15.34 4.62 15.34Q0.91 15.34 -4.69 19.86Q-10.55 24.65 -14.26 24.65Q-18.04 24.65 -19.72 19.79Q-21.34 15.07 -24.98 15.07Q-28.69 15.07 -37.39 22.25Q-46.09 29.43 -46.43 29.43L-50.0 22.83ZM-50.0 -9.07Q-28.15 -27.21 -20.33 -27.21Q-17.36 -27.21 -16.42 -24.58Q-14.8 -19.86 -11.02 -19.86Q-7.32 -19.86 -1.52 -24.58Q4.35 -29.43 8.06 -29.43Q11.77 -29.43 13.32 -24.58Q15.14 -19.86 18.91 -19.86Q22.76 -19.86 28.56 -24.58Q31.46 -26.94 34.22 -26.94Q42.65 -26.94 50.0 -5.7L43.66 -2.33Q39.41 -14.8 33.01 -14.8Q29.57 -14.8 25.52 -11.16Q19.66 -5.97 15.95 -5.97Q12.17 -5.97 10.42 -11.09Q8.6 -16.35 4.62 -16.35Q0.91 -16.35 -4.75 -11.77Q-10.55 -6.98 -14.33 -6.98Q-18.04 -6.98 -19.72 -11.83Q-21.34 -16.69 -25.05 -16.69Q-28.76 -16.69 -37.42 -9.51Q-46.09 -2.33 -46.43 -2.33L-50.0 -8.87Z", "M8.05 5.55 -8.05 5.75Q-10.19 28.34 -28.78 49.8L-39.81 50.0Q-19.28 26.54 -17.48 5.75H-37.27V-5.75H-17.48Q-19.35 -26.47 -39.87 -50.0L-28.78 -49.8Q-10.19 -28.41 -8.05 -5.75H8.12Q10.19 -28.41 28.84 -49.8L39.87 -50.0Q19.35 -26.47 17.55 -5.75H37.27L37.2 5.75H17.41Q19.35 26.54 39.87 50.0L28.78 49.8Q10.13 28.34 8.05 5.75Z"]
function wheel(a,b,aspects=[]){
 const {asc:origin,mc,cusps}=a.geo
 const point=(r,u)=>[300-r*Math.cos((u-origin)*deg),300+r*Math.sin((u-origin)*deg)]
 const line=(p,q,tone=1,width=.7)=>'<path data-tone="'+tone+'" d="M'+p.join(' ')+'L'+q.join(' ')+'" stroke="currentColor" stroke-width="'+width+'" fill="none"/>'
 function at(r,u,s,size,tone){const [x,y]=point(r,u);return label(x,y+size*.34,s,size,tone)}
 function icon(r,u,id,size,tone){
  const [x,y]=point(r,u),k=size/100
  return '<path data-shape="'+[x,y,k].join(' ')+'" data-tone="'+tone+'" transform="translate('+x+' '+y+') scale('+k+')" d="'+glyphs[id]+'"/>'
 }
 let svg='<svg class="west-wheel" role="img" aria-label="Tropical '+a.geo.mode+' wheel" viewBox="0 0 600 600">'
 const core=b?111:162
 for(const r of [267,231,215,...(b?[163]:[]),core,core-23])svg+='<circle cx="300" cy="300" r="'+r+'" fill="none" stroke="currentColor"/>'
 for(let j=0;j<360;j++){
  svg+=line(point(231,j),point(j%30===0?267:j%10===0?216:j%5===0?221:227,j),1,j%5===0?1:.48)
  if(j%30===0)svg+=icon(249,j+15,12+j/30,21,1)
 }
 for(let j=0;j<12;j++){
  const h=cusps[j],centre=h+norm(cusps[(j+1)%12]-h)/2
  svg+=line(point(core-23,h),point(core,h),1,1.2)+line(point(211,h),point(217,h),1,1.5)+at(core-11,centre,j+1,12,1)
 }
 for(const [u,s] of [[origin,'ASC'],[origin+180,'DSC'],[mc,'MC'],[mc+180,'IC']]){
  svg+=line(point(267,u),point(276,u),1,2)+at(282,u,s,12,0)
 }
 if(!b){
  const ps=a.planets.slice(0,10)
  aspects=ps.flatMap((first,i)=>ps.slice(i+1).map(second=>({first,second,...nearestAspect(first.tropical.longitude,second.tropical.longitude)}))).filter(x=>x.name).sort((x,y)=>x.exactOrb-y.exactOrb)
 }
 for(const c of aspects.slice(0,b?6:12)){
  const R=core-23
  svg+=line(point(R,c.first.tropical.longitude),point(R,c.second.tropical.longitude),['Trine','Sextile'].includes(c.name)?2:3,1.2)
 }
 ;[a,b].filter(Boolean).forEach((chart,j)=>{
  const R=j?163:215
  const seq=spread(chart.planets,j?16:12)
  // Balance the displacement on both sides of a close conjunction.
  for(let n=0;n<24;n++)for(let i=0;i<seq.length;i++){
    const p=seq[i],next=seq[(i+1)%seq.length],prev=seq[(i+seq.length-1)%seq.length]
    const gap=j?16:12,delta=norm(p.u-p.angle+180)-180
    p.angle+=Math.max(gap-norm(p.angle-prev.angle),Math.min(delta,norm(next.angle-p.angle)-gap))
  }
  for(const {p,u,angle} of seq){
    const tone=j?2:0
    svg+=line(point(R,u),point(R-4,u),j?2:1,2.4)+line(point(R-4,u),point(R-12,angle),j?2:1,.95)
    svg+=icon(R-22,angle,chart.planets.indexOf(p),16,tone)+at(R-40,angle,p.tropical.degree+'°'+(p.retrograde&&!a.isComposite?'R':''),10,tone)
  }
 })
 return svg+'</svg>'
}
function render(i){
 active=i
 const [a,b]=charts,v=vedicMatching(a,b),w=westernComparison(a,b),A=a.input.name,B=b.input.name,sections=[]
 setup(a,b,w);w.composite.isComposite=true; $("systems").hidden=i===0
 const add=(title,content)=>sections.push([title,(!sections.length&&b.input.unknownTime?note('Birth time unknown for the second profile. Noon is a placeholder. Houses, angles and time-sensitive placements are provisional.'):'')+content])
 const scores=pair(metric('Ashtakoota Milan',v.total,36),metric('Western synastry',w.overall,100))
 const cats=Object.entries(w.scores).sort((x,y)=>y[1]-x[1]),loss=v.rows.filter(r=>r[1]<r[2]).sort((x,y)=>y[2]-y[1]-x[2]+x[1])
 const summary=loss.length?loss.map(([n,x,m])=>n+' ('+(m-x)+' points)').join(', '):'No deductions'
 const contacts=w.aspects.map(x=>[x.first.name,x.name,x.second.name,x.exactOrb.toFixed(2)+'°'])
 const planets=(key)=>table(['Body',A,B],['Ascendant',...a.planets.map(p=>p.name)].map(n=>[n,...charts.map(c=>{const p=n==='Ascendant'?c.ascendant:planet(c,n);return fmt(p[key])+(p.retrograde?' ℞':'')})]))
 const profile=pair(...charts.map((c,j)=>card(c.input.name,'<p>'+c.input.date+' · '+c.input.time+' · '+c.input.place+'<br>UTC offset '+c.input.utcOffset+' min · '+c.input.latitude+'°, '+c.input.longitude+'°</p>'+table(['Placement','Position'],[['Ascendant',fmt(c.ascendant.sidereal)],['Moon',fmt(moon(c))],['Nakshatra',c.nakshatra.name+' · Pada '+c.nakshatra.pada],['Star lord',c.nakshatra.lord],['Moon lord',SIGN_LORD[moon(c).signIndex]]]))))
 const dynamics=table(['Area','Index','Pairs checked'],cats.map(([n,x])=>[n,x+'/100',CATEGORIES[n].map(p=>p.join(' / ')).join(' · ')]))
 const mars=table(['Mars from',A,B],['Ascendant','Moon','Venus'].map(n=>[n,...[v.manglikA,v.manglikB].map(m=>'House '+m.houses[n]+([1,2,4,7,8,12].includes(m.houses[n])?' · flagged':''))]))
 const vr=table(['Factor','Points','Deduction'],v.rows.map(([n,x,m])=>[n,x+' / '+m,m-x]))
 const intro='<p>These are the existing studio’s simplified rules. A different matching tradition may give different results. The points are not probabilities.</p>'
 const tie=cats[0][1]===cats.at(-1)[1]
 const top=tie?'All categories have the same index.':cats[0][0]+' leads at '+cats[0][1]+'/100. '+cats.at(-1)[0]+' is lowest at '+cats.at(-1)[1]+'/100.'
 const meanings={Sun:'identity and recognition',Moon:'emotional security',Venus:'affection and values',Mars:'initiative and conflict',Mercury:'communication',Jupiter:'growth and beliefs',Saturn:'limits and responsibility',Uranus:'freedom and change',Neptune:'ideals and expectations',Pluto:'power and vulnerability'}
 const themes=['Ask whether reassurance or space is more useful after a disagreement.','Compare how each person interprets the same message before debating intentions.','Discuss how you each initiate affection and how you signal a need for space.','Agree on who takes responsibility for tasks that neither person enjoys.','Identify whose plans would change most if one person accepted a new opportunity.']
 function readTheme(n){
  const hits=pairs(n).filter(r=>r[1]!=='Outside orb').sort((a,b)=>parseFloat(a[1].split('·')[1])-parseFloat(b[1].split('·')[1]))
  if(!hits.length)return '<p>All three pairs sit outside the configured orbs. The displayed 50 is a default value. These contacts provide no basis for judging this area as strong or weak.</p>'
  const [one,two]=hits[0][0].split(' / '),aspect=hits[0][1].split(' ')[0]
  const tone={Trine:'A trine traditionally suggests an easy exchange. The risk is assuming that ease means both people want the same thing.',Sextile:'A sextile is traditionally read as an opportunity. It may take a deliberate conversation to make use of it.',Conjunction:'A conjunction concentrates both themes. Where one person feels understood, the other may sometimes feel crowded.',Square:'A square is often read as competing needs. Look for the moment when a difference in priorities starts to feel personal.',Opposition:'An opposition puts two perspectives in focus. Notice whether each person tends to defend one side of the issue.'}
  return '<p>The closest contact scored here is '+A+'’s '+one+' and '+B+'’s '+two+' ('+hits[0][1]+'). This pairs '+meanings[one]+' with '+meanings[two]+'. '+tone[aspect]+'</p><p>'+themes[refs.indexOf(n)]+' '+(hits.length<3?(3-hits.length)+' of the three pairs received the default 50.':'All three pairs fell within the allowed orbs.')+'</p>'
 }
 const key=loss[0]
 const largest=key?key[0]+' accounts for '+(key[2]-key[1])+' of the '+(36-v.total)+' missing points. '+({Nadi:'Both birth stars fall in the '+v.nadiA+' group. Check the two star quarters before considering any tradition-specific exceptions.',Bhakoot:'Compare the Moon signs, '+moon(a).sign+' and '+moon(b).sign+', before interpreting this deduction.',Gana:'The assigned groups are '+v.ganaA+' and '+v.ganaB+'. This is a temperament classification, not a verdict on character.',Yoni:'The symbols are '+v.yoniA+' and '+v.yoniB+'. The simplified matrix treats every different pair alike.',Tara:'The result is directional. Reversing the order of the profiles can change this count.'}[key[0]]||'The calculation below shows which rule produced this deduction.'):'Every factor received its maximum under this scoring method.'
 if(typeof receipt!=='undefined')receipt.hidden=true

 document.querySelector('nav').innerHTML=tabs.map((s,j)=>'<button aria-pressed="'+(i===j)+'" onclick="render('+j+');window.scrollTo(0,0)">'+s+'</button>').join('')
 const checks=note('Mars is checked in houses 1, 2, 4, 7, 8 and 12 using 30° intervals from each reference longitude. A flag is a screening result. No Manglik, Nadi or Bhakoot cancellation has been applied.')
 const overlays=table(['Planet',A+' in '+B,B+' in '+A,'Area of life'],w.overlays.map(o=>{const houses=['Identity','Resources','Communication','Home','Creativity','Daily routines','Partnership','Shared commitments','Beliefs','Career','Friends','Privacy'];return [o.name,'H'+o.aInB,'H'+o.bInA,houses[o.aInB-1]+' / '+houses[o.bInA-1]]}))
 const refs=['Emotional','Communication','Romance','Commitment','Growth']
 const questions=['When you are upset, do you prefer reassurance, advice or time alone?','How will you know that a difficult conversation has actually resolved the issue?','What makes affection feel natural rather than expected?','Which responsibilities should be shared, and which should remain independent?','If one partner moves for work, how will the other partner’s goals be protected?']
 const pairs=n=>CATEGORIES[n].map(([x,y])=>{let p=nearestAspect(planet(a,x).tropical.longitude,planet(b,y).tropical.longitude);return [x+' / '+y,p?p.name+' · '+p.exactOrb.toFixed(2)+'°':'Outside orb',aspectValue(p)]})
 const method=note('Trines and sextiles start at 88, conjunctions at 75, squares and oppositions at 43. Subtract three times the orb in degrees, rounded to a whole number. A pair outside the allowed orb receives 50. The studio rounds each category average, then averages the five categories. The selected pairs are directional, so changing partner order can change the result.')
 const measured=cats.filter(([n])=>pairs(n).some(r=>r[1]!=='Outside orb'))
 const highlight=measured.length?'<h3>What stands out in '+measured[0][0].toLowerCase()+'</h3>'+readTheme(measured[0][0]):'<p>All category scores defaulted to 50. No selected pair was inside its allowed orb.</p>'
 const review='<h3>What to verify first</h3><p>'+largest+'</p>'
 function chartPair(mode){
   const western=mode==='Western',nine=mode==='D9',cs=nine?[v.d9A,v.d9B]:[a,b]
   const pos=p=>western?p.tropical:vpos(p),house=western?wh:vh
   const draw=c=>western?wheel(c):vedicGrid(c)
   const bodies=cs[0].planets.map((p,k)=>[abbr(p)+' · '+p.name,...cs.map(c=>{
     const q=c.planets[k]
     return fmt(pos(q))+' · H'+house(c,q)+(q.retrograde?' R':'')
   })])
   const caption=western?'Tropical zodiac · Equal houses start at the left Ascendant. Ticks mark the positions. Labels move apart for readability.':nine?'Navamsa · Each 3°20′ division maps to a D9 sign. A small birth-time change may shift the Ascendant.':'Lahiri sidereal · First house at the top, counted counterclockwise. H denotes the whole-sign house. R denotes retrograde motion.'
   const insight=cs.map((c,j)=>{
    const who=j?B:A
    if(western){const m=planet(c,'Moon');return who+' · Moon in '+m.tropical.sign+', house '+wh(c,m)+'.'}
    const sign=(asc(c).signIndex+6)%12,lord=SIGN_LORD[sign],ruler=planet(c,lord)
    return who+' · Seventh house in '+SIGNS[sign]+', ruled by '+lord+' in H'+vh(c,ruler)+'.'
   }).join(' ')
   return pair(card(A,draw(cs[0])),card(B,draw(cs[1])))+'<p>'+caption+'</p>'+table(['Body',A,B],[['Ascendant',...cs.map(c=>fmt(western?c.ascendant.tropical:asc(c)))],...bodies])+note(insight+(western?' The Moon is traditionally read for emotional needs.':' These are whole-sign houses, distinct from the equal-house checks.'))
 }
 function chartsV(){
  add('D1 · Birth charts',chartPair('D1'))
  add('D9 · Navamsa',chartPair('D9'))
 }
 function chartsW(){
  for(const [j,c] of charts.entries()){
   const g=c.geo
   const rows=c.planets.map((p,n)=>[westernName(p)+(p.retrograde?' R':''),zodiac(p.tropical.longitude),'H'+wh(c,p),'H'+(n+1)+' · '+zodiac(g.cusps[n])])
   const who=j?B:A
   add('Natal wheel · Person '+(j?'B':'A'),'<p>'+who+' · '+g.mode+' houses · Tropical · '+c.utcDate.toISOString().slice(0,16).replace('T',' ')+' UTC</p>'+wheel(c)+
   '<p>ASC '+zodiac(g.asc)+' · MC '+zodiac(g.mc)+' · R = retrograde. The node pair uses mean positions.</p>'+
   table(['Body','Longitude','House','House cusps'],rows)+
   (g.polar?note('High latitude: Placidus is unavailable here. Verify the rising point before interpretation.'):''))
  }
  add('Synastry wheel',wheel(a,b,w.aspects)+'<p>Outer ring · '+A+'. Inner blue ring · '+B+'. Houses follow '+A+' ('+a.geo.mode+'). Blue lines show trines and sextiles. Copper marks other contacts. Ticks show the true longitudes even when labels move apart.</p>'+table([A,'Aspect',B,'Orb'],contacts.slice(0,6)))
  const cp=w.composite
  add('Composite chart','<p>Shorter-arc midpoints · Equal houses from the midpoint Ascendant. MC is the midpoint of the two meridians, independent of the tenth cusp.</p>'+wheel(cp)+table(['Point','Tropical midpoint','House'],[['Ascendant',zodiac(cp.geo.asc),'1'],['Midheaven',zodiac(cp.geo.mc),wh(cp,{tropical:{longitude:cp.geo.mc}})],...cp.planets.map(p=>[westernName(p),zodiac(p.tropical.longitude),wh(cp,p)])]))
 }
 if(i===0){
 add('Birth profiles','<p>Lahiri sidereal zodiac · Both charts use the local time and UTC offset entered above.</p>'+profile)
 add('Ashtakoota Milan',metric('Total points',v.total,36)+note('Points deducted by factor · '+summary)+review+vr+intro)
 const angle=Math.abs(moon(a).signIndex-moon(b).signIndex),gap=Math.min(angle,12-angle)
 const reasons=['The studio compares the element groups of the two Moon signs. Equal groups receive one point, different groups half a point.','The shorter distance is '+gap+' sign steps. The studio awards 2 points for up to two steps, 1 for three or four and 0.5 for a wider gap.','Counting inclusively from '+A+' to '+B+' gives '+((v.moonB.index-v.moonA.index+27)%27+1)+' stars. This simplified check uses one direction only, with remainders 3, 5 and 7 scoring one point and the others three.','The birth stars are associated with '+v.yoniA+' and '+v.yoniB+'. The studio gives four points for identical symbols and two otherwise. It does not use a full pair matrix.','The Moon sign rulers are '+SIGN_LORD[moon(a).signIndex]+' and '+SIGN_LORD[moon(b).signIndex]+'. A shared ruler or mutual friendship receives five points, one-way friendship three and other pairings one.','The two groups are '+v.ganaA+' and '+v.ganaB+'. Identical groups receive six points. A mixed pairing involving Rakshasa gets one, other mixed pairings three.','The shorter distance between the Moon signs is '+gap+' steps. This implementation assigns zero for one or five steps and seven otherwise.','The two classifications are '+v.nadiA+' and '+v.nadiB+'. Identical groups receive zero, and different groups receive eight. This cannot establish a health or fertility outcome.']
 add('Eight factor interpretations',v.rows.map(([n,x,m],j)=>'<article><div class="bar"><strong>'+n+'</strong><b>'+x+' / '+m+'</b></div><p>'+reasons[j]+'</p><small>Reflection</small><div>'+['Which personal values are non-negotiable?','How do you divide decision-making?','How does each person respond when plans change?','How do you express affection and communicate boundaries?','Can each person explain the other’s reasoning?','Who returns to an unfinished conversation first?','Where do you want to build a home?','Which birth details still need verification?'][j]+'</div></article>').join(''))
 add('Mars and partnership',mars+checks+table(['Indicator',A,B],[['Seventh sign',v.seventhA.sign,v.seventhB.sign],['Ruler and house',...[v.seventhA,v.seventhB].map(s=>s.lord+' · H'+s.house)],['Darakaraka',v.darakarakaA.name,v.darakarakaB.name]])+'<p>Darakaraka is the lowest degree within a sign among the seven classical planets. The seventh lord is read here by equal 30° intervals. The D1 diagrams below use whole signs, so house labels may differ.</p>')
 chartsV()
 }else if(i===1){
 add('Synastry overview',metric('Western index',w.overall,100)+note(top)+highlight+dynamics)
 chartsW()
 add('Five relationship themes',cats.map(([n,x])=>card(n+' · '+x+'/100',table([A+' / '+B,'Contact','Points'],pairs(n))+readTheme(n))).join('')+method)
 add('Aspect register','<p>'+contacts.length+' contacts, closest first. Orb measures the distance from the exact angle. The limits are 8° for conjunctions, 5° for sextiles, 7° for squares and trines, and 8° for oppositions.</p>'+table([A,'Aspect',B,'Orb'],contacts))
 add('House overlays','<p>Read across each row to see where one person’s planet falls in the other’s selected house system. The final column follows the same order.</p>'+overlays)
 }else{
 add('Relationship overview',scores+note(top)+review+highlight+'<h3>What shaped these scores?</h3><p>The Vedic total reflects eight weighted factors. Deductions by factor · '+summary+'.</p><p>The Western index uses five equally weighted themes. A neutral 50 may mean no measured contact, so the aspect list matters. The two methods do not produce a single combined percentage.</p>')
 add('Partner profiles',profile)
 add('Reading both systems',refs.map((n,j)=>{let [k,x,m]=v.rows[[6,4,3,5,2][j]],ps=pairs(n).filter(r=>r[1]!=='Outside orb');return card(n,'<small>'+k+' · '+x+'/'+m+'　 /　 Western · '+w.scores[n]+'/100</small><p>'+['Bhakoot compares Moon sign distance. Western contacts examine how the two Moons relate to the Sun, Venus and each other.','Graha Maitri compares Moon sign rulers. Mercury contacts explore a separate question about how ideas are expressed.','Yoni uses symbolic birth-star pairings. Venus and Mars contacts describe a different tradition of interpreting attraction.','Gana addresses temperament. Saturn contacts are used to explore structure, limits and responsibility.','Tara uses a count between birth stars. Jupiter contacts are a separate lens on encouragement and shared plans.'][j]+'</p><p>'+(ps.length?ps.map(r=>r[0]+' · '+r[1]).join(' • '):'None of the selected pairs falls within the configured orb. This category defaults to 50.')+'</p>'+readTheme(n)+note(questions[j]))}).join(''))
 add('Factors needing review',mars+checks+note('Nadi · '+v.nadiA+' and '+v.nadiB+'. Bhakoot · '+v.rows[6][1]+'/7. Verify the Moon positions, star quarters and any tradition-specific exceptions before interpreting these results.'))
 add('Supporting evidence','<h3>Vedic deductions</h3>'+vr+'<h3>Closest Western contacts</h3>'+table([A,'Aspect',B,'Orb'],contacts.slice(0,8))+'<h3>House overlays</h3>'+overlays)
 chartsV();chartsW()
 add('Discussion guide',card('When a decision stalls','Each person writes down one decision they want to make together. Compare the deadline, who needs to be consulted and what each person would be giving up.')+card('Home and family','Describe a typical week, including work hours, household responsibilities and visits from family. Identify the first expectation you would need to negotiate.')+card('After an argument','Agree on a phrase for asking for a pause and a specific time to come back. Decide whether the first step should be listening, reassurance or practical help.')+intro+method)
 }
 document.querySelector('aside').innerHTML='<small>In this report</small>'+sections.map(([t],j)=>'<a href="#chapter'+j+'">'+String(j+1).padStart(2,'0')+'　'+t+'</a>').join('')
 $('report').innerHTML=sections.map(([t,c],j)=>'<section id="chapter'+j+'"><small>'+tabs[i]+'　 /　 '+String(j+1).padStart(2,'0')+'</small><h2>'+t+'</h2>'+c+'</section>').join('')
}function markChapter(){
 const links=[...document.querySelectorAll('aside a')]
 const current=[...document.querySelectorAll('#report section')].filter(s=>s.getBoundingClientRect().top<150).length-1
 links.forEach((link,j)=>link.classList.toggle('current',j===Math.max(0,current)))
}
window.addEventListener('scroll',markChapter,{passive:true})
let ready=false
window.embedReport=(a,b,theme)=>{
 document.body.classList.toggle('day',theme==='light')
 if(ready)return
 charts=[a,b].map(p=>calculateChart({...p,name:esc(p.name),place:esc(p.place)}))
 render(active)
 ready=true
 markChapter()
}
