(function(){
  'use strict';
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const stage=$('#stage'), telas=$$('.tela'), wipe=$('#wipe'), prog=$('#prog i'), cont=$('#cont'), capTxt=$('#capTxt');
  const PECAS=window.PECAS||[], porId=Object.fromEntries(PECAS.map(p=>[p.id,p]));
  // ?pdf=1: cada tela já no estado final, sem transição nem temporizador (usado para gerar o PDF)
  const modoPdf=new URLSearchParams(location.search).has('pdf');
  if(modoPdf)document.documentElement.classList.add('pdf');
  const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches||modoPdf;
  let atual=0, emTransicao=false, pendente=null;
  const total=telas.length, dd=n=>String(n).padStart(2,'0');
  const autos={};let autoAtivos=[];
  const DTC=PECAS.filter(p=>p.canal==='DTC'), B2B=PECAS.filter(p=>p.canal!=='DTC');
  const virgula=n=>String(n).replace('.',',');

  /* ---------------------------------------------------------- peças montadas a partir dos dados (antes do miolo) */
  function cartao(p){
    const b=document.createElement('button');b.className='peca';b.dataset.ficha=p.id;b.dataset.cursor='Abrir';
    b.innerHTML='<i></i><span><b></b><em></em><small></small></span>';
    b.querySelector('i').style.backgroundImage='url('+p.mini+')';
    b.querySelector('b').textContent=p.codigo;b.querySelector('em').textContent=p.nome;b.querySelector('small').textContent=p.medidas;
    return b;
  }
  DTC.forEach(p=>$('#gDTC').appendChild(cartao(p)));B2B.forEach(p=>$('#gB2B').appendChild(cartao(p)));
  $('#nDTC').textContent=DTC.length;$('#nB2B').textContent=B2B.length;

  /* ---------------------------------------------------------- miolo */
  telas.forEach(t=>{
    const m=document.createElement('div');m.className='miolo';
    [...t.childNodes].forEach(n=>{if(!(n.nodeType===1&&n.classList.contains('sangra')))m.appendChild(n);});
    t.appendChild(m);
  });

  /* ---------------------------------------------------------- palco */
  function escala(){stage.style.transform='scale('+Math.min(innerWidth/1600,innerHeight/900)+')';}
  addEventListener('resize',escala);escala();

  /* ---------------------------------------------------------- navegação */
  const aoEntrar={};
  const TEMA={creme:'claro',creme2:'claro',azul:'escuro',marrom:'escuro',foto:'foto'};
  function aplicar(n){
    pararAutos();
    telas[atual].classList.remove('ativa');
    atual=n;const t=telas[n];
    t.classList.add('ativa');
    stage.className='t-'+(TEMA[t.dataset.tema]||'escuro')+(n===0?' capa':'');
    capTxt.textContent=t.dataset.cap||'';
    prog.style.width=((n+1)/total*100)+'%';
    cont.textContent=dd(n+1)+' / '+dd(total);
    $('#ant').disabled=n===0;$('#prox').disabled=n===total-1;
    $$('#sumLista button').forEach((b,i)=>b.classList.toggle('atual',i===n));
    history.replaceState(null,'','#'+(n+1));
    const fn=aoEntrar[t.classList[1]];if(fn)fn(t);
    iniciarAutos(t);
  }
  function ir(n){
    n=Math.max(0,Math.min(total-1,n));
    if(emTransicao){pendente=n;return;}
    if(n===atual)return;
    if(reduz||!wipe.animate){aplicar(n);return;}
    const dir=n>atual?1:-1;
    const de=dir>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)', meio='inset(0 0 0 0)', para=dir>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)';
    emTransicao=true;const ease='cubic-bezier(.7,0,.3,1)';
    wipe.animate([{clipPath:de},{clipPath:meio}],{duration:360,easing:ease,fill:'forwards'}).onfinish=()=>{
      aplicar(n);
      wipe.animate([{clipPath:meio},{clipPath:para}],{duration:420,easing:ease,fill:'forwards'}).onfinish=()=>{emTransicao=false;if(pendente!==null){const p=pendente;pendente=null;ir(p);}};
    };
  }
  addEventListener('hashchange',()=>{const n=parseInt(location.hash.slice(1),10);if(!isNaN(n))ir(n-1);});
  $('#ant').addEventListener('click',e=>{e.stopPropagation();ir(atual-1);});
  $('#prox').addEventListener('click',e=>{e.stopPropagation();ir(atual+1);});
  const indice=v=>/^\d+$/.test(v)?+v-1:telas.findIndex(t=>t.id===v);
  $$('[data-ir]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();ir(indice(b.dataset.ir));}));

  /* sumário */
  const sum=$('#sumario'), lista=$('#sumLista');
  telas.forEach((t,i)=>{
    const li=document.createElement('li'), b=document.createElement('button');
    b.innerHTML='<b>'+dd(i+1)+'</b>';b.append(t.dataset.titulo);b.dataset.cursor='Ir';
    b.addEventListener('click',e=>{e.stopPropagation();fecharSum();setTimeout(()=>ir(i),60);});
    li.appendChild(b);lista.appendChild(li);
  });
  function abrirSum(){sum.classList.add('aberto');}
  function fecharSum(){sum.classList.remove('aberto');}
  $$('[data-sumario]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();abrirSum();}));
  $('.fechar',sum).addEventListener('click',e=>{e.stopPropagation();fecharSum();});

  /* teclado, clique e toque */
  addEventListener('keydown',e=>{
    if(caixa.classList.contains('aberta')){if(e.key==='Escape')fecharCaixa();return;}
    if(ficha.classList.contains('aberta')){if(e.key==='Escape')fecharFicha();else if(e.key==='ArrowRight')vizinha(1);else if(e.key==='ArrowLeft')vizinha(-1);return;}
    if(sum.classList.contains('aberto')){if(e.key==='Escape')fecharSum();return;}
    if(['ArrowRight','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();ir(atual+1);}
    else if(['ArrowLeft','PageUp','Backspace'].includes(e.key)){e.preventDefault();ir(atual-1);}
    else if(e.key==='Home')ir(0);else if(e.key==='End')ir(total-1);
    else if(e.key==='m'||e.key==='M')sum.classList.contains('aberto')?fecharSum():abrirSum();
  });
  const INTERATIVO='a,button,input,.amplia,[data-cursor],#sumario,.comp';
  $('#wrap').addEventListener('click',e=>{
    if(e.target.closest(INTERATIVO))return;
    if(sum.classList.contains('aberto'))return;
    ir(e.clientX>innerWidth/2?atual+1:atual-1);
  });
  let x0=null,y0=null;
  addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;},{passive:true});
  addEventListener('touchend',e=>{
    if(x0===null||ficha.classList.contains('aberta')||caixa.classList.contains('aberta')||e.target.closest('.comp'))return;
    const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy))ir(dx<0?atual+1:atual-1);x0=null;
  });

  /* lightbox */
  const caixa=$('#caixa');
  function fecharCaixa(){caixa.classList.remove('aberta');}
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-amplia]');if(!a)return;
    e.stopPropagation();$('#cxImg').src=a.dataset.amplia;$('#cxTxt').textContent=a.dataset.legenda||'';caixa.classList.add('aberta');
  });
  caixa.addEventListener('click',e=>{if(e.target===caixa||e.target.closest('.fechar'))fecharCaixa();});

  /* ---------------------------------------------------------- ficha da peça */
  const ficha=$('#ficha');let fichaAtual=null;
  function mostraVista(v){
    $('#fiImg').src=v.src;
    $$('#fiMini button').forEach(b=>b.classList.toggle('on',b.dataset.src===v.src));
  }
  function vistasDe(p){
    const vs=[{src:p.v1,rot:'3D · vista 1'},{src:p.v2,rot:'3D · vista 2'},{src:p.conceito,rot:'Conceito'}];
    (p.artes||[]).forEach(a=>vs.push({src:a.src,rot:'Arte · '+a.face}));
    return vs.filter(v=>v.src);
  }
  function abrirFicha(id){
    const p=porId[id];if(!p)return;fichaAtual=p;
    $('#fiCanal').textContent=p.canal;$('#fiCod').textContent=p.codigo;$('#fiNome').textContent=p.nome;$('#fiTxt').textContent=p.funcao;
    $('#fiMed').textContent=p.medidas;$('#fiMat').textContent=p.materiais;
    const m=$('#fiMini');m.innerHTML='';
    vistasDe(p).forEach(v=>{const b=document.createElement('button');b.dataset.src=v.src;b.style.backgroundImage='url('+v.src+')';b.dataset.cursor='Ver';
      b.innerHTML='<span></span>';b.firstChild.textContent=v.rot;b.addEventListener('click',e=>{e.stopPropagation();mostraVista(v);});m.appendChild(b);});
    mostraVista(vistasDe(p)[0]);
    ficha.classList.add('aberta');pararAutos();
  }
  function fecharFicha(){ficha.classList.remove('aberta');}
  function vizinha(d){if(!fichaAtual)return;const i=PECAS.indexOf(fichaAtual);abrirFicha(PECAS[(i+d+PECAS.length)%PECAS.length].id);}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-ficha]');if(!b)return;e.stopPropagation();abrirFicha(b.dataset.ficha);});
  $('.fechar',ficha).addEventListener('click',e=>{e.stopPropagation();fecharFicha();});
  $('#fiAnt').addEventListener('click',e=>{e.stopPropagation();vizinha(-1);});
  $('#fiProx').addEventListener('click',e=>{e.stopPropagation();vizinha(1);});
  $('#fiImg').addEventListener('click',e=>{e.stopPropagation();$('#cxImg').src=$('#fiImg').src;$('#cxTxt').textContent=fichaAtual.codigo+' · '+fichaAtual.nome;caixa.classList.add('aberta');});

  /* ---------------------------------------------------------- cursor */
  const cur=$('#cursor'),anel=$('#anel'),anelTxt=$('#anelTxt');
  let mx=innerWidth/2,my=innerHeight/2,ax=mx,ay=my;
  addEventListener('mousemove',e=>{
    document.body.classList.add('tem-mouse');mx=e.clientX;my=e.clientY;
    cur.style.transform='translate('+mx+'px,'+my+'px)';
    const alvo=e.target.closest('[data-cursor],a,button,.amplia,.comp');
    anel.classList.toggle('sobre',!!alvo);anelTxt.textContent=alvo?(alvo.dataset.cursor||(alvo.classList.contains('comp')?'Arrastar':'Ir')):'';
  },{passive:true});
  (function segue(){ax+=(mx-ax)*.2;ay+=(my-ay)*.2;anel.style.transform='translate('+ax+'px,'+ay+'px)';requestAnimationFrame(segue);})();
  addEventListener('mousedown',()=>document.body.classList.add('clicou'));
  addEventListener('mouseup',()=>document.body.classList.remove('clicou'));
  addEventListener('touchstart',()=>document.body.classList.remove('tem-mouse'),{passive:true});
  $('#verAssim').addEventListener('click',()=>document.body.classList.add('forcar'));

  /* ---------------------------------------------------------- 02 KV: os quatro códigos com marcador no KV */
  (function(){
    const q=$('#kvQuadro'),bs=$$('#kvCodigos button');
    const mk=document.createElement('i');mk.className='mk-k';q.appendChild(mk);
    function mostra(b){bs.forEach(x=>x.classList.toggle('on',x===b));mk.style.left=b.dataset.x+'%';mk.style.top=b.dataset.y+'%';mk.textContent=b.querySelector('b').textContent;
      mk.classList.remove('pulsa');void mk.offsetWidth;mk.classList.add('pulsa');}
    bs.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();mostra(b);}));
    mostra(bs[0]);aoEntrar['s-kv']=()=>mostra(bs[0]);
    roteiro('s-kv',{itens:()=>bs});
  })();

  /* ---------------------------------------------------------- 03 método: quatro passos */
  (function(){
    const bs=$$('#passosM button'),img=$('#metImg'),leg=$('#metLeg');
    const LEG=['Conceito aprovado no ChatGPT · M01 Cenografia de vitrine','Modelo 3D casado com o conceito pela silhueta','Arte planificada do painel, na faca de corte','Render final com HDR de loja'];
    function mostra(k){bs.forEach((b,j)=>b.classList.toggle('on',j===k));img.src=bs[k].querySelector('i').style.backgroundImage.slice(5,-2);leg.textContent=LEG[k];
      img.classList.remove('troca');void img.offsetWidth;img.classList.add('troca');}
    bs.forEach((b,k)=>b.addEventListener('click',e=>{e.stopPropagation();mostra(k);}));
    aoEntrar['s-met']=()=>mostra(0);
    roteiro('s-met',{itens:()=>bs,texto:k=>bs[k].textContent});
  })();

  /* ---------------------------------------------------------- 05 vitrine: pontos de construção sobre o render */
  (function(){
    const p=porId.m01;if(!p)return;
    $('#heroiMed').textContent=p.medidas+' · '+p.materiais;
    const box=$('#pontosH'),nota=$('#notaH');
    const bs=(p.pontos||[]).map((pt,k)=>{
      const b=document.createElement('button');b.className='pt-h';b.style.left=pt.x+'%';b.style.top=pt.y+'%';b.dataset.cursor='Ver';
      b.innerHTML='<i>'+(k+1)+'</i>';b.addEventListener('click',e=>{e.stopPropagation();mostra(k);});box.appendChild(b);return b;});
    function mostra(k){bs.forEach((b,j)=>b.classList.toggle('on',j===k));const pt=p.pontos[k];
      $('b',nota).textContent=dd(k+1)+' · '+pt.t;$('span',nota).textContent=pt.d;nota.classList.remove('troca');void nota.offsetWidth;nota.classList.add('troca');}
    if(bs.length){mostra(0);aoEntrar['s-heroi']=()=>mostra(0);roteiro('s-heroi',{itens:()=>bs,texto:k=>p.pontos[k].d});}
  })();

  /* ---------------------------------------------------------- 06 DTC: uma aba por peça */
  (function(){
    const box=$('#abasD'),ps=DTC.filter(p=>p.id!=='m01');
    const bs=ps.map(p=>{const b=document.createElement('button');b.dataset.cursor='Ver';b.innerHTML='<b></b><span></span>';
      b.querySelector('b').textContent=p.codigo;b.querySelector('span').textContent=p.nome;b.addEventListener('click',e=>{e.stopPropagation();mostra(p);});box.appendChild(b);return b;});
    function mostra(p){bs.forEach((b,j)=>b.classList.toggle('on',ps[j]===p));
      $('#dtcImg').src=p.v1;$('#dtcCod').textContent=p.codigo+' · '+p.canal;$('#dtcNome').textContent=p.nome;$('#dtcFun').textContent=p.funcao;
      $('#dtcMed').textContent=p.medidas;$('#dtcMat').textContent=p.materiais;
      $('#dtcConc img').src=p.conceito;$('#dtcConc').dataset.amplia=p.conceito;$('#dtcConc').dataset.legenda=p.codigo+' · conceito aprovado no ChatGPT';
      $('#dtcFicha').dataset.ficha=p.id;
      const v=$('.vista-d');v.classList.remove('troca');void v.offsetWidth;v.classList.add('troca');}
    if(ps.length){mostra(ps[0]);aoEntrar['s-dtc']=()=>mostra(ps[0]);roteiro('s-dtc',{itens:()=>bs,texto:k=>ps[k].funcao,extra:1500});}
  })();

  /* ---------------------------------------------------------- 07 B2B: lista à esquerda, render à direita */
  (function(){
    const box=$('#listaB');
    const bs=B2B.map(p=>{const b=document.createElement('button');b.dataset.cursor='Ver';b.innerHTML='<b></b><span><strong></strong><em></em></span>';
      b.querySelector('b').textContent=p.codigo;b.querySelector('strong').textContent=p.nome;b.querySelector('em').textContent=p.canal.replace('B2B ','')+' · '+p.funcao;
      b.addEventListener('click',e=>{e.stopPropagation();mostra(p);});box.appendChild(b);return b;});
    function mostra(p){bs.forEach((b,j)=>b.classList.toggle('on',B2B[j]===p));
      $('#b2bImg').src=p.v1;$('#b2bCod').textContent=p.codigo+' · '+p.nome;$('#b2bMed').textContent=p.medidas+' · '+p.materiais;
      const v=$('.vista-b');v.classList.remove('troca');void v.offsetWidth;v.classList.add('troca');}
    if(B2B.length){mostra(B2B[0]);aoEntrar['s-b2b']=()=>mostra(B2B[0]);roteiro('s-b2b',{itens:()=>bs,texto:k=>B2B[k].funcao,extra:1500});}
  })();

  /* ---------------------------------------------------------- 08 de/para: conceito x 3D com a linha arrastável */
  (function(){
    const comp=$('#comp'),b=$('#dpB'),corte=$('#dpCorte'),box=$('#botoesDp');
    let pos=50;
    function poe(x){pos=Math.max(0,Math.min(100,x));b.style.clipPath='inset(0 0 0 '+pos+'%)';corte.style.left=pos+'%';}
    function deEvento(e){const r=comp.getBoundingClientRect();poe((e.clientX-r.left)/r.width*100);}
    let arrastando=false;
    comp.addEventListener('pointerdown',e=>{arrastando=true;comp.setPointerCapture(e.pointerId);deEvento(e);});
    comp.addEventListener('pointermove',e=>{if(arrastando)deEvento(e);});
    comp.addEventListener('pointerup',()=>{arrastando=false;});
    const bs=PECAS.map(p=>{const bt=document.createElement('button');bt.dataset.cursor='Ver';bt.innerHTML='<b></b><span></span>';
      bt.querySelector('b').textContent=p.codigo;bt.querySelector('span').textContent=p.nome;bt.addEventListener('click',e=>{e.stopPropagation();mostra(p);});box.appendChild(bt);return bt;});
    function mostra(p){bs.forEach((x,j)=>x.classList.toggle('on',PECAS[j]===p));
      $('#dpConc').src=p.conceito;$('#dpRender').src=p.dp||p.v1;$('#dpIou').textContent=p.iou?virgula(p.iou.toFixed(2)):'';poe(50);}
    if(PECAS.length){mostra(PECAS[0]);aoEntrar['s-dp']=()=>mostra(PECAS[0]);roteiro('s-dp',{itens:()=>bs,ms:()=>6000});}
  })();

  /* ---------------------------------------------------------- 09 artes planificadas por peça */
  (function(){
    const box=$('#botoesA'),g=$('#gradeA'),ps=PECAS.filter(p=>(p.artes||[]).length);
    const bs=ps.map(p=>{const b=document.createElement('button');b.dataset.cursor='Ver';b.textContent=p.codigo;b.title=p.nome;
      b.addEventListener('click',e=>{e.stopPropagation();mostra(p);});box.appendChild(b);return b;});
    function mostra(p){bs.forEach((b,j)=>b.classList.toggle('on',ps[j]===p));g.innerHTML='';
      const h=document.createElement('h3');h.textContent=p.codigo+' · '+p.nome;g.appendChild(h);
      const linha=document.createElement('div');linha.className='linha-a';g.appendChild(linha);
      p.artes.slice(0,6).forEach(a=>{const f=document.createElement('figure');f.className='amplia';f.dataset.amplia=a.src;f.dataset.legenda=p.codigo+' · '+a.face+' · '+a.medida;
        f.innerHTML='<div><img alt=""></div><figcaption><b></b><span></span></figcaption>';f.querySelector('img').src=a.src;
        f.querySelector('b').textContent=a.face;f.querySelector('span').textContent=a.medida;linha.appendChild(f);});
      g.classList.remove('troca');void g.offsetWidth;g.classList.add('troca');}
    if(ps.length){mostra(ps[0]);aoEntrar['s-art']=()=>mostra(ps[0]);roteiro('s-art',{itens:()=>bs,ms:()=>5000});}
  })();

  /* ---------------------------------------------------------- temporizador
     Os botões de cada tela abrem sozinhos, um de cada vez, com tempo para ler.
     O primeiro clique da pessoa dentro da tela para o temporizador até ela sair e voltar. */
  function roteiro(cls,cfg){(autos[cls]=autos[cls]||[]).push(cfg);}
  // PDF: tela com botões vira uma página por botão (fonte/gerar-pdf.mjs chama estas duas)
  const SO_UMA_PAGINA=[];
  const cfgPdf=()=>{const t=$('.tela.ativa');return SO_UMA_PAGINA.includes(t.classList[1])?null:[t,(autos[t.classList[1]]||[])[0]];};
  window.__pdfEstados=()=>{const r=cfgPdf();if(!r||!r[1])return 0;const n=r[1].itens(r[0]).length;return n>1?n:0;};
  window.__pdfEstado=k=>{const [t,c]=cfgPdf();c.itens(t)[k].click();};
  const leitura=txt=>Math.max(4500,Math.min(12000,3000+String(txt||'').replace(/\s+/g,' ').trim().length*45));
  function pararAutos(){autoAtivos.forEach(clearTimeout);autoAtivos=[];$$('.relogio-auto').forEach(r=>r.remove());}
  function iniciarAutos(t){
    if(modoPdf)return;
    (autos[t.classList[1]]||[]).forEach(cfg=>{
      const itens=cfg.itens(t),n=itens.length;if(!n)return;
      const ms=k=>cfg.ms?cfg.ms(k):leitura(cfg.texto?cfg.texto(k):itens[k].textContent)+(cfg.extra||0);
      let i=Math.max(0,itens.findIndex(x=>x.matches('.on')));
      function relogio(k,dur){
        const alvo=itens[k];
        $$('.relogio-auto',t).forEach(r=>r.remove());
        if(getComputedStyle(alvo).position==='static')alvo.style.position='relative';
        const r=document.createElement('i');r.className='relogio-auto';alvo.appendChild(r);
        r.style.transitionDuration=dur+'ms';void r.offsetWidth;r.classList.add('corre');
      }
      function passo(){i=(i+1)%n;itens[i].click();const d=ms(i);relogio(i,d);autoAtivos.push(setTimeout(passo,d));}
      const d=ms(i);relogio(i,d);autoAtivos.push(setTimeout(passo,d));
    });
  }
  stage.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.target.closest('.tela.ativa'))pararAutos();},true);

  /* ---------------------------------------------------------- início */
  const h=parseInt(location.hash.slice(1),10);
  const n0=isNaN(h)?0:Math.max(0,Math.min(total-1,h-1));
  telas.forEach(t=>t.classList.remove('ativa'));
  atual=n0===0?1:0;aplicar(n0);
  telas.forEach((t,i)=>{if(i!==n0)t.classList.remove('ativa');});
})();
