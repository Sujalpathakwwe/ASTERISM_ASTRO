import React,{useState} from 'react'
import {calculateChart} from './engine'
import {WesternWheel,NorthIndianChart} from './ChartViews'
const places={'New Delhi':[28.6139,77.209],'Mumbai':[19.076,72.878],'Bengaluru':[12.97,77.59],'Jaipur':[26.91,75.79],'Kolkata':[22.57,88.36],'Chennai':[13.08,80.27],'Hyderabad':[17.38,78.48],'London':[51.507,-.128],'New York':[40.71,-74.006],'Dubai':[25.2,55.27]}
const topics=[['Career',10,'Will I get the job I interviewed for?','the role, recognition and the hiring decision'],['Relationship',7,'Will we reconnect?','the other person and your agreement'],['Travel',9,'Will my overseas trip go ahead?','long-distance journeys and study abroad'],['Property',4,'Will I find a home this month?','your home and the property itself'],['Lost item',2,'Where should I look for my missing ring?','your possessions and where you keep them']]
const rulers='Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter'.split(' ')
const fmt=p=>p.sign+' '+p.degree+'° '+String(p.minute).padStart(2,'0')+'′'
export default function Horary(){
const [q,Q]=useState(''),[topic,T]=useState(0),[place,P]=useState('New Delhi'),[gps,G]=useState(null),[msg,M]=useState(''),[west,W]=useState(false),[result,R]=useState(null)
const [name,h,example,subject]=topics[topic]
function locate(){M('Locating…');if(!navigator.geolocation)return M('Choose a city instead.');navigator.geolocation.getCurrentPosition(({coords:c})=>{G([c.latitude,c.longitude]);P('My location');M('')},()=>M('Location unavailable. Choose a city instead.'),{timeout:8000})}
function cast(e){e.preventDefault();if(!q.trim())return M('Enter one question first.');const [latitude,longitude]=places[place]||gps,now=new Date(),iso=now.toISOString();R(calculateChart({name:'Question',date:iso.slice(0,10),time:iso.slice(11,16),latitude,longitude,utcOffset:0,place}));M('')}
const k=west?'tropical':'sidereal',asc=result?.ascendant[k],lord=i=>rulers[(asc.signIndex+i-1)%12],body=n=>result.planets.find(p=>p.name===n)[k],house=n=>west?1+Math.floor(((body(n).longitude-asc.longitude+360)%360)/30):1+(body(n).signIndex-asc.signIndex+12)%12
return <section className="oracle">
<div className="oq"><small>✦　QUESTION ASTROLOGY</small><h1>Horary</h1><p>One question, cast for the moment you ask it. No birth details needed.</p></div>
<div className="modes">{['Vedic Prashna','Western Horary'].map((n,i)=><button key={n} aria-pressed={west===!!i} onClick={()=>W(!!i)}>{n}</button>)}</div>
{!result?<form onSubmit={cast}><label htmlFor="query">What’s on your mind?</label>
<div className="chips">{topics.map(([n],i)=><button type="button" key={n} aria-pressed={i===topic} onClick={()=>{if(q===example)Q('');T(i)}}>{n}</button>)}</div>
<textarea id="query" value={q} onChange={e=>Q(e.target.value)} maxLength={300} required placeholder={example}/>
<button className="link" type="button" onClick={()=>Q(example)}>Use example question ↗</button>
<div className="where"><label>Question location<select value={place} onChange={e=>{P(e.target.value);M('')}}>{Object.keys(places).map(x=><option key={x}>{x}</option>)}{gps&&<option>My location</option>}</select></label><button className="link" type="button" onClick={locate}>◎　Use my location</button></div>
{msg&&<p role="status">{msg}</p>}<button className="cast">Cast question chart　→</button><p>The chart uses the current minute when you press the button. Your question stays in this tab.</p></form>:
<div className="answer"><small>{name.toUpperCase()}　 /　 {place}　 ·　 {result.input.date}　 {result.input.time} UTC</small>
<h2>{q}</h2><p>{west?'Tropical zodiac · Equal houses · Traditional rulers':'Lahiri sidereal zodiac · Whole-sign houses'}</p>
<div className="reading"><div>{west?<WesternWheel chart={result}/>:<NorthIndianChart chart={result}/>}</div><div>
{[['You · House 1',lord(1)],['Question · House '+h,lord(h)],['Moon','Moon']].map(([title,n])=><article key={title}><small>{title}</small><h3>{n} in {body(n).sign}</h3><p>{fmt(body(n))} · House {house(n)}</p></article>)}</div></div>
<Interpretation {...{result,west,topic,h,subject,asc,lord,body,house,k}}/>
<details><summary>Planetary positions</summary>{result.planets.map(p=><p key={p.name}>{p.name}　·　{fmt(p[k])}　·　H{house(p.name)}</p>)}</details><button className="cast" onClick={()=>R(null)}>Edit question</button></div>}
</section>}

