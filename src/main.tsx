import {KochReview} from './KochReview';
import {alignCopy,type CopyMark} from './copyReview';
import {RadioKnob} from './RadioKnob';
import {Band} from './Band';
import React, {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import {CW_CODES,playCw,playLessonCharacter,standardWordGap,timedGroups,type Playback} from './cwPlayback';

type Lever = 'dit'|'dah';
const KOCH='KMURESNAPTLWI.JZ=FOY,VG5/Q92H38B?47C1D60X';
const MORSE:Record<string,string>=Object.fromEntries(Object.entries(CW_CODES).map(([char,code])=>[code,char]));
function isKochKey(value:string){return value.length===1&&KOCH.includes(value.toUpperCase())}
function savedKochCount(){
 try{
  const saved=Number(localStorage.getItem('cw-lcwo-count'));
  if(saved>=2&&saved<=KOCH.length&&Number.isInteger(saved))return saved;
  const old='KMRSUAPTLOWINJEF0YVG5Q9ZH38B427C1D6X'.slice(0,Number(localStorage.getItem('cw-lesson')));
  return Math.max(2,1+Array.from(KOCH).findIndex(ch=>!old.includes(ch)));
 }catch{return 2}
}
function App(){
 const [palette,setPalette]=useState<'paper'|'slate'|'sand'>(()=>{const v=localStorage.getItem('cw-palette');return v==='paper'||v==='sand'?v:'slate'});
 const [trainingTone,setTrainingTone]=useState(()=>Number(localStorage.getItem('cw-training-tone'))||600);
 useEffect(()=>{localStorage.setItem('cw-palette',palette)},[palette]);
 useEffect(()=>{localStorage.setItem('cw-training-tone',String(trainingTone))},[trainingTone]);
 const [machineActive,setMachineActive]=useState(false),[machineAttempts,setMachineAttempts]=useState(0),[machineHits,setMachineHits]=useState(0),[machineFeedback,setMachineFeedback]=useState('');
 const machineRef=useRef({active:false,char:'',busy:false,started:0,token:0});
 const [machineLog,setMachineLog]=useState<{expected:string;actual:string;correct:boolean;ms:number;date:string}[]>(()=>{try{return JSON.parse(localStorage.getItem('cw-machine-log')||'[]')}catch{return []}});
 useEffect(()=>{localStorage.setItem('cw-machine-log',JSON.stringify(machineLog.slice(-500)))},[machineLog]);
 const machineDelay=useRef<number|undefined>(undefined);
 const operatingExercises=[
  {category:'Indicativos',prompt:'Escucha el indicativo y escríbelo exactamente.',audio:'EA1TEST',answer:'EA1TEST',hint:'Copia letras y cifras en orden.'},
  {category:'Indicativos',prompt:'Identifica el indicativo que llama.',audio:'CQ CQ DE F4ABC K',answer:'F4ABC',hint:'El indicativo del emisor aparece después de DE.'},
  {category:'Indicativos',prompt:'¿A qué estación va dirigida la llamada?',audio:'EA1ABC DE DL2XYZ K',answer:'EA1ABC',hint:'La estación llamada suele aparecer antes de DE.'},
  {category:'Códigos Q',prompt:'Escucha el código que significa ubicación de la estación.',audio:'QTH',answer:'QTH',hint:'Se utiliza para indicar dónde estás.'},
  {category:'Códigos Q',prompt:'¿Qué código solicita transmitir más despacio?',audio:'QRS PSE',answer:'QRS',hint:'Copia solo el código Q.'},
  {category:'Códigos Q',prompt:'Identifica el código que describe desvanecimiento de señal.',audio:'QSB',answer:'QSB',hint:'La intensidad de la señal sube y baja.'},
  {category:'Procedimientos QSO',prompt:'Escucha el reporte RST recibido y escríbelo.',audio:'UR RST 579',answer:'579',hint:'El reporte sigue a RST.'},
  {category:'Procedimientos QSO',prompt:'¿Qué abreviatura finaliza un contacto?',audio:'TNX FER QSO 73 SK',answer:'SK',hint:'Escribe únicamente el prosigno final representado por letras.'},
  {category:'Procedimientos QSO',prompt:'¿Qué abreviatura se usa para invitar a responder?',audio:'CQ CQ DE EA1TEST K',answer:'K',hint:'Es la última letra de esta llamada.'},
  {category:'Procedimientos QSO',prompt:'¿Qué código se utiliza para preguntar si la frecuencia está ocupada?',audio:'QRL',answer:'QRL',hint:'Se utiliza antes de transmitir en una frecuencia.'}
 ];
 const [operatingCategory,setOperatingCategory]=useState('Todos');
 const [operatingIndex,setOperatingIndex]=useState(0);
 const [operatingAnswer,setOperatingAnswer]=useState('');
 const [operatingChecked,setOperatingChecked]=useState(false);
 const [operatingResults,setOperatingResults]=useState<{category:string;correct:boolean}[]>([]);
 const availableOperating=operatingExercises.filter(x=>operatingCategory==='Todos'||x.category===operatingCategory);
 const operatingExercise=availableOperating[operatingIndex%availableOperating.length];
 function nextOperating(){setOperatingIndex(i=>i+1);setOperatingAnswer('');setOperatingChecked(false)}
 function checkOperating(){if(operatingChecked)return;const correct=operatingAnswer.trim().toUpperCase().replace(/\\s+/g,' ')===operatingExercise.answer;setOperatingResults(prev=>[...prev,{category:operatingExercise.category,correct}].slice(-100));setOperatingChecked(true)}
 const operatingCorrect=operatingResults.filter(x=>x.correct).length;
 const [academyTab,setAcademyTab]=useState<'morse'|'operation'>('morse');
 const [academyGuide,setAcademyGuide]=useState<'qso'|'calls'|'codes'|'tips'>('qso');
 const [guidePractice,setGuidePractice]=useState('');
 const guideTopics={
  qso:[['1 · Escuchar CQ','CQ CQ DE EA1TEST EA1TEST K','Una estación llama a cualquiera. K invita a responder.'],['2 · Responder','EA1TEST DE EA1ABC EA1ABC K','Indica primero a quién llamas, después tu indicativo.'],['3 · Intercambiar datos','EA1ABC DE EA1TEST UR RST 599 NAME ANA QTH VIGO KN','RST es el reporte de señal. KN invita a responder solo a la estación llamada.'],['4 · Despedirse','EA1TEST DE EA1ABC TNX FER QSO 73 SK','Agradece el contacto. 73 expresa buenos deseos y SK finaliza el QSO.']],
  calls:[['Estructura','EA1ABC','Ejemplo de indicativo: prefijo EA, cifra 1 y sufijo ABC. Las asignaciones dependen del país.'],['Llamada general','CQ CQ DE EA1TEST K','CQ llama a cualquier estación; DE identifica a quien transmite.'],['Respuesta dirigida','EA1TEST DE EA1ABC K','Se suele repetir el indicativo del corresponsal para evitar confusiones.'],['Identificación','EA1ABC/P','La barra puede indicar operación portátil; otros sufijos dependen de la normativa aplicable.']],
  codes:[['QTH','QTH VIGO','Ubicación de la estación.'],['QRM','QRM','Interferencia de otras transmisiones.'],['QRN','QRN','Ruido atmosférico o estático.'],['QRS / QRQ','QRS PSE','Transmitir más despacio / más deprisa.'],['QRP','QRP','Operación con baja potencia.'],['QSB','QSB','Desvanecimiento de la señal.'],['QRZ?','QRZ?','¿Quién me llama?'],['QSL','QSL','Confirmación de recepción o contacto.'],['RST','RST 599','Legibilidad, intensidad y tono; 599 es un reporte habitual en CW.']],
  tips:[['Escucha antes de llamar','QRL?','Comprueba que la frecuencia esté libre antes de transmitir.'],['Pide repetir','AGN PSE','Solicita que repitan el mensaje.'],['Reduce velocidad','QRS PSE','Es preferible copiar bien a transmitir demasiado rápido.'],['Confirma datos','R R TU','Confirma lo recibido sin alargar innecesariamente el contacto.'],['Abreviaturas útiles','GM OM TNX FER QSO 73','Buenos días, colega, gracias por el contacto y despedida.']]
 };
 async function previewCharacter(char:string){
  stopStation();
  const request=stationPlaybackRequest.current;
  await initAudio();
  if(request!==stationPlaybackRequest.current)return;
  const preview=playLessonCharacter(audio.current!,char,trainingWpm,trainingTone,volumeRef.current);
  rxPlayback.current=preview;
  setRxPlaying(true);
  rxTimeout.current=window.setTimeout(()=>{rxPlayback.current=null;setRxPlaying(false)},(preview.duration+.05)*1000);
 }
 function playGuide(text:string,wpm=trainingWpm,pitch=trainingTone,effective=effectiveWpm,extraGap=0){stopStation();const request=stationPlaybackRequest.current;void initAudio().then(()=>{if(request!==stationPlaybackRequest.current)return;rxPlayback.current=playCw(audio.current!,text,wpm,pitch,volumeRef.current,effective,undefined,extraGap);setRxPlaying(true);rxTimeout.current=window.setTimeout(()=>setRxPlaying(false),(rxPlayback.current!.duration+.15)*1000)})}
 const [progressScope,setProgressScope]=useState<'all'|'lesson'>('lesson');
 const paddleFeed=useRef<((event:boolean|string)=>void)|null>(null);
 const [groupSize,setGroupSize]=useState(5);
 const [timedSize,setTimedSize]=useState(0);
 const [sessionSeconds,setSessionSeconds]=useState(60);
 const [addedPause,setAddedPause]=useState<number|null>(null);
 const guidedTiming=useRef({extraGap:0,tail:0,stretchLetters:false});
 const [sessionSize,setSessionSize]=useState(10),[sessionRemaining,setSessionRemaining]=useState(0),[sessionScores,setSessionScores]=useState<number[]>([]);
 const [rawSymbols,setRawSymbols]=useState('');
 const [page,setPage]=useState<'academy'|'radio'|'hardware'>('academy');
 const [wpm,setWpm]=useState(20),[tone,setTone]=useState(700),[volume,setVolume]=useState(.2),[mode,setMode]=useState<'A'|'B'>('B');
 const [status,setStatus]=useState('Sin conectar'),[events,setEvents]=useState<string[]>([]),[decoded,setDecoded]=useState(''),[keys,setKeys]=useState<Record<Lever,boolean>>({dit:false,dah:false});
 const [countdown,setCountdown]=useState(0);
 const timedAnswerRef=useRef<HTMLTextAreaElement>(null);
 const [marks,setMarks]=useState<CopyMark[]>([]);
 const [material,setMaterial]=useState('groups');
 const [rhythmText,setRhythmText]=useState('');
 const rhythmArmed=useRef(false);
 const rhythm=useRef({lastEnd:0,previous:'',gaps:[] as {after:string;units:number}[]});
 const original=useRef({wpm:20,effective:8,tone:600,lesson:2});
 const kochAnswerRef=useRef<HTMLInputElement|null>(null);
 const [lesson,setLesson]=useState(savedKochCount),[trainingMode,setTrainingMode]=useState<'receive'|'send'|'machine'>('receive'),[trainingWpm,setTrainingWpm]=useState(20),[effectiveWpm,setEffectiveWpm]=useState(8),[target,setTarget]=useState(''),[answer,setAnswer]=useState(''),[trainingResult,setTrainingResult]=useState(''),[correct,setCorrect]=useState(0),[attempts,setAttempts]=useState(0);
 const [history,setHistory]=useState<{mode:string;lesson:number;lcwo?:boolean;wpm?:number;effective?:number;errors?:string[];score:number;target?:string;actual?:string;date?:string}[]>(()=>{try{return JSON.parse(localStorage.getItem('cw-academy-history')||'[]')}catch{return []}});
 const [autoAdvance,setAutoAdvance]=useState(true);
 const [exerciseChecked,setExerciseChecked]=useState(false);
 useEffect(()=>{localStorage.setItem('cw-lcwo-count',String(lesson))},[lesson]);
 useEffect(()=>{localStorage.setItem('cw-academy-history',JSON.stringify(history))},[history]);
 const [weaknesses,setWeaknesses]=useState<Record<string,number>>(()=>{try{return JSON.parse(localStorage.getItem('cw-weaknesses')||'{}')}catch{return {}}});
 useEffect(()=>{localStorage.setItem('cw-weaknesses',JSON.stringify(weaknesses))},[weaknesses]);
 const [myCall,setMyCall]=useState(()=>localStorage.getItem('cw-my-call')||'EA1ABC');
 const [bandState,setBandState]=useState<'TX'|'RX'|null>(null);
 const [dial,setDial]=useState(7025000);
 const [qsoContact,setQsoContact]=useState(0),[qsoReveal,setQsoReveal]=useState(false),[qsoPaddleStart,setQsoPaddleStart]=useState('');
 const qsoStations=[{call:'EA1TEST',name:'ANA',qth:'VIGO',rst:'599'},{call:'F4ABC',name:'LUC',qth:'LYON',rst:'579'},{call:'DL2XYZ',name:'MAX',qth:'BONN',rst:'559'},{call:'G3MOR',name:'SAM',qth:'YORK',rst:'589'}];
 const qsoStation=qsoStations[qsoContact%qsoStations.length];
 const [qsoStage,setQsoStage]=useState(0),[qsoTx,setQsoTx]=useState(''),[qsoLog,setQsoLog]=useState<{direction:'rx'|'tx';who:string;text:string}[]>([]),[qsoFeedback,setQsoFeedback]=useState('');
 useEffect(()=>{localStorage.setItem('cw-my-call',myCall)},[myCall]);
 const [rxMessage,setRxMessage]=useState('CQ CQ DE EA1TEST EA1TEST K'),[rxPlaying,setRxPlaying]=useState(false);
 const rxPlayback=useRef<Playback|null>(null),rxTimeout=useRef<number|undefined>(undefined);
 const stationPlaybackRequest=useRef(0);
 const [deviceInfo,setDeviceInfo]=useState(''),[qrn,setQrn]=useState(0),[qsb,setQsb]=useState(0);
 const channelRef=useRef({qrn,qsb});
 useEffect(()=>{channelRef.current={qrn,qsb};rxPlayback.current?.setChannel?.(channelRef.current)},[qrn,qsb]);
 const [mapping,setMapping]=useState<Record<Lever,string>>(()=>{try{const v=JSON.parse(localStorage.getItem('cw-keyboard-map')||'null');if(v&&typeof v.dit==='string'&&typeof v.dah==='string')return v}catch{}return {dit:'KeyZ',dah:'KeyX'}});
 const [learning,setLearning]=useState<Lever|null>(null);
 useEffect(()=>{localStorage.setItem('cw-keyboard-map',JSON.stringify(mapping))},[mapping]);
 const audio=useRef<AudioContext|null>(null),osc=useRef<OscillatorNode|null>(null),gain=useRef<GainNode|null>(null);
 const down=useRef<Record<Lever,boolean>>({dit:false,dah:false}),last=useRef<Lever>('dah'),timer=useRef<number|undefined>(undefined),running=useRef(false),sounding=useRef(false),pending=useRef<Record<Lever,boolean>>({dit:false,dah:false}),squeezed=useRef(false),extra=useRef<Lever|null>(null),sequence=useRef(''),letterTimer=useRef<number|undefined>(undefined),wordTimer=useRef<number|undefined>(undefined),wpmRef=useRef(wpm),modeRef=useRef(mode),volumeRef=useRef(volume),toneRef=useRef(tone);
 useEffect(()=>{wpmRef.current=wpm;modeRef.current=mode;volumeRef.current=volume;toneRef.current=tone;gain.current?.gain.setTargetAtTime(sounding.current?volume:0,audio.current!.currentTime,.01);osc.current?.frequency.setTargetAtTime(tone,audio.current!.currentTime,.01)},[wpm,mode,volume,tone]);
 rhythmArmed.current=page==='academy'&&trainingMode==='send'&&Boolean(target)&&!exerciseChecked;
 function log(s:string){setEvents(p=>[new Date().toLocaleTimeString()+' '+s,...p].slice(0,40))}
 async function initAudio(){if(!audio.current){const ctx=new AudioContext();const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=toneRef.current;g.gain.value=0;o.connect(g).connect(ctx.destination);o.start();audio.current=ctx;osc.current=o;gain.current=g}await audio.current.resume()}
 function sidetone(on:boolean){paddleFeed.current?.(on);sounding.current=on;const c=audio.current,g=gain.current;if(c&&g)g.gain.setTargetAtTime(on?volumeRef.current:0,c.currentTime,.003)}
 function flushLetter(){if(!sequence.current)return;const pattern=sequence.current;const char=MORSE[pattern]||'?';rhythm.current.previous=char;paddleFeed.current?.(char);setRawSymbols(pattern);setDecoded(p=>p+char);sequence.current=''}
 function newExercise(){
  setTimedSize(0);
  guidedTiming.current={extraGap:0,tail:0,stretchLetters:false};
  stopStation();
  if(trainingMode==='receive')window.requestAnimationFrame(()=>kochAnswerRef.current?.focus());
  const pool=KOCH.slice(0,lesson);
  original.current={wpm:trainingWpm,effective:Math.min(trainingWpm,effectiveWpm),tone:trainingTone,lesson};
  rhythm.current={lastEnd:0,previous:'',gaps:[]};setRhythmText('');
  const vocabulary='KM M ME ES EN UN SI TU SU MAR SUR SOL DOS RADIO MORSE ANTENA ONDA AIRE ECO RUTA NUBE LUNA CQ DE K KN RST QTH QRS QRZ TNX PSE AGN NAME TEST'.split(' ').filter(w=>w.length>1&&Array.from(w).every(c=>pool.includes(c)));
  const digits=Array.from(pool).filter(c=>/[0-9]/.test(c)),letters=Array.from(pool).filter(c=>/[A-Z]/.test(c));
  const pick=(items:string[])=>items[Math.floor(Math.random()*items.length)];
  const practiceCall=digits.length?pick(letters)+pick(letters)+pick(digits)+pick(letters)+pick(letters):'';
  if(practiceCall)vocabulary.push(practiceCall);
  const sample=material==='calls'&&practiceCall?practiceCall:material!=='groups'?pick(vocabulary):Array.from({length:5},()=>{const weights=pool.split('').map(ch=>1+Math.min(6,weaknesses[ch]||0));const total=weights.reduce((a,b)=>a+b,0);let draw=Math.random()*total;return pool.split('').find((ch,i)=>(draw-=weights[i])<0)||pool[pool.length-1]}).join('');
  setTarget(sample);setAnswer('');setTrainingResult('');setExerciseChecked(false);
  if(trainingMode==='send'){sequence.current='';setDecoded('');window.clearTimeout(letterTimer.current);window.clearTimeout(wordTimer.current)}
  else playGuide(sample);
 }
 function replayExercise(){if(!target)return;stopStation();const request=stationPlaybackRequest.current;void initAudio().then(()=>{if(request!==stationPlaybackRequest.current)return;rxPlayback.current=playCw(audio.current!,target,original.current.wpm,original.current.tone,volumeRef.current,original.current.effective,undefined,guidedTiming.current.extraGap,guidedTiming.current.tail,guidedTiming.current.stretchLetters);setRxPlaying(true);rxTimeout.current=window.setTimeout(()=>setRxPlaying(false),(rxPlayback.current!.duration+.15)*1000)})}
 function checkExercise(){
  if(!target||exerciseChecked||((Boolean(target)&&timedSize>0)&&rxPlaying))return;
  const actual=(trainingMode==='receive'?answer:decoded).replace(/\s/g,'').toUpperCase();
  const expected=target.replace(/\s/g,'');
  const review=alignCopy(expected,actual);
  setMarks(review);
  const count=review.filter(mark=>mark.kind==='hit').length;
  const score=Math.round(100*count/review.length);
  setAttempts(p=>p+1);if(score===100)setCorrect(p=>p+1);setExerciseChecked(true);
  const updated=[...history,{mode:trainingMode,lesson:original.current.lesson,lcwo:true,wpm:original.current.wpm,effective:original.current.effective,errors:review.filter(m=>m.kind!=='hit').map(m=>(m.expected||'∅')+' → '+(m.actual||'∅')),score,target:expected,actual,date:new Date().toISOString()}].slice(-100);
  setHistory(updated);
  if(sessionRemaining>0){setSessionScores(p=>[...p,score]);setSessionRemaining(p=>p-1)}
  setWeaknesses(prev=>{const next={...prev};for(const mark of review){const ch=mark.expected;if(!ch)continue;next[ch]=Math.max(0,(next[ch]||0)+(mark.kind==='hit'?-0.25:1))}return next});
  if(trainingMode==='send'){
   const gaps=rhythm.current.gaps, longest=gaps.reduce<typeof gaps[number]|undefined>((a,b)=>!a||b.units>a.units?b:a,undefined);
   setRhythmText(!longest?'Transmite al menos dos caracteres para medir la separación.':
    longest.units>=6.8?'Tras '+longest.after+' dejaste '+longest.units.toFixed(1)+' puntos de pausa. Entre letras, busca unos 3; con 7 se oye una palabra nueva.':
    'Pausa media entre letras: '+(gaps.reduce((sum,g)=>sum+g.units,0)/gaps.length).toFixed(1)+' puntos. Referencia: 3 puntos.');
  }
  const recent=updated.filter(h=>h.lcwo&&h.lesson===original.current.lesson&&h.mode===trainingMode).slice(-10);
  if(autoAdvance&&lesson===original.current.lesson&&recent.length===10&&recent.reduce((a,h)=>a+h.score,0)/10>=90&&lesson<KOCH.length){setLesson(p=>p+1);setTrainingResult('Lección superada. Nuevo carácter desbloqueado. '+score+'%');return}
  setTrainingResult(score+'% de coincidencia');
 }
 function startTimedSession(){
  stopStation();
  const request=stationPlaybackRequest.current;
  original.current={wpm:trainingWpm,effective:Math.min(trainingWpm,effectiveWpm),tone:trainingTone,lesson};
  const session=timedGroups(KOCH.slice(0,lesson),trainingWpm,effectiveWpm,sessionSeconds,groupSize,addedPause);
  setTimedSize(groupSize);
  guidedTiming.current=session;
  setTarget(session.text);setAnswer('');setTrainingResult('');setExerciseChecked(false);
  setSessionRemaining(0);window.requestAnimationFrame(()=>timedAnswerRef.current?.focus());
  const ready=initAudio();
  setCountdown(3);setRxPlaying(true);
  const deadline=performance.now()+3000;
  function tick(){
   if(stationPlaybackRequest.current!==request)return;
   const remaining=deadline-performance.now();
   if(remaining>0){
    const seconds=Math.ceil(remaining/1000);
    setCountdown(seconds);
    rxTimeout.current=window.setTimeout(tick,remaining-(seconds-1)*1000);
    return;
   }
   setCountdown(0);
   const playback=playCw(audio.current!,session.text,trainingWpm,trainingTone,volumeRef.current,effectiveWpm,undefined,session.extraGap,session.tail,session.stretchLetters);
   rxPlayback.current=playback;
   rxTimeout.current=window.setTimeout(()=>setRxPlaying(false),(playback.duration+.15)*1000);
  }
  void ready.then(tick).catch(()=>{
   if(stationPlaybackRequest.current===request){stopStation();setTarget('')}
  });
 }
 function startSession(){setSessionScores([]);setSessionRemaining(sessionSize);newExercise()}
 function chooseMachineChar(){const pool=KOCH.slice(0,lesson);const weights=pool.split('').map(ch=>1+Math.min(8,weaknesses[ch]||0));let draw=Math.random()*weights.reduce((a,b)=>a+b,0);return pool.split('').find((ch,i)=>(draw-=weights[i])<0)||pool[pool.length-1]}
 async function soundMachine(ch:string){
  stopStation();const request=stationPlaybackRequest.current;await initAudio();if(request!==stationPlaybackRequest.current||!machineRef.current.active||machineRef.current.char!==ch)return;
  rxPlayback.current=playCw(audio.current!,ch,trainingWpm,trainingTone,volumeRef.current,effectiveWpm);
  setRxPlaying(true);const duration=rxPlayback.current.duration;
  rxTimeout.current=window.setTimeout(()=>{setRxPlaying(false);rxPlayback.current=null},(duration+.15)*1000);
 }
 function startMachine(){
  window.clearTimeout(machineDelay.current);
  const ch=chooseMachineChar();machineRef.current={active:true,char:ch,busy:false,started:performance.now(),token:machineRef.current.token+1};
  setMachineActive(true);setMachineAttempts(0);setMachineHits(0);setMachineFeedback('Escucha el carácter y responde con el teclado.');void soundMachine(ch)
 }
 function stopMachine(){window.clearTimeout(machineDelay.current);machineRef.current.active=false;machineRef.current.token++;setMachineActive(false);stopStation()}
 function answerMachine(value:string){
  const current=machineRef.current;if(!current.active||current.busy)return;
  const ch=value.toUpperCase();if(!isKochKey(ch))return;
  const correctAnswer=ch===current.char;const elapsed=Math.round(performance.now()-current.started);
  setMachineLog(p=>[...p,{expected:current.char,actual:ch,correct:correctAnswer,ms:elapsed,date:new Date().toISOString()}].slice(-500));
  setMachineAttempts(p=>p+1);
  if(correctAnswer){
   setMachineHits(p=>p+1);setMachineFeedback('Correcto · '+current.char);
   setWeaknesses(p=>({...p,[current.char]:Math.max(0,(p[current.char]||0)-.3)}));current.busy=true;
   const token=current.token;
   machineDelay.current=window.setTimeout(()=>{
    if(!machineRef.current.active||machineRef.current.token!==token)return;
    const nextChar=chooseMachineChar();machineRef.current.char=nextChar;machineRef.current.busy=false;machineRef.current.started=performance.now();
    setMachineFeedback('Escucha el siguiente carácter.');void soundMachine(nextChar)
   },500);
  }else{
   setMachineFeedback(ch+' no es correcto. Vuelve a escuchar.');
   setWeaknesses(p=>({...p,[current.char]:(p[current.char]||0)+1}));
   current.started=performance.now();void soundMachine(current.char)
  }
 }
 const machineRecent=machineLog.slice(-80);
 const machineAccuracy=machineRecent.length?Math.round(100*machineRecent.filter(x=>x.correct).length/machineRecent.length):0;
 const machineTimes=machineRecent.filter(x=>x.correct).map(x=>x.ms);
 const machineAvg=machineTimes.length?Math.round(machineTimes.reduce((a,b)=>a+b,0)/machineTimes.length):0;
 const machineMistakes=Object.entries(machineLog.filter(x=>!x.correct).reduce<Record<string,number>>((acc,x)=>{const key=x.expected+' → '+x.actual;acc[key]=(acc[key]||0)+1;return acc},{})).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const machineStreak=machineLog.slice().reverse().findIndex(x=>!x.correct);
 const machineCurrentStreak=machineStreak===-1?machineLog.length:machineStreak;
 const machineByChar=KOCH.slice(0,lesson).split('').map(ch=>{const entries=machineLog.filter(x=>x.expected===ch);return {ch,total:entries.length,accuracy:entries.length?Math.round(100*entries.filter(x=>x.correct).length/entries.length):0,avg:entries.filter(x=>x.correct).length?Math.round(entries.filter(x=>x.correct).reduce((sum,x)=>sum+x.ms,0)/entries.filter(x=>x.correct).length):0}}).filter(x=>x.total).sort((a,b)=>a.accuracy-b.accuracy||b.avg-a.avg);
 const confusions:Record<string,number>={};
 for(const h of history){if(h.errors){for(const key of h.errors)confusions[key]=(confusions[key]||0)+1;continue}if(!h.target||h.actual===undefined)continue;for(let i=0;i<h.target.length;i++){const expected: string = h.target.charAt(i);const got: string = h.actual.charAt(i) || '∅';if(expected!==got){const key=expected+' → '+got;confusions[key]=(confusions[key]||0)+1}}}
 const speedRun=history.filter(h=>h.mode==='receive'&&h.lesson===original.current.lesson&&h.wpm===original.current.wpm&&h.effective===original.current.effective).slice(-3);
 const canReduceSpacing=trainingWpm===original.current.wpm&&effectiveWpm===original.current.effective&&effectiveWpm<trainingWpm&&speedRun.length===3&&speedRun.every(h=>h.score>=90);
 const topConfusions=Object.entries(confusions).sort((a,b)=>b[1]-a[1]).slice(0,8);
 function scheduleSpacing(dot:number){
  window.clearTimeout(letterTimer.current);window.clearTimeout(wordTimer.current);
  letterTimer.current=window.setTimeout(flushLetter,dot*3);
  wordTimer.current=window.setTimeout(()=>{flushLetter();paddleFeed.current?.(' ');setDecoded(p=>p&&!p.endsWith(' ')?p+' ':p)},dot*7);
 }
 async function playStationMessage(message:string){
  stopStation();
  const request=stationPlaybackRequest.current;
  await initAudio();
  if(request!==stationPlaybackRequest.current)return;
  rxPlayback.current=playCw(audio.current!,message,wpmRef.current,toneRef.current+110,Math.min(.35,volumeRef.current),wpmRef.current,channelRef.current);
  setRxPlaying(true);
  rxTimeout.current=window.setTimeout(()=>{setRxPlaying(false);rxPlayback.current=null},(rxPlayback.current.duration+.15)*1000);
 }
 function transmitStation(){void playStationMessage(rxMessage)}
 const remoteCall='EA1TEST';
 function remoteQso(message:string,stationCall=qsoStation.call){
  setQsoLog(prev=>[...prev,{direction:'rx',who:stationCall,text:message}]);
  void playStationMessage(message);
 }
 function repeatQsoReception(){
  const message=qsoLog.filter(entry=>entry.direction==='rx').pop();
  if(message)void playStationMessage(message.text);
 }
 function startQso(){const station=qsoStations[(qsoContact+1)%qsoStations.length];setQsoContact(i=>i+1);setQsoStage(1);setQsoTx('');setQsoPaddleStart(decoded);setQsoLog([]);setQsoReveal(false);setQsoFeedback('Escucha el CQ y responde con el indicativo de la estación, DE, tu indicativo y K.');remoteQso('CQ CQ DE '+station.call+' '+station.call+' K',station.call)}
 function submitQso(){
  const tx=qsoTx.trim().toUpperCase().replace(/\s+/g,' ');
  if(!tx||(qsoStage!==1&&qsoStage!==2))return;
  const call=myCall.trim().toUpperCase();
  if(!/^[A-Z0-9/]{3,12}$/.test(call)){setQsoFeedback('Introduce un indicativo válido antes de transmitir.');return}
  const words=tx.split(' ');
  if(qsoStage===1){
   const separator=words.indexOf('DE');
   const addressed=separator>0&&words.slice(0,separator).includes(qsoStation.call);
   const identified=separator>=0&&words.slice(separator+1,-1).includes(call);
   if(!addressed||!identified||!['K','KN'].includes(words[words.length-1])){
    setQsoFeedback('Envía el indicativo escuchado, DE, tu indicativo y termina con K o KN. Puedes repetir el CQ.');
    return;
   }
  }
  if(qsoStage===2&&!words.some(word=>/^[1-5][1-9][1-9]$/.test(word))){
   setQsoFeedback('Envía un reporte RST de tres cifras, por ejemplo RST 579.');
   return;
  }
  setQsoLog(prev=>[...prev,{direction:'tx',who:call,text:tx}]);
  setQsoTx('');setQsoPaddleStart(decoded);
  if(qsoStage===1){setQsoStage(2);setQsoFeedback('Copia su reporte, nombre y QTH y envía tu reporte RST.');remoteQso(call+' DE '+qsoStation.call+' GM UR RST '+qsoStation.rst+' NAME '+qsoStation.name+' QTH '+qsoStation.qth+' HW CPY? '+call+' DE '+qsoStation.call+' KN')}
  else{setQsoStage(3);setQsoFeedback('QSO completado. Inicia otro contacto con una estación diferente.');remoteQso(call+' DE '+qsoStation.call+' TNX FER QSO 73 SK')}
 }
 function stopStation(){setCountdown(0);stationPlaybackRequest.current++;rxPlayback.current?.stop();rxPlayback.current=null;window.clearTimeout(rxTimeout.current);setRxPlaying(false)}
 function next(){
  const active=down.current;
  const remembered=pending.current;
  let lever:Lever|null=null;
  if(extra.current){lever=extra.current;extra.current=null}
  else if(active.dit&&active.dah)lever=last.current==='dit'?'dah':'dit';
  else if(remembered.dit&&remembered.dah)lever=last.current==='dit'?'dah':'dit';
  else if(remembered.dit||remembered.dah)lever=remembered.dit?'dit':'dah';
  else if(active.dit||active.dah)lever=active.dit?'dit':'dah';
  if(!lever){running.current=false;sidetone(false);return}
  running.current=true;
  window.clearTimeout(letterTimer.current);window.clearTimeout(wordTimer.current);
  pending.current[lever]=false;
  last.current=lever;
  const dot=1200/wpmRef.current;
  const duration=lever==='dit'?dot:dot*3;
  if(!sequence.current&&rhythm.current.lastEnd&&rhythm.current.previous&&rhythmArmed.current){
   rhythm.current.gaps.push({after:rhythm.current.previous,units:(performance.now()-rhythm.current.lastEnd)/dot});
  }
  sidetone(true);
  sequence.current+=lever==='dit'?'.':'-';
  timer.current=window.setTimeout(()=>{
   sidetone(false);
   rhythm.current.lastEnd=performance.now();
   scheduleSpacing(dot);
   timer.current=window.setTimeout(next,dot);
  },duration);
 }
 function setLever(lever:Lever,pressed:boolean){
  if(down.current[lever]===pressed)return;
  down.current[lever]=pressed;
  setKeys({...down.current});
  log(lever.toUpperCase()+' '+(pressed?'DOWN':'UP'));
  if(pressed){
   pending.current[lever]=true;
   if(down.current.dit&&down.current.dah)squeezed.current=true;
   if(!running.current){running.current=true;void initAudio().then(()=>{if(running.current)next()}).catch(()=>{running.current=false})}
  }else if(!down.current.dit&&!down.current.dah){
   if(squeezed.current&&modeRef.current==='B'&&running.current){
    extra.current=last.current==='dit'?'dah':'dit';
   }
   squeezed.current=false;
  }
 }
 const machineAnswerRef=useRef(answerMachine);machineAnswerRef.current=answerMachine;
 const leverRef=useRef(setLever);leverRef.current=setLever;
 useEffect(()=>{const pressed=new Map<string,Lever>();function kd(e:KeyboardEvent){if(machineRef.current.active&&!e.repeat&&isKochKey(e.key)&&!(e.target instanceof HTMLTextAreaElement)){e.preventDefault();machineAnswerRef.current(e.key);return}if(learning){e.preventDefault();if(e.repeat)return;setMapping(prev=>({...prev,[learning]:e.code}));setLearning(null);log('Asignada '+learning.toUpperCase()+' a '+e.code);return}const target=e.target;const editing=target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement||(target instanceof HTMLElement&&target.isContentEditable);if(editing)return;const k:Lever|undefined=e.code===mapping.dit?'dit':e.code===mapping.dah?'dah':undefined;if(k){e.preventDefault();if(!pressed.has(e.code)){pressed.set(e.code,k);leverRef.current(k,true)}}}function ku(e:KeyboardEvent){const k=pressed.get(e.code);if(k){e.preventDefault();pressed.delete(e.code);leverRef.current(k,false)}}function blur(){pressed.clear();leverRef.current('dit',false);leverRef.current('dah',false)}window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);window.addEventListener('blur',blur);return()=>{blur();window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('blur',blur)}},[mapping,learning]);
 async function connectSerial(){try{const nav=navigator as Navigator&{serial?:{requestPort:()=>Promise<any>}};if(!nav.serial){setStatus('Web Serial no disponible');return}const port=await nav.serial.requestPort();const info=port.getInfo();setDeviceInfo('USB serie VID '+info.usbVendorId+' PID '+info.usbProductId);setStatus('Puerto seleccionado; protocolo pendiente de identificar');log('Puerto serie seleccionado. No se envían comandos ni se abre el puerto sin conocer el protocolo.')}catch(e){setStatus('Serie: '+String(e))}}
 async function connectHid(){try{const nav=navigator as Navigator&{hid?:{requestDevice:(o:{filters:object[]})=>Promise<any[]>}};if(!nav.hid){setStatus('WebHID no disponible');return}const devices=await nav.hid.requestDevice({filters:[]});if(!devices.length)return;const d=devices[0];setDeviceInfo(d.productName+' VID '+d.vendorId+' PID '+d.productId);setStatus('HID identificado; falta asignar bits de las levas');log('HID seleccionado: '+d.productName)}catch(e){setStatus('HID: '+String(e))}}
 useEffect(()=>()=>{window.clearTimeout(timer.current);window.clearTimeout(letterTimer.current);window.clearTimeout(wordTimer.current);window.clearTimeout(rxTimeout.current);rxPlayback.current?.stop();void audio.current?.close()},[]);
 const progressHistory=progressScope==='lesson'?history.filter(h=>h.lcwo&&h.lesson===lesson):history;
 const trend=progressHistory.slice(-24);
 const lessonAverages=Array.from({length:KOCH.length-1},(_,i)=>i+2).map(n=>{const entries=history.filter(h=>h.lcwo&&h.lesson===n);return {lesson:n,count:entries.length,avg:entries.length?Math.round(entries.reduce((sum,h)=>sum+h.score,0)/entries.length):0}}).filter(x=>x.count);
 const recentLesson=history.filter(h=>h.lcwo&&h.lesson===lesson&&h.mode==='receive').slice(-10);
 const recentLessonAverage=recentLesson.length?Math.round(recentLesson.reduce((sum,h)=>sum+h.score,0)/recentLesson.length):0;
 const previousLesson=history.filter(h=>h.lcwo&&h.lesson===lesson&&h.mode==='receive').slice(-20,-10);
 const previousLessonAverage=previousLesson.length?Math.round(previousLesson.reduce((sum,h)=>sum+h.score,0)/previousLesson.length):0;
 const lessonReady=recentLesson.length>=10&&recentLessonAverage>=90;
 const rollingTrend=trend.map((_,i)=>{const sample=trend.slice(Math.max(0,i-4),i+1);return sample.reduce((sum,h)=>sum+h.score,0)/sample.length});
 const rollingPoints=rollingTrend.map((score,i)=>`${30+(trend.length===1?0:i*600/(trend.length-1))},${160-score*1.35}`).join(' ');
 function exportProgress(){const rows=[['fecha','modo','leccion','precision','objetivo','respuesta'],...history.map(h=>[h.date||'',h.mode,String(h.lcwo?h.lesson-1:h.lesson),String(h.score),h.target||'',h.actual||''])];const csv='\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='cwsimulator-progreso.csv';link.click();URL.revokeObjectURL(url)}
 const plotPoints=trend.map((h,i)=>`${30+(trend.length===1?0:i*600/(trend.length-1))},${160-h.score*1.35}`).join(' ');
 const weakTop=Object.entries(weaknesses).filter(([ch])=>KOCH.slice(0,lesson).includes(ch)).sort((a,b)=>b[1]-a[1]).slice(0,6);
 return <main className={'app-shell theme-'+palette}>
  <aside className="sidebar">
   <div className="identity"><div className="mark">CW</div><div><strong>CW / LAB</strong><small>RECEPCIÓN · TRANSMISIÓN</small></div></div>
   <p className="nav-caption">ESTACIÓN DE APRENDIZAJE</p>
   <nav aria-label="Navegación principal">
    <button className={page==='academy'?'nav-item selected':'nav-item'} onClick={()=>setPage('academy')}><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18M5 15l4-9 4 9M6.5 12h5M16 7h5M18.5 4.5v5"/></svg></span> Academia</button>
    <button className={page==='radio'?'nav-item selected':'nav-item'} onClick={()=>{if(page==='academy')stopStation();setPage('radio')}}><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19v-8m-5 8h10M12 11l-4-4m4 4 4-4M4.5 4.5a11 11 0 0 0 0 13m15-13a11 11 0 0 1 0 13M7.5 7.5a6 6 0 0 0 0 7m9-7a6 6 0 0 1 0 7"/></svg></span> Estación</button>
    <button className={page==='hardware'?'nav-item selected':'nav-item'} onClick={()=>{if(page==='academy')stopStation();setPage('hardware')}}><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="15" width="18" height="5" rx="1"/><path d="M7 15V9l4-4h3m0 0v5m-3-5h6M6 12h5m6 0h2"/></svg></span> Manipulador</button>
   </nav>
   <div className="sidebar-bottom"><div className="live-dot"/> OPERACIÓN LOCAL <p>Una estación para aprender a escuchar antes de contar.</p></div>
  </aside>
  <div className="workspace">
   <header className="topbar"><div><span className="eyebrow">CW LAB / {page==='academy'?'ACADEMIA':page==='radio'?'ESTACIÓN':'HARDWARE'}</span><h1>{page==='academy'?'Entrena el oído.':page==='radio'?'En el aire.':'Tu manipulador.'}</h1><p>{page==='academy'?'Reconoce el ritmo, no los signos.':page==='radio'?'Prueba el receptor y la transmisión CW.':'Configura las levas una sola vez.'}</p></div><div className="topbar-meta"><label className="theme-select">Apariencia <select aria-label="Apariencia" value={palette} onChange={e=>setPalette(e.target.value as 'paper'|'slate'|'sand')}><option value="paper">Papel</option><option value="slate">Pizarra</option><option value="sand">Arena</option></select></label></div></header>
   {page==='academy'&&<div className="academy-layout"><nav className="academy-tabs" aria-label="Secciones de la Academia"><button type="button" className={academyTab==='morse'?'active':''} onClick={()=>{stopStation();stopMachine();setAcademyTab('morse')}}>Aprender Morse</button><button type="button" className={academyTab==='operation'?'active':''} onClick={()=>{stopStation();stopMachine();setAcademyTab('operation')}}>Operación CW</button></nav><div className="content-grid">
    {academyTab==='morse'&&<>
    <section className="panel hero-panel">
     <div className="panel-kicker">01 / ENTRENAMIENTO</div><h2>Aprender escuchando</h2><p className="muted">Koch + Farnsworth. Cada carácter conserva su sonido natural, con pausas más largas al principio.</p>
     <div className="mode-switch"><button className={trainingMode==='receive'?'chosen':''} onClick={()=>{stopStation();stopMachine();setTrainingMode('receive');setTarget('');setTrainingResult('');setSessionRemaining(0)}}>◉ Escucha</button><button className={trainingMode==='send'?'chosen':''} onClick={()=>{stopStation();stopMachine();setTrainingMode('send');setTarget('');setTrainingResult('');setSessionRemaining(0)}}>⌁ Transmisión</button><button className={trainingMode==='machine'?'chosen':''} onClick={()=>{stopStation();setTrainingMode('machine');setTarget('');setTrainingResult('');setSessionRemaining(0)}}>MorseMachine</button></div>
     {trainingMode==='machine'?<div className="machine-console">
      <div className="machine-stage">
       <div className="machine-head"><span>MORSE MACHINE / RX TRAINER</span><span>{trainingWpm} WPM · {trainingTone} Hz</span></div>
       <div className="machine-display" aria-live="off"><div className="machine-signal">{machineActive?'◉':'○'}</div><strong>{machineActive?'ESCUCHA':'EN ESPERA'}</strong><span>{machineActive?'Pulsa la letra o el número que escuchas':'Inicia una sesión para practicar reconocimiento inmediato'}</span></div>
       <div className="machine-controls"><button className="primary" disabled={machineActive} onClick={startMachine}>Iniciar entrenamiento</button><button disabled={!machineActive} onClick={()=>void soundMachine(machineRef.current.char)}>Repetir</button><button disabled={!machineActive} onClick={stopMachine}>Detener</button></div>
       {machineActive&&<input className="machine-answer textinput" autoFocus aria-label="Respuesta MorseMachine" placeholder="Respuesta: A–Z / 0–9" value="" onChange={e=>answerMachine(e.target.value.slice(-1))}/>}
       <p className="machine-feedback" role="status">{machineFeedback||'No se muestran puntos ni rayas. Aprende el sonido completo.'}</p>
      </div>
      <div className="machine-instruments">
       <div className="machine-readouts"><div><small>SESIÓN · ACIERTOS</small><strong>{machineHits}<em>/{machineAttempts}</em></strong></div><div><small>PRECISIÓN · ÚLTIMOS 80</small><strong>{machineRecent.length?machineAccuracy+'%':'—'}</strong></div><div><small>REACCIÓN MEDIA · ACIERTOS</small><strong>{machineAvg? (machineAvg/1000).toFixed(2)+' s':'—'}</strong></div></div>
       <div className="machine-plot"><div className="machine-section-label">REGISTRO DE RESPUESTAS <span>ÚLTIMAS 40</span></div><div className="machine-strip">{machineLog.slice(-40).map((entry,i)=><div key={i} className={entry.correct?'hit':'miss'} title={entry.expected+' → '+entry.actual+' · '+(entry.ms/1000).toFixed(2)+' s'}/>)}</div></div>
       <div className="machine-plot"><div className="machine-section-label">RACHA ACTUAL <span>ACIERTOS CONSECUTIVOS</span></div><div className="machine-streak">{machineCurrentStreak} <small>caracteres sin error</small></div></div>
       <div className="machine-plot"><div className="machine-section-label">CONFUSIONES MÁS FRECUENTES <span>HISTORIAL</span></div>{machineMistakes.length?<div className="machine-confusions">{machineMistakes.map(([pair,count])=><div key={pair}><b>{pair}</b><span>{count} {count===1?'error':'errores'}</span></div>)}</div>:<p className="fineprint">Sin confusiones registradas.</p>}</div>
       <div className="machine-plot"><div className="machine-section-label">PRECISIÓN POR CARÁCTER <span>{machineByChar.length} ACTIVOS CON DATOS</span></div>{machineByChar.length?<div className="machine-bars">{machineByChar.map(x=><div key={x.ch} className="machine-bar"><b>{x.ch}</b><div className="machine-track"><i style={{width:x.accuracy+'%'}}/></div><span>{x.accuracy}%</span><small>{x.total} int. · {x.avg?(x.avg/1000).toFixed(1)+' s':'—'}</small></div>)}</div>:<p className="fineprint">Los datos aparecerán después de tus primeras respuestas.</p>}</div>
      </div>
     </div>:<div className="exercise">
      <label>Contenido del ejercicio libre<select value={material} onChange={e=>setMaterial(e.target.value)}><option value="groups">Grupos aleatorios</option><option value="words">Palabras, abreviaturas e indicativos</option><option value="calls" disabled={!/\d/.test(KOCH.slice(0,lesson))}>Solo indicativos · requiere un dígito</option></select></label>
      <span className="eyebrow">{trainingMode==='receive'?((Boolean(target)&&timedSize>0)?'RECEPCIÓN / GRUPOS DE '+timedSize:'RECEPCIÓN'):'ENVÍO'}</span>
      <div className="exercise-target">{countdown>0?<span role="status">Empieza en {countdown}…</span>:!target?'LISTO':trainingMode==='receive'?'♫  ♫  ♫':target}</div>
      <p className="muted">{!target?'Prepara tus auriculares y empieza una sesión.':trainingMode==='receive'?'Escucha el grupo completo y escribe lo que has reconocido.':'Transmite el grupo con tus paletas; luego comprueba el resultado.'}</p>
      {(Boolean(target)&&timedSize>0)&&trainingMode==='receive'&&<textarea ref={timedAnswerRef} readOnly={exerciseChecked} maxLength={target.length*3+100} className="textinput answer" aria-label="Copia de la sesión" rows={4} value={answer} onChange={e=>setAnswer(e.target.value.toUpperCase())} placeholder="Escribe aquí los grupos que escuches"/>}
      {target&&!(Boolean(target)&&timedSize>0)&&trainingMode==='receive'&&<input readOnly={exerciseChecked} ref={kochAnswerRef} className="textinput answer" aria-label="Respuesta escuchada" onKeyDown={e=>{if(e.key==="Enter"&&!e.repeat){e.preventDefault();if(exerciseChecked)newExercise();else checkExercise()}}} autoComplete="off" value={answer} onChange={e=>setAnswer(e.target.value.toUpperCase())} maxLength={10} placeholder="Escribe lo que escuchas · Enter para comprobar / continuar"/>}
      <div className="row"><button className="primary" onClick={newExercise}>{target?'Siguiente grupo':'Ejercicio libre'}</button>{target&&trainingMode==='receive'&&<button onClick={replayExercise}>Repetir sonido</button>}{target&&<button onClick={checkExercise} disabled={exerciseChecked||((Boolean(target)&&timedSize>0)&&rxPlaying)}>Comprobar</button>}</div>
      {trainingResult&&<div className="result"><p role="status">{trainingResult}</p>
       <KochReview text={target} marks={marks} pool={KOCH.slice(0,original.current.lesson)} play={word=>playGuide(word,original.current.wpm,original.current.tone,original.current.effective,guidedTiming.current.stretchLetters&&!target.includes(' ')?guidedTiming.current.extraGap:0)} next={newExercise}/>
       {trainingMode==='send'&&<p>{rhythmText}</p>}
       {trainingMode==='receive'&&canReduceSpacing&&<button onClick={()=>setEffectiveWpm(original.current.effective+1)}>Acortar pausas · probar {original.current.effective+1} WPM efectivos</button>}
       <ul className="copy-legend" aria-label="Cómo leer la corrección">
        <li><code className="copy-hit">K</code><span><strong>Acierto</strong>Se esperaba K y respondiste K.</span></li>
        <li><code className="copy-changed">M→K</code><span><strong>Sustitución</strong>Respondiste M. Se esperaba K.</span></li>
        <li><code className="copy-missing">+K</code><span><strong>Falta un carácter</strong>La K quedó fuera de tu respuesta.</span></li>
        <li><code className="copy-extra">−M</code><span><strong>Carácter de más</strong>Añadiste una M.</span></li>
       </ul></div>}
     </div>}
     {trainingMode==='receive'&&<div className="guided-session"><div className="panel-kicker">SESIÓN GUIADA</div><label>Duración del ejercicio<select value={sessionSeconds} onChange={e=>setSessionSeconds(+e.target.value)}>{[30,60,120,180,300].map(n=><option key={n} value={n}>{n<60?'30 segundos':n/60+' min'}</option>)}</select></label><label>Símbolos por grupo<select value={groupSize} onChange={e=>setGroupSize(+e.target.value)}>{Array.from({length:10},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}</option>)}</select></label><label>Pausa entre grupos<select value={addedPause??'auto'} onChange={e=>setAddedPause(e.target.value==='auto'?null:Number(e.target.value))}><option value="auto">Automática · ajustar a la duración</option>{[0,.25,.5,1,2,3].map(n=><option key={n} value={n}>{(standardWordGap(trainingWpm,effectiveWpm)+n).toLocaleString('es-ES',{maximumFractionDigits:2})} s · {n===0?'estándar':'+'+n.toLocaleString('es-ES')+' s'}</option>)}</select></label><p>Copia los grupos mientras escuchas y comprueba el texto al terminar.</p><button onClick={startTimedSession}>Iniciar sesión por tiempo</button>{rxPlaying&&(Boolean(target)&&timedSize>0)&&<button onClick={()=>{stopStation();setTarget('');setAnswer('');setTrainingResult('')}}>Cancelar sesión</button>}</div>}
     {trainingMode==='send'&&<div className="guided-session"><div className="panel-kicker">SESIÓN GUIADA</div><label>Ejercicios por sesión <select value={sessionSize} onChange={e=>setSessionSize(+e.target.value)}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option></select></label><div className="row"><button onClick={startSession}>Iniciar sesión</button>{sessionRemaining>0&&<button onClick={()=>setSessionRemaining(0)}>Terminar sesión</button>}</div>{sessionRemaining>0&&<p role="status">Quedan {sessionRemaining} ejercicios. Después de comprobar cada respuesta, pulsa «Siguiente grupo».</p>}{sessionScores.length>0&&<p>Sesión: {sessionScores.length} completados · {Math.round(sessionScores.reduce((a,b)=>a+b,0)/sessionScores.length)}% de precisión media{sessionRemaining===0?' · Finalizada':''}</p>}</div>}
    </section>
    <section className="panel settings-panel"><div className="panel-kicker">02 / AJUSTES DE LA SESIÓN</div><h2>Tu ritmo</h2>
     <div className="koch-picker"><div className="koch-picker-head"><span>Lección Koch</span><strong>{lesson-1} / {KOCH.length-1}</strong></div><div className="koch-stepper"><button type="button" aria-label="Lección anterior" disabled={lesson<=2} onClick={()=>setLesson(p=>Math.max(2,p-1))}>−</button><span>Lección {lesson-1}</span><button type="button" aria-label="Lección siguiente" disabled={lesson>=KOCH.length} onClick={()=>setLesson(p=>Math.min(KOCH.length,p+1))}>+</button></div><div className="koch-quick" aria-label="Seleccionar lección Koch">{Array.from({length:KOCH.length-1},(_,i)=>i+2).map(n=><button type="button" key={n} className={lesson===n?"active":""} aria-label={"Ir a lección "+(n-1)} aria-pressed={lesson===n} title={"Lección "+(n-1)+" · "+KOCH[n-1]} onClick={()=>setLesson(n)}>{n-1}</button>)}</div></div>
     <fieldset className="koch-listen" disabled={machineRef.current.active}>
      <legend>Escuchar caracteres de la lección</legend>
      {Array.from(KOCH.slice(0,lesson)).map((char,index)=>{
       const introduced=lesson===2||index===lesson-1;
       return <button type="button" key={char} className={introduced?'primary':''}
        aria-label={'Escuchar '+char+(introduced?(lesson===2?', carácter inicial':', nuevo en esta lección'):'')}
        onClick={()=>void previewCharacter(char)}>{char}{introduced&&<small>{lesson===2?'Inicial':'Nuevo'}</small>}</button>;
      })}
     </fieldset>
     <label>Velocidad del carácter <b>{trainingWpm} WPM</b><input type="range" min="15" max="35" value={trainingWpm} onChange={e=>setTrainingWpm(+e.target.value)}/></label>
     <label>Tono de escucha <b>{trainingTone} Hz</b><input type="range" min="350" max="1000" step="25" value={trainingTone} onChange={e=>setTrainingTone(+e.target.value)}/></label><button onClick={()=>playGuide('VVV')}>Probar tono</button><button onClick={()=>playGuide('T',3.6,trainingTone,3.6)}>Tono continuo · 1 s</button><label>Velocidad efectiva <b>{Math.min(effectiveWpm,trainingWpm)} WPM</b><input type="range" min="5" max={trainingWpm} value={Math.min(effectiveWpm,trainingWpm)} onChange={e=>setEffectiveWpm(+e.target.value)}/></label>
     <label className="checkbox-label"><input type="checkbox" checked={autoAdvance} onChange={e=>setAutoAdvance(e.target.checked)}/> Avanzar automáticamente tras 10 ejercicios con ≥90% de media</label><p className="fineprint">Consejo: mantén 20 WPM de carácter y empieza con 8 WPM efectivos. Sube de lección tras alcanzar un 90% de precisión de forma consistente.</p>
    </section>
    <section className="panel full-width"><div className="panel-kicker">03 / TU PROGRESO</div><div className="progress-filter"><label htmlFor="progress-scope">Ver estadísticas</label><select id="progress-scope" value={progressScope} onChange={e=>setProgressScope(e.target.value as 'all'|'lesson')}><option value="lesson">Lección {lesson-1}</option><option value="all">Todas las lecciones</option></select></div><div className="stats"><div><strong>{progressHistory.length}</strong><span>Ejercicios registrados</span></div><div><strong>{progressHistory.length?Math.round(progressHistory.reduce((sum,h)=>sum+h.score,0)/progressHistory.length)+'%':'—'}</strong><span>Precisión media</span></div><div><strong>{progressHistory.slice(-10).length?Math.round(progressHistory.slice(-10).reduce((sum,h)=>sum+h.score,0)/progressHistory.slice(-10).length)+'%':'—'}</strong><span>Últimos diez</span></div></div><div className="lesson-insights"><div><small>ÚLTIMOS 10 · RECEPCIÓN L{lesson-1}</small><strong>{recentLesson.length?recentLessonAverage+'%':'—'}</strong><span>{recentLesson.length}/10 ejercicios</span></div><div><small>TENDENCIA VS. 10 ANTERIORES</small><strong>{previousLesson.length?(recentLessonAverage-previousLessonAverage>0?'+':'')+(recentLessonAverage-previousLessonAverage)+' pp':'—'}</strong><span>{previousLesson.length?'Cambio de precisión':'Faltan datos anteriores'}</span></div><div><small>PREPARACIÓN PARA AVANZAR</small><strong>{lessonReady?'LISTO':recentLesson.length<10?'EN CURSO':'REPASAR'}</strong><span>10 ejercicios y ≥90% de media</span></div></div><div className="progress-actions"><button type="button" onClick={exportProgress} disabled={!history.length}>Exportar historial CSV</button>{lessonReady&&lesson<KOCH.length&&<button type="button" onClick={()=>{setLesson(n=>Math.min(KOCH.length,n+1));setProgressScope('lesson')}}>Avanzar a lección {lesson+1}</button>}</div><div className="lesson-progress"><h3>Precisión por lección</h3><p className="fineprint">Media histórica por lección · selecciona una lección para consultar su evolución</p>{lessonAverages.length?<div className="lesson-progress-bars">{lessonAverages.map(x=><button key={x.lesson} type="button" className={lesson===x.lesson&&progressScope==='lesson'?'selected':''} onClick={()=>{setLesson(x.lesson);setProgressScope('lesson')}} title={'Lección '+(x.lesson-1)+': '+x.avg+'% en '+x.count+' ejercicios'}><span>L{x.lesson-1}</span><div className="lesson-progress-track"><i style={{height:x.avg+'%'}}/></div><strong>{x.avg}%</strong><small>{x.count}</small></button>)}</div>:<p className="empty-chart">Las medias aparecerán cuando completes ejercicios Koch.</p>}</div><div className="analytics">
      <div><h3>Evolución de precisión</h3><p className="fineprint">Últimos {trend.length} ejercicios · cada punto es un ejercicio · línea discontinua: media móvil de 5</p>
       {trend.length?<svg className="trend-chart" viewBox="0 0 660 190" role="img" aria-label="Evolución de la precisión en los últimos ejercicios">
        {[0,50,100].map(v=><g key={v}><line x1="30" x2="630" y1={160-v*1.35} y2={160-v*1.35} stroke="currentColor" strokeOpacity=".15"/><text x="3" y={164-v*1.35} fontSize="12" fill="currentColor">{v}</text></g>)}
        <line x1="30" y1="38.5" x2="630" y2="38.5" stroke="var(--accent)" strokeDasharray="5 6" strokeOpacity=".6"/>
        <polyline points={rollingPoints} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="7 5" strokeLinejoin="round"/><polyline points={plotPoints} fill="none" stroke="var(--chart)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
        {trend.map((h,i)=><circle key={i} cx={30+(trend.length===1?0:i*600/(trend.length-1))} cy={160-h.score*1.35} r="4" fill="var(--chart)"><title>{h.score}% · lección {h.lcwo?h.lesson-1:h.lesson+' (anterior)'} · {h.mode==='receive'?'escucha':'transmisión'}</title></circle>)}
       </svg>:<p className="empty-chart">Completa un ejercicio para comenzar a dibujar tu progreso.</p>}
      </div>
      <div><h3>Caracteres a reforzar</h3><p className="fineprint">Peso de repaso según errores acumulados</p>
       {weakTop.length&&weakTop.some(([,v])=>v>0)?<div className="weak-chart">{weakTop.map(([ch,value])=><div className="weak-row" key={ch}><span>{ch}</span><div className="weak-track"><div style={{width:Math.max(2,value/Math.max(1,...weakTop.map(([,n])=>n))*100)+'%'}}/></div><small>{value.toFixed(1)}</small></div>)}</div>:<p className="empty-chart">Los caracteres difíciles aparecerán aquí conforme practiques.</p>}
      </div>
     </div>
     <div className="confusions"><h3>Confusiones frecuentes</h3>{topConfusions.length?<div className="confusion-list">{topConfusions.map(([pair,n])=><div key={pair}><strong>{pair}</strong><span>{n} {n===1?'vez':'veces'}</span></div>)}</div>:<p className="fineprint">Cuando cometas errores, verás qué caracteres estás confundiendo y con qué frecuencia.</p>}</div><p className="fineprint">Los caracteres con más errores aparecen con mayor frecuencia en nuevos ejercicios. El historial se conserva en este navegador. Puedes activar o desactivar el avance automático.</p></section>
    </>}
    {academyTab==='operation'&&<>
    <section className="panel full-width operating-practice"><div className="panel-kicker">04 / PRÁCTICAS DE OPERACIÓN CW</div><h2>Ejercicios de operación</h2><p className="muted">Escucha mensajes reales de entrenamiento y responde sin ver su transcripción. Los errores se corrigen al comprobar.</p><div className="operating-head"><label>Tipo de ejercicio<select value={operatingCategory} onChange={e=>{setOperatingCategory(e.target.value);setOperatingIndex(0);setOperatingAnswer('');setOperatingChecked(false)}}><option>Todos</option><option>Indicativos</option><option>Códigos Q</option><option>Procedimientos QSO</option></select></label><span>{operatingResults.length} intentos · {operatingResults.length?Math.round(operatingCorrect/operatingResults.length*100)+'%':'—'} aciertos</span></div><div className="operating-question"><small>{operatingExercise.category.toUpperCase()} · EJERCICIO {operatingIndex%availableOperating.length+1}/{availableOperating.length}</small><h3>{operatingExercise.prompt}</h3><div className="row"><button type="button" onClick={()=>playGuide(operatingExercise.audio)}>▶ Escuchar señal CW</button><button type="button" disabled={!rxPlaying} onClick={stopStation}>■ Detener</button></div><label>Tu respuesta<input className="textinput" value={operatingAnswer} disabled={operatingChecked} onChange={e=>setOperatingAnswer(e.target.value.toUpperCase())} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(operatingChecked)nextOperating();else if(operatingAnswer.trim())checkOperating()}}} placeholder="Escribe lo que corresponda"/></label>{operatingChecked?<div className="operating-feedback" role="status"><strong>{operatingAnswer.trim().toUpperCase().replace(/\\s+/g,' ')===operatingExercise.answer?'Correcto':'Revisar respuesta'}</strong><p>Respuesta esperada: <code>{operatingExercise.answer}</code></p><p>Señal transmitida: <code>{operatingExercise.audio}</code></p><button type="button" onClick={nextOperating}>Siguiente ejercicio ↵</button></div>:<div className="row"><button className="primary" type="button" disabled={!operatingAnswer.trim()} onClick={checkOperating}>Comprobar ↵</button><details><summary>Pista</summary><p>{operatingExercise.hint}</p></details></div>}</div><p className="fineprint">Los resultados de este bloque se mantienen durante la sesión actual. La práctica es independiente del historial Koch.</p></section>
    <section className="panel full-width academy-guide"><div className="panel-kicker">05 / GUÍA PRÁCTICA DE OPERACIÓN CW</div><h2>Aprende a comunicar por radio</h2><p className="muted">Indicativos, estructura de un QSO, códigos Q y buenas prácticas. Escucha cada ejemplo en Morse a tu velocidad de entrenamiento.</p><div className="guide-tabs">{([['qso','QSO paso a paso'],['calls','Indicativos'],['codes','Códigos Q y RST'],['tips','Consejos']] as const).map(([key,label])=><button key={key} type="button" className={academyGuide===key?'active':''} onClick={()=>setAcademyGuide(key)}>{label}</button>)}</div><div className="guide-entries">{guideTopics[academyGuide].map(([title,sample,explanation])=><article key={title}><div><strong>{title}</strong><p>{explanation}</p><code>{sample}</code></div><button type="button" onClick={()=>playGuide(sample)} aria-label={'Escuchar '+title}>▶ Escuchar</button></article>)}</div><div className="guide-practice"><label>Codificar texto a CW<input className="textinput" value={guidePractice} onChange={e=>setGuidePractice(e.target.value.toUpperCase())} maxLength={90} placeholder="CQ CQ DE EA1ABC K"/></label><button type="button" disabled={!guidePractice.trim()} onClick={()=>playGuide(guidePractice)}>Escuchar texto codificado</button><button type="button" disabled={!rxPlaying} onClick={stopStation}>Detener audio</button></div><p className="fineprint">Los ejemplos son didácticos. En una transmisión real, utiliza tu indicativo autorizado y respeta la normativa local.</p></section>
    </>}
   </div></div>}
   {page==='radio'&&<div className="content-grid radio-console">
    <section className="panel"><div className="panel-kicker">CW · 40 m</div><h2>Transceptor CW</h2><div className="tuning-head"><div className="frequency"><span>VFO A · CW</span><strong>{dial.toLocaleString("de-DE")} <small>Hz</small></strong><span>{keys.dit||keys.dah?'TX':(bandState??(rxPlaying?'RX':'VFO A'))} · {tone} Hz · {wpm} WPM</span></div><RadioKnob large label="Sintonía VFO" value={dial} min={7024000} max={7026500} step={10} readout={dial.toLocaleString("de-DE")+" Hz"} change={setDial}/></div>
     <Band setLever={setLever} paddleFeed={paddleFeed} onState={setBandState} wpm={wpm} hz={dial} tune={setDial} setCall={setMyCall} call={myCall} tone={tone} volume={volume} qrn={qrn} setQrn={setQrn} qsb={qsb} setQsb={setQsb} decoded={decoded}>
      <RadioKnob label="Velocidad" value={wpm} min={10} max={40} step={1} readout={wpm+' WPM'} change={setWpm}/>
      <RadioKnob label="Tono" value={tone} min={400} max={900} step={25} readout={tone+' Hz'} change={setTone}/>
      <RadioKnob label="Volumen" value={Math.round(volume*100)} min={0} max={60} step={1} readout={Math.round(volume*100)+'%'} change={n=>setVolume(n/100)}/>
      <fieldset className="radio-keys"><legend>Modo iámbico</legend>{(['A','B'] as const).map(m=><button key={m} aria-pressed={m===mode} onClick={()=>setMode(m)}>{m}</button>)}</fieldset>
      <button type="button" onClick={()=>void initAudio()}>Activar audio</button>
     </Band>
    </section>
    <section className="panel"><div className="panel-kicker">02 / ESTACIÓN REMOTA</div><h2>Escucha una llamada</h2><p className="muted">Una estación transmite un mensaje de prueba. Todavía no responde a tu indicativo.</p><label>Mensaje CW<input className="textinput" value={rxMessage} onChange={e=>setRxMessage(e.target.value.toUpperCase())} maxLength={100}/></label><div className="row"><button className="primary" disabled={rxPlaying} onClick={()=>void transmitStation()}>Escuchar CQ</button><button disabled={!rxPlaying} onClick={stopStation}>Detener</button></div>
     <div className="qso-simulator"><div className="panel-kicker">SIMULADOR QSO · CONTACTO POR RADIO</div><p className="fineprint">Escucha el CQ sin leer la transcripción. Identifica la estación, responde y completa el contacto. Cada QSO cambia de corresponsal.</p><label>Tu indicativo<input className="textinput" value={myCall} maxLength={12} onChange={e=>setMyCall(e.target.value.toUpperCase())}/></label><div className="row"><button onClick={startQso}>{qsoStage===0?'Iniciar QSO':'Nueva estación / reiniciar'}</button><span className="fineprint">Estado: {qsoStage===0?'Sin iniciar':qsoStage===3?'Finalizado':'Paso '+qsoStage+' de 2'}</span></div>{qsoStage>0&&<><div className="row"><button onClick={repeatQsoReception}>▶ Repetir última recepción</button><button onClick={()=>setQsoReveal(v=>!v)}>{qsoReveal?'Ocultar transcripción':'Mostrar transcripción / ayuda'}</button></div>{qsoReveal&&<div className="qso-log" aria-live="polite">{qsoLog.map((entry,i)=><div key={i}><b>{entry.who}</b><span>{entry.text}</span></div>)}</div>}<p className="fineprint" role="status">{qsoFeedback}</p>{qsoStage<3&&<><label>Tu transmisión<input className="textinput" value={qsoTx} onChange={e=>setQsoTx(e.target.value.toUpperCase())} onKeyDown={e=>{if(e.key==='Enter')submitQso()}} placeholder="Escribe tu respuesta o usa el manipulador"/></label><div className="row"><button className="primary" onClick={submitQso}>Enviar respuesta</button><button onClick={()=>setQsoTx(decoded.startsWith(qsoPaddleStart)?decoded.slice(qsoPaddleStart.length).trim():decoded)}>Capturar texto del manipulador</button></div><p className="fineprint">Para transmitir con las paletas, deja el foco fuera de los campos de texto. La captura utiliza el decodificador de la estación.</p></>}</>}</div>
    </section>
    <section className="panel full-width"><div className="panel-kicker">03 / TU TRANSMISIÓN</div><h2>Texto recibido del manipulador</h2><div className="decoded">{decoded||'A la espera de una transmisión…'}</div><p className="fineprint">Último carácter: {rawSymbols?rawSymbols.length+' elementos detectados':'sin datos'} · O = 3 rayas; 0 = 5 rayas. Si aparece O al transmitir 0, comprueba que el keyer ha generado las cinco rayas antes de soltar la leva.</p><div className="row"><button onClick={()=>{sequence.current='';window.clearTimeout(letterTimer.current);window.clearTimeout(wordTimer.current);setDecoded('');setRawSymbols('')}}>Limpiar texto</button><button onClick={()=>setPage('hardware')}>Configurar paletas</button></div></section>
   </div>}
   {page==='hardware'&&<div className="content-grid">
    <section className="panel"><div className="panel-kicker">01 / MAPEO</div><h2>Aprendizaje de teclas</h2><p className="muted">Selecciona una leva y púlsala en tu manipulador. El navegador guardará el código de tecla.</p><div className="mapping"><button onClick={()=>setLearning('dit')}>{learning==='dit'?'Pulsa la leva…':'Aprender DIT'}<small>{mapping.dit}</small></button><button onClick={()=>setLearning('dah')}>{learning==='dah'?'Pulsa la leva…':'Aprender DAH'}<small>{mapping.dah}</small></button></div><button onClick={()=>setMapping(p=>({dit:p.dah,dah:p.dit}))}>Intercambiar levas</button>{mapping.dit===mapping.dah&&<p role="alert">Las dos levas usan la misma tecla.</p>}
    </section>
    <section className="panel"><div className="panel-kicker">02 / PRUEBA</div><h2>Estado de las paletas</h2><p className="muted">Puedes pulsar los botones con el ratón o utilizar el manipulador USB.</p><div className="paddles"><button className={keys.dit?'active':''} onPointerDown={()=>setLever('dit',true)} onPointerUp={()=>setLever('dit',false)} onPointerLeave={()=>setLever('dit',false)}>DIT<span>·</span></button><button className={keys.dah?'active':''} onPointerDown={()=>setLever('dah',true)} onPointerUp={()=>setLever('dah',false)} onPointerLeave={()=>setLever('dah',false)}>DAH<span>—</span></button></div><div className="decoded">{decoded||'Esperando…'}</div><p className="fineprint">Último carácter: {rawSymbols?rawSymbols.length+' elementos':'—'} · 0 requiere cinco rayas.</p>
    </section>
    <section className="panel"><div className="panel-kicker">03 / OTROS PROTOCOLOS</div><h2>Identificación USB</h2><p className="muted">La detección HID y serie identifica dispositivos, pero la lectura de sus datos aún está pendiente.</p><div className="row"><button onClick={connectSerial}>Buscar USB serie</button><button onClick={connectHid}>Buscar USB HID</button></div><p><b>{status}</b></p><p className="muted">{deviceInfo}</p></section>
    <section className="panel"><div className="panel-kicker">04 / DIAGNÓSTICO</div><h2>Eventos recientes</h2><div className="log">{events.length?events.map((e,i)=><div key={i}>{e}</div>):'Sin eventos'}</div></section>
   </div>}
   <footer>CW SIMULATOR <span>PROTOTIPO LOCAL / SIN TRANSMISIÓN RF</span></footer>
  </div>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>);
