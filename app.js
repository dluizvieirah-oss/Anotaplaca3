const $=id=>document.getElementById(id);
const M={};
const add=(c,s)=>s.split(' ').forEach(w=>M[w]=c);
['alfa alpha a','bravo be','charlie charli ce','delta de','eco echo e','foxtrot fox efe','golf golfe ge','hotel aga','india i','juliet julieta juliete jota','kilo quilo ka ca','lima ele','mike maique eme','november novembro ene','oscar o','papa papo pe','quebec queque que','romeo romeu erre','sierra serra esse','tango te','uniform uniforme u','victor vitor ve','whiskey uisque dabliu','xray xis','yankee ianque ipsilon','zulu ze'].forEach((s,i)=>add(String.fromCharCode(65+i),s));
['zero negativo','um uma uno primeiro','dois duas segundo','tres terceiro','quatro quarto','cinco quinto','seis meia sexto','sete setimo','oito oitavo','nove nono'].forEach((s,i)=>add(String(i),s));

function ler(texto){
  const t=texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/x[- ]ray/g,'xray');
  let out='';
  for(const w of t.split(/[^a-z0-9]+/).filter(Boolean)){
    // "e" no meio dos números é conjunção, não a letra E
    if(w==='e'&&(out.length%7===3||out.length%7>4))continue;
    if(w in M)out+=M[w];
    else if(/\d/.test(w)||w.length<=3)out+=w.toUpperCase();
  }
  return out;
}
const valida=p=>/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(p);
let lista=[];
try{lista=JSON.parse(localStorage.getItem('placas'))||[];$('local').value=localStorage.getItem('local')||''}catch{}
const gravar=()=>{try{localStorage.setItem('placas',JSON.stringify(lista));localStorage.setItem('local',$('local').value)}catch{$('msg').textContent='Não foi possível gravar no aparelho.'}};

function desenhar(){
  $('lista').textContent='';
  lista.forEach((x,i)=>{
    const li=document.createElement('li');li.className=x.ok?'ok':'';
    const c=document.createElement('input');c.type='checkbox';c.checked=x.ok;c.title='Autuado';
    c.onchange=()=>{x.ok=c.checked;gravar();desenhar()};
    const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');
    b.textContent=x.p;s.textContent=x.q+(x.l?' - '+x.l:'');d.append(b,document.createElement('br'),s);
    const r=document.createElement('button');r.textContent='✕';
    r.onclick=()=>{if(confirm('Apagar '+x.p+'?')){lista.splice(i,1);gravar();desenhar()}};
    if(x.e){const e=document.createElement('small');e.textContent=x.e+' (© OpenStreetMap)';d.append(document.createElement('br'),e)}
    if(x.g){const a=document.createElement('a');a.href='https://www.google.com/maps?q='+x.g;a.target='_blank';a.textContent='Ver no mapa (precisão '+x.m+' m)';d.append(document.createElement('br'),a)}
    li.append(c,d,r);$('lista').append(li);
  });
}
function localizar(x){
  if(!navigator.geolocation)return;
  navigator.geolocation.getCurrentPosition(async({coords:c})=>{
    x.g=c.latitude.toFixed(6)+','+c.longitude.toFixed(6);x.m=Math.round(c.accuracy);
    gravar();desenhar();
    try{
      const r=await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=pt-BR&lat='+c.latitude+'&lon='+c.longitude);
      const a=(await r.json()).address;
      x.e=[a.road,a.house_number,a.suburb,a.city||a.town||a.village].filter(Boolean).join(', ');
      gravar();desenhar();
    }catch{}
  },()=>{$('msg').textContent=x.p+' salva sem GPS. Ligue a localização e permita o acesso.'},{enableHighAccuracy:true,timeout:15000,maximumAge:10000});
}
function salvar(p){
  if(!valida(p)){$('msg').textContent='Placa incompleta ou inválida: '+p;return false}
  const x={p,q:new Date().toLocaleString('pt-BR'),l:$('local').value.trim(),ok:false};lista.unshift(x);
  gravar();desenhar();$('placa').value='';$('msg').textContent='Salva: '+p;
  navigator.vibrate?.(100);localizar(x);return true;
}
$('placa').oninput=e=>{const p=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');e.target.value=p;if(valida(p))salvar(p)};
$('salvar').onclick=()=>salvar($('placa').value);
$('limpar').onclick=()=>{$('placa').value=''};
$('local').onchange=gravar;

const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec,ouvindo=false;
function parar(){ouvindo=false;rec?.stop();$('mic').className='';$('mic').textContent='🎤 Falar placa'}
$('mic').onclick=()=>{
  if(!SR){$('msg').textContent='Abra no Google Chrome para usar a voz.';return}
  if(ouvindo)return parar();
  rec=new SR();rec.lang='pt-BR';rec.continuous=false;
  rec.onresult=e=>{
    const fala=e.results[0][0].transcript;
    let buf=$('placa').value+ler(fala);
    while(buf.length>=7&&valida(buf.slice(0,7))){salvar(buf.slice(0,7));buf=buf.slice(7)}
    $('placa').value=buf.slice(0,8);
    if(buf)$('msg').textContent='Ouvi "'+fala+'". Continue ou corrija o campo.';
  };
  rec.onerror=e=>{if(e.error!=='no-speech'){parar();$('msg').textContent='Erro no microfone: '+e.error}};
  rec.onend=()=>{if(ouvindo)rec.start()};
  ouvindo=true;rec.start();$('mic').className='on';$('mic').textContent='⏹ Parar de ouvir';
};
$('enviar').onclick=async()=>{
  const text=lista.map(x=>[x.p,x.q,x.l,x.e,x.g&&'https://www.google.com/maps?q='+x.g,x.ok?'autuado':'pendente'].filter(Boolean).join(' | ')).join('\n');
  if(!text)return;
  try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);$('msg').textContent='Lista copiada.'}}catch{}
};
$('apagar').onclick=()=>{if(confirm('Apagar todas as placas?')){lista=[];gravar();desenhar()}};
desenhar();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
