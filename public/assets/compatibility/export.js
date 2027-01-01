// Draw one A4 sheet at a time. Never split a chart or table row.
async function exportReport(root,title,names){
 const pdf=await window.makePDF(),canvas=document.createElement('canvas')
 canvas.width=1190;canvas.height=1684
 const ctx=canvas.getContext('2d')
 ctx.scale(2,2)
 const mark=new Image()
 mark.src='/asterism-astro-logo-transparent.png'
 await mark.decode()
 const ink='#102442',gold='#825917',muted='#29394d'
 let y,page=0,chapter=""
 function text(value,x,top,size=11,color=ink,face='Arial',align='left'){
   ctx.font=size+'px '+(face==='Georgia'?'Georgia, serif':'Arial, sans-serif');ctx.fillStyle=color;ctx.textAlign=align
   ctx.fillText(value,x,top)
 }
 function wrap(value,w,size){
   ctx.font=size+'px Arial, sans-serif'
   const lines=[];let row=''
   for(let word of value.trim().split(/\s+/)){
     if(row&&ctx.measureText(row+' '+word).width>w){lines.push(row);row=''}
     for(const ch of word){
       if(ctx.measureText((row?row+' ':'')+word).width<=w)break
       let part=''
       while(word.length&&ctx.measureText(part+word[0]).width<=w){part+=word[0];word=word.slice(1)}
       lines.push(part)
     }
     row+=(row?' ':'')+word
   }
   if(row)lines.push(row)
   return lines
 }
 function rule(t){ctx.fillStyle='#d6c7a9';ctx.fillRect(36,t,523,.7)}
 function start(){
   page++;ctx.fillStyle='#fffefa';ctx.fillRect(0,0,595,842)
   ctx.fillStyle=nav;ctx.fillRect(0,0,595,51)
   ctx.fillStyle='#d8ad54';ctx.fillRect(0,51,595,2)
   text('Asterism Astro',36,33,19,sand,'Georgia')
   text(title.toUpperCase(),559,32,10,sand,'Arial','right');rule(52)
   rule(796);text('PRIVATE   /   COMPATIBILITY REPORT',36,816,9,gold)
   text(String(page).padStart(2,'0'),559,816,10,gold,'Arial','right')
   y=76
 }
 async function commit(){
   if(page>0){
     ctx.save();ctx.globalAlpha=.066;ctx.globalCompositeOperation='multiply'
     ctx.drawImage(mark,126,249,343,343);ctx.restore()
   }
   const img=await pdf.embedJpg(canvas.toDataURL('image/jpeg',.95))
   pdf.addPage([595,842]).drawImage(img,{x:0,y:0,width:595,height:842})
 }
 async function room(h){if(y+h>784){await commit();start();return true}}
 async function paragraph(s,size=11,color=muted,after=8,keep=0){
   const lines=wrap(s,519,size),step=size*(chapter==="Reading both systems"?1.23:1.32)
   await room(lines.length*step+after+keep)
   for(const line of lines){text(line,37,y,size,color);y+=step}
   y+=chapter==="Reading both systems"?Math.min(4,after):after
 }
 async function table(el){
   const [head,...rows]=Array.from(el.querySelectorAll('tr'))
   if(!head)return
   const width=523/head.children.length
   const offsets=head.children[3]?.textContent==="House cusps"?[0,108,260,320,523]:Array.from({length:head.children.length+1},(_,i)=>i*width)
   function layout(tr){return Array.from(tr.children,(c,i)=>wrap(c.textContent,offsets[i+1]-offsets[i]-13,10))}
   function height(cells){return Math.max(...cells.map(c=>c.length))*12+(rows.length>10?5:8)}
   let rowIndex=0
   function draw(cells,header){
     ctx.fillStyle=header?nav:((rowIndex++%2)?'#edf2f6':'#fffefa');ctx.fillRect(36,y-10,523,height(cells)-1)
     cells.forEach((lines,i)=>lines.forEach((s,j)=>text(s,42+offsets[i],y+4+12*j,10,header?sand:ink)))
     y+=height(cells)
   }
   const h=layout(head)
   if(rows.length>20 && y+height(h)+rows.reduce((n,r)=>n+height(layout(r)),0)>778){
     const index=Math.ceil(rows.length/2)
     draw(h,true)
     for(const row of rows.splice(0,index)){
       const cells=layout(row)
       if(await room(height(cells)))draw(h,true)
       draw(cells,false)
     }
     await commit();start();text(chapter+'   /   continued',36,y,17,gold,'Georgia');y+=30
   }
   const full=height(h)+rows.reduce((sum,row)=>sum+height(layout(row)),0)
   await room(full<=470 ? full : height(h)+(rows.length?height(layout(rows[0])):0));draw(h,true)
   for(const tr of rows){const cells=layout(tr);if(await room(height(cells)))draw(h,true);draw(cells,false)}
   y+=17
 }
 function chart(el,x,top,w){
   ctx.save();ctx.translate(x,top)
   const k=w/Number(el.getAttribute('viewBox').split(' ')[2]);ctx.scale(k,k)
   for(const e of el.children){
     const a=n=>Number(e.getAttribute(n));const tone=Number(e.getAttribute('data-tone'));const color=[ink,gold,'#006b88','#b63e40'][tone]||ink;ctx.strokeStyle=tone?color:gold;ctx.lineWidth=Math.max(1.05,a('stroke-width')||.8)
     if(e.localName==='circle'){ctx.beginPath();ctx.arc(a('cx'),a('cy'),a('r'),0,2*Math.PI);ctx.stroke()}
     if(e.localName==='path'){
       const shape=e.getAttribute('data-shape'),path=new Path2D(e.getAttribute('d'))
       if(shape){const [px,py,k]=shape.split(' ').map(Number);ctx.save();ctx.translate(px,py);ctx.scale(k,k);ctx.fillStyle=color;ctx.fill(path);ctx.restore()}
       else ctx.stroke(path)
     }
     if(e.localName==='text')text(e.textContent,a('x'),a('y'),a('font-size')*1.08,color,'Arial','center')
   }
   ctx.restore()
 }
 async function render(el){
   let s=el.textContent
   if(el.classList.contains('pair')&&el.querySelectorAll('svg').length===2){
     await room(282)
     Array.from(el.children).forEach((c,i)=>{
       const x=37+265*i
       wrap(c.querySelector('h3').textContent,250,11).forEach((n,j)=>text(n,x,y+13*j,11,gold))
       chart(c.querySelector('svg'),x+5,y+22,244)
     });y+=280;return
   }
   if(el.localName==='svg'){const w=chapter==="Composite chart"?284:chapter.startsWith("Natal wheel")?303:374;await room(w+14);chart(el,(595-w)/2,y,w);y+=w+14;return}
   if(el.localName==='table')return table(el)
   if(el.localName==='meter')return
   if(el.classList.contains('metric')){
     await room(71);ctx.fillStyle=nav;ctx.fillRect(36,y-8,523,55)
     text(el.querySelector('small').textContent,51,y+25,15,sand)
     text(el.querySelector('div').textContent,540,y+27,22,'#fffefa','Georgia','right')
     y+=65;return
   }
   if(el.localName==='article' && chapter==='Discussion guide'){
     const [head,body]=el.children
     if(body){await room(165);await render(head);await paragraph(body.textContent,12);y+=20;rule(y);y+=26;rule(y);y+=34;return}
   }
   if(el.localName==='article') {
     if(chapter==='Eight factor interpretations'){rule(y-6);y+=19}
     else await room(el.querySelector('table')?222:132)
   }
   if(el.localName==='small')return paragraph(s,10,gold,2,78)
   if(el.localName==='h2'){text(s,36,y+12,27,ink,'Georgia');rule(y+31);y+=57;return}
   if(el.classList.contains('call')){
     const lines=wrap(s,482,11),h=lines.length*15+20
     await room(h+10);ctx.fillStyle='#f6f1e6';ctx.fillRect(36,y-9,523,h)
     ctx.fillStyle=gold;ctx.fillRect(36,y-9,2,h)
     lines.forEach((line,i)=>text(line,49,y+11+i*15,11,ink));y+=h+(chapter==="Reading both systems"?11:16);return
   }
   if(el.localName==='h3')return paragraph(s,15,ink,6,108)
   if(el.classList.contains('bar'))return paragraph(Array.from(el.children,e=>e.textContent).join('    ·    '),14,gold,4,65)
   if(el.classList.contains('score'))return paragraph(s,22,ink)
   if(!el.children.length)return paragraph(s,11,el.classList.contains('call')?gold:muted)
   for(const c of el.children)await render(c)
 }
 const toc=[],profiles=typeof charts==='undefined'?[]:charts.map(c=>c.input)
 const nav='#0b1627',sand='#eed49b'
 pdf.setTitle(title+' | Asterism Astro')
 pdf.setAuthor('Asterism Astro')
 ctx.fillStyle=nav;ctx.fillRect(0,0,595,842)
 ctx.strokeStyle='#886f42';ctx.lineWidth=.7;ctx.strokeRect(22,22,551,798);ctx.strokeRect(27,27,541,788)
 const center=(s,t,size,color=sand,font='Georgia')=>text(s,297.5,t,size,color,font,'center')
 center('Asterism Astro',91,26)
 center('A S T R O L O G Y    S T U D I O',115,9,sand,'Arial')
 for(const [x,r] of [[298,94],[298,84],[271,51],[325,51]]){
   ctx.beginPath();ctx.arc(x,260,r,0,Math.PI*2);ctx.stroke()
 }
 ctx.beginPath();ctx.ellipse(298,260,119,34,-.36,0,Math.PI*2);ctx.stroke()
 ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.arc(298,260,80,0,2*Math.PI);ctx.fill();ctx.drawImage(mark,217,179,162,162)
 center('C O M P A T I B I L I T Y     /     R E P O R T',412,10,sand,'Arial')
 center(title,468,39,'#fff8e8')
 ctx.fillStyle='#977b47';ctx.fillRect(232,507,131,1)
 const sample=names.endsWith(' · Sample')
 wrap(names.replace(/ · Sample$/,''),415,21).forEach((s,j)=>center(s,553+28*j,21,'#fff8e8'))
 profiles.forEach((p,j)=>center('Person '+(j?'B':'A')+'    /    '+p.date+'    ·    '+p.time+'    ·    '+p.place,662+j*22,11,'#ddd4c4','Arial'))
 center(sample?'SAMPLE PROFILES     /     PRIVATE PREVIEW':'ASTERISM ASTRO     /     PERSONAL REPORT',773,9,sand,'Arial')
 await commit()
 page=2
 for(const section of root.children){
   start()
   const heading=section.querySelector('h2').textContent
   toc.push([heading,page])
   chapter=heading
   let count=0
   for(const part of section.children){
     if(heading==='Supporting evidence' && part.textContent==='House overlays'){
       await commit();start();text('Supporting evidence   /   continued',36,y,17,gold,'Georgia');y+=35
     }
     if(part.localName==='article'){
       count++
       if((heading==='Reading both systems'&&count===3)||(heading==='Eight factor interpretations'&&count===5)||(heading==='Five relationship themes'&&[3,5].includes(count))){
         await commit();start();text(heading+'   /   continued',36,y,17,gold,'Georgia');y+=36
       }
     }
     await render(part)
   }
   await commit()
 }
 page=1;start()
 text('Report contents',36,111,30,ink,'Georgia')
 text('CHAPTER',38,152,9,gold);text('PAGE',559,152,9,gold,'Arial','right');rule(164)
 toc.forEach(([name,num],i)=>{
   let t=196+i*Math.min(53,405/Math.max(1,toc.length-1))
   text(String(i+1).padStart(2,'0'),38,t,11,gold)
   text(name,78,t,17,ink,'Georgia')
   text(String(num).padStart(2,'0'),558,t,13,ink,'Arial','right');rule(t+12)
 })
 y=644
 text('How to read this report',37,y,19,ink,'Georgia');y+=30
 await paragraph('Start with the findings, then use the tables to check the placements behind them. Each house overlay is directional. A planet in the first column belongs to the first profile unless the heading says otherwise.')
 await paragraph('The scoring methods are simplified interpretations. No score predicts the outcome of a relationship. Confirm the recorded birth times and local UTC offsets before interpreting the house placements.')
 ctx.save();ctx.globalAlpha=.066;ctx.drawImage(mark,126,249,343,343);ctx.restore()
 const contents=await pdf.embedJpg(canvas.toDataURL('image/jpeg',.95))
 pdf.insertPage(1,[595,842]).drawImage(contents,{x:0,y:0,width:595,height:842})
 canvas.width=0
 return pdf.save()
}
let pdfUrl
const receipt=$('receipt')
function statusMessage(s){receipt.hidden=false;receipt.textContent=s}
$('printNow').onclick=()=>{
 statusMessage('If the print dialog does not open, use Save PDF and print from the file.')
 try{window.print()}catch{}
}
$('savePDF').onclick=async()=>{
 const btn=$('savePDF'),title=tabs[active],filename='Asterism Astro - '+title+'.pdf'
 btn.disabled=true;statusMessage('Preparing '+title+'…')
 try{
  const copy=$('report').cloneNode(true);copy.querySelectorAll('br').forEach(e=>e.replaceWith(' · '))
  const bytes=await exportReport(copy,title,charts.map(c=>{const t=document.createElement('textarea');t.innerHTML=c.input.name;return t.value}).join(' & ')+(example?' · Sample':''))
  if(pdfUrl)URL.revokeObjectURL(pdfUrl)
  pdfUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
  statusMessage(title+' is ready.')
  const open=document.createElement('a'),download=document.createElement('a')
  open.href=download.href=pdfUrl;open.target='_blank';open.rel='noopener';open.textContent='Open PDF'
  download.download=filename;download.textContent='Download again'
  receipt.append(open,download);download.click()
 }catch(e){console.error(e);statusMessage('PDF generation failed. Try Print in a full browser.')}
 finally{btn.disabled=false}
}