const areas=['your own choices','money and belongings','messages and short journeys','home and family','creativity and enjoyment','daily work and obligations','partners and agreements','shared resources','long journeys and learning','career and public decisions','friends and support','privacy and hidden matters']
const focus=[
'how you presented your experience|salary expectations and the available budget|the last email or interview exchange|the location and work-from-home arrangement|the work sample or portfolio you shared|the everyday responsibilities of the role|the terms you and the employer still need to agree on|funding or headcount approval|qualifications, travel or relocation|who has authority to approve the hire|a referral or introduction|an internal discussion you cannot yet verify',
'what you want from a reunion|whether your values and priorities still match|how your last conversation ended|family expectations and a sense of safety|whether attraction is matched by consistent attention|how much time each person can realistically give|what each person is willing to commit to|trust and shared responsibilities|distance or a difference in long-term plans|the pressure of work or public expectations|the influence of friends and shared plans|what has been left unsaid',
'your readiness to leave|the money available for the trip|tickets, emails and connecting journeys|arrangements at home before departure|the activities that make this trip worthwhile|leave from work and other daily obligations|the plans of a companion or host|shared costs and cancellation terms|the route and destination arrangements|permission from work or another authority|help from friends at the destination|expenses or delays missing from the itinerary',
'your essential requirements|the deposit and monthly cost|the listing and written correspondence|the condition of the home itself|space for children or hobbies|repairs and ongoing maintenance|what the landlord or seller has agreed to|shared ownership or financing|the distance from important destinations|the commute and work commitments|recommendations from people you trust|details that have yet to be inspected',
'the clothing and pockets you wore last|your usual wallet, jewellery box or storage drawer|your bag, vehicle or last short journey|the room where you normally put things down|a hobby space or place you visited for fun|your desk, laundry or everyday work area|the place you last met someone|a shared drawer or borrowed bag|luggage and travel compartments|your workplace or a public counter|a space you shared with friends|bedding, concealed pockets and gaps behind furniture'
].map(x=>x.split('|'))
const actions=['Ask the recruiter when the next decision is due and who will contact you. Keep other applications moving until you have a written offer.','If contact is welcome, ask one clear question about what each of you wants. Give the other person room to decline or take time.','Write down each booking and its confirmation status. Check the first unconfirmed part of the journey before changing your plans.','Take your three essential requirements to the viewing. Record what you can verify in person and what still needs written confirmation.','Start with the last time you remember holding the item. Retrace your movements in reverse and mark each area as you check it.']
function Interpretation({result,west,topic,h,subject,asc,lord,body,house,k}){
 const a=lord(1),b=lord(h),moon=result.nakshatra
 const later=React.useMemo(()=>{const iso=new Date(result.utcDate.getTime()+3600000).toISOString();return calculateChart({...result.input,date:iso.slice(0,10),time:iso.slice(11,16)})},[result])
 function link(x,y){
 if(x===y)return x+' represents both roles here. There is no separate pair of planets to compare, so the shared ruler’s house carries more weight in this reading.'
 const X=body(x),Y=body(y)
 if(!west){
 const sees=(n,u,v)=>[7,...({Mars:[4,8],Jupiter:[5,9],Saturn:[3,10]}[n]||[])].includes(1+(v.signIndex-u.signIndex+12)%12)
 const f=sees(x,X,Y),r=sees(y,Y,X)
 if(X.signIndex===Y.signIndex)return x+' and '+y+' share '+X.sign+'. This brings both themes into house '+house(x)+', which concerns '+areas[house(x)-1]+'. Their separation is '+Math.abs(X.longitude-Y.longitude).toFixed(1)+'°, so sharing a sign alone does not establish a close conjunction.'
 return f&&r?x+' and '+y+' aspect each other. The reading links both sides of the question, though a mutual aspect alone cannot tell you how they resolve.':f||r?(f?x:y)+' casts a full aspect on '+(f?y:x)+'. The influence runs one way under this rule. Look for a response before assuming the connection is mutual.':x+' and '+y+' occupy different signs without a direct full aspect. This leaves their relationship indirect and the outcome open.'
 }
 const laterPos=n=>later.planets.find(p=>p.name===n).tropical.longitude
 const sep=(u,v)=>Math.abs((u-v+540)%360-180),d=sep(X.longitude,Y.longitude)
 const [angle,title,meaning]=[[0,'conjunction','the two concerns come together'],[60,'sextile','there may be an opening that requires action'],[90,'square','competing demands need to be reconciled'],[120,'trine','the two concerns may fit together easily'],[180,'opposition','different priorities may call for a compromise']].sort((i,j)=>Math.abs(i[0]-d)-Math.abs(j[0]-d))[0]
 const orb=Math.abs(angle-d),next=Math.abs(angle-sep(laterPos(x),laterPos(y)))
 if(orb>6)return x+' and '+y+' are '+d.toFixed(2)+'° apart. The nearest major aspect is a '+title+', still '+orb.toFixed(2)+'° from exact. That falls outside the 6° limit used here, so this pair gives no clear indication.'
 return x+' and '+y+' form a '+title+' ('+orb.toFixed(2)+'° from exact). In horary symbolism, '+meaning+'. Over the next hour the gap '+(next<orb?'narrows':'widens')+' to '+next.toFixed(2)+'°. This short comparison cannot establish a date or confirm that the aspect will complete.'
 }
 const role=(p)=>rulers[body(p).signIndex]===p?p+' occupies its own sign, traditionally a sign of greater independence.':p+' occupies a sign ruled by '+rulers[body(p).signIndex]+', bringing house '+house(rulers[body(p).signIndex])+' ('+areas[house(rulers[body(p).signIndex])-1]+') into the interpretation.'
 return <div className="insight">
 <div className="take"><small>THE MAIN THEME</small><h3>{areas[house(b)-1].replace(/^./,s=>s.toUpperCase())}</h3><p>{topic===4?'One place to check is ':'The first point to examine is '}{focus[topic][house(b)-1]}. {b} rules the question and sits in house {house(b)}, which is why this theme comes forward.{topic===4?' This is a search prompt, not evidence of where the item is.':''}</p></div>
 <section><small>01　 /　 YOUR POSITION</small><h3>{asc.sign} rising · {a} in house {house(a)}</h3><p>The first house represents the person asking. At {fmt(asc)}, the rising sign puts {a} in that role. Its placement draws your attention to {areas[house(a)-1]}. {role(a)}</p></section>
 <section><small>02　 /　 THE QUESTION</small><h3>House {h} · {b} in {body(b).sign}</h3><p>For this topic, house {h} describes {subject}. Its {west?'cusp falls in':'sign is'} {['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'][(asc.signIndex+h-1)%12]}, ruled by {b}. {b!==a&&role(b)}</p><p>{link(a,b)}</p></section>
 <section><small>03　 /　 THE MOON</small><h3>{west?'Moon in '+body('Moon').sign:moon.name+' · Pada '+moon.pada}</h3><p>The Moon describes how the situation feels as it unfolds. In house {house('Moon')}, it brings {areas[house('Moon')-1]} into focus. {!west&&'The Moon is in quarter '+moon.pada+' of '+moon.name+', a lunar mansion ruled by '+moon.lord+'. Its ruler occupies house '+house(moon.lord)+'.'}</p><p>{[a,b].includes('Moon')?'The Moon already represents '+(a==='Moon'?'you':'the matter at hand')+' here, so its placement is counted once.':link('Moon',b)}</p></section>
 <section><small>04　 /　 A PRACTICAL NEXT STEP</small><h3>{['Follow up on the decision','Clarify what each person wants','Check the itinerary','Prepare for the viewing','Retrace your steps'][topic]}</h3><p>{actions[topic]}</p></section>
 <details><summary>How this reading was calculated</summary><p>The selected topic sets the house. The wording of the question is displayed for reference. {west?'The chart uses equal houses from the Ascendant and traditional sign rulers. Five major aspects are checked within 6° using positions now and one hour later.':'The chart uses Lahiri sidereal positions and whole-sign houses. All seven classical planets aspect the seventh sign from themselves. Mars also aspects the fourth and eighth, Jupiter the fifth and ninth, and Saturn the third and tenth.'} These are symbolic interpretations. They cannot establish a certain outcome or a deadline.</p></details></div>
}
