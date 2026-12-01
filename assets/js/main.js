/* Ceres Pharma · script do site (todas as páginas)
   Menu do celular, cabeçalho ao rolar, botão flutuante, efeitos de rolagem,
   ondinha do menu por seção e mapa sob demanda. Sem bibliotecas. */
(function () {
  "use strict";

  /* Número de pedidos em um só lugar: troque aqui se a Camilla indicar outro. */
  var WHATSAPP = "5511970831089";
  var MENSAGEM = "Olá! Gostaria de enviar minha receita para orçamento.";

  document.querySelectorAll("[data-whatsapp]").forEach(function (link) {
    var comTexto = link.href.indexOf("text=") !== -1;
    link.href = "https://wa.me/" + WHATSAPP + (comTexto ? "?text=" + encodeURIComponent(MENSAGEM) : "");
  });

  /* Menu do celular */
  var botao = document.querySelector("[data-menu-botao]");
  var menu = document.getElementById("menu");

  function fecharMenu() {
    menu.classList.remove("aberto");
    botao.setAttribute("aria-expanded", "false");
    botao.querySelector(".sr").textContent = "Abrir menu";
  }

  if (botao && menu) {
    botao.addEventListener("click", function () {
      var abrir = botao.getAttribute("aria-expanded") !== "true";
      menu.classList.toggle("aberto", abrir);
      botao.setAttribute("aria-expanded", String(abrir));
      botao.querySelector(".sr").textContent = abrir ? "Fechar menu" : "Abrir menu";
    });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", fecharMenu); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("aberto")) { fecharMenu(); botao.focus(); }
    });
  }

  /* ---------- Movimento ---------- */
  var reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raiz = document.documentElement;
  var mov = !reduzir && "IntersectionObserver" in window;
  if (!mov) raiz.classList.remove("mov");

  var ondas = [];          /* ondinhas presas à rolagem: { el, atual, alvo } */
  var hospedesOnda = [];   /* todo elemento que desenha uma ondinha (recebe --onda-x e --onda-amp) */
  var pendentes = new Set(); /* elementos que ainda não entraram em cena */
  var barra = null;
  var revelarAcima = function () {}; /* trocada por uma versão real quando há movimento */
  var topo = document.querySelector("[data-topo]");
  var flutuante = document.querySelector("[data-flutuante]");
  var hero = document.querySelector(".hero");

  /* Quebra um título em palavras, sem perder <em> e links */
  function dividirPalavras(el) {
    var n = 0;
    (function andar(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (filho) {
        if (filho.nodeType === 1) { andar(filho); return; }
        if (filho.nodeType !== 3 || !filho.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        filho.textContent.split(/(\s+)/).forEach(function (t) {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(" ")); return; }
          var caixa = document.createElement("span"), dentro = document.createElement("span");
          caixa.className = "palavra"; dentro.textContent = t; dentro.style.setProperty("--i", n++);
          caixa.appendChild(dentro); frag.appendChild(caixa);
        });
        filho.replaceWith(frag);
      });
    })(el);
  }

  /* Estrelas acendem uma a uma */
  function dividirEstrelas(el) {
    var texto = el.textContent.trim();
    el.textContent = "";
    texto.split("").forEach(function (c, j) {
      var s = document.createElement("span"); s.className = "estrela"; s.textContent = c; s.style.setProperty("--j", j);
      el.appendChild(s);
    });
  }

  /* Conta de 0,0 até a nota (só anima o número que já está escrito na página) */
  function contar(el) {
    var no = el.firstChild;
    if (!no || no.nodeType !== 3) return;
    var m = no.textContent.match(/(\d+),(\d)/);
    if (!m) return;
    var alvo = parseInt(m[1] + m[2], 10), inicio = null, original = no.textContent;
    function passo(t) {
      if (!inicio) inicio = t;
      var k = Math.min((t - inicio) / 1400, 1), e = 1 - Math.pow(1 - k, 4);
      var v = Math.round(alvo * e);
      no.textContent = original.replace(m[0], Math.floor(v / 10) + "," + (v % 10));
      if (k < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  }

  function marcar(seletor, tipo, atraso) {
    document.querySelectorAll(seletor).forEach(function (el) {
      if (el.hasAttribute("data-mov")) return;
      el.setAttribute("data-mov", tipo);
      if (atraso) el.style.setProperty("--atraso", atraso + "ms");
    });
  }

  if (mov) {
    /* Barra de leitura */
    if (topo) { barra = document.createElement("span"); barra.className = "topo__progresso"; barra.setAttribute("aria-hidden", "true"); topo.appendChild(barra); }

    /* Primeira tela: sequência de abertura */
    marcar(".hero .selo-topo", "sobe", 0);
    marcar(".hero .onda", "onda", 200);
    marcar(".hero h1", "palavras", 300);
    marcar(".hero__sub", "sobe", 750);
    marcar(".hero__acoes", "sobe", 900);
    marcar(".hero__provas li", "sobe", 1050);
    marcar(".hero__escudo", "escudo", 250);
    marcar(".hero__imagem img", "foto", 500);

    /* Demais seções: cada uma com seu jeito */
    /* Ondinhas fora da primeira tela: o desenho acompanha a rolagem (ver desenharOndas) */
    document.querySelectorAll("main .sobretitulo, .rodape .onda, .artigo__corpo h2").forEach(function (el) {
      if (hero && hero.contains(el)) return;
      el.classList.add("onda-rolagem"); ondas.push({ el: el, atual: 0, alvo: 0 });
    });
    hospedesOnda = Array.prototype.slice.call(document.querySelectorAll(".sobretitulo, .onda, .artigo__corpo h2"));
    marcar("main section:not(#contato) h2:not(.sr), .artigo h2, .pagina-topo h1", "palavras", 150);
    marcar(".secao__cabeca > p:not(.sobretitulo), .destaque, .pagina-topo__sub, .pagina-topo .post__data, .trilha", "sobe", 350);
    marcar(".faixa__linha > span:not(.faixa__ponto)", "sobe");
    marcar(".faixa__ponto", "giro");
    marcar(".passo", "passo");
    marcar(".area--destaque", "cortina");
    marcar(".area", "direita", 250);
    marcar(".qualidade__imagem", "circulo");
    marcar(".checklist li", "check", 200);
    marcar(".citacao", "varre");
    marcar(".avaliacao", "tomba");
    marcar(".duvida", "lado");
    marcar(".post-destaque", "post");
    marcar(".profissionais__caixa", "prof");
    marcar(".artigo__capa", "cortina");
    marcar(".centro, .qualidade__texto > .link-seta, .artigo__cta, .voltar", "sobe", 200);

    /* Quem entra junto entra em cascata: índice entre irmãos do mesmo tipo */
    document.querySelectorAll("[data-mov]").forEach(function (el) {
      var i = 0, irmao = el.previousElementSibling, tipo = el.getAttribute("data-mov");
      while (irmao) { if (irmao.getAttribute("data-mov") === tipo) i++; irmao = irmao.previousElementSibling; }
      el.style.setProperty("--i", i);
      if (tipo === "palavras") dividirPalavras(el);
      el.addEventListener("transitionend", function fim(e) {
        if (e.target !== el) return;
        el.classList.add("assentado"); el.removeEventListener("transitionend", fim);
      });
    });
    document.querySelectorAll(".estrelas").forEach(dividirEstrelas);
    /* Na faixa, pontos e textos se alternam: ordem única para a cascata */
    document.querySelectorAll(".faixa__linha > *").forEach(function (el, i) { el.style.setProperty("--i", i); el.style.setProperty("--atraso", "-60ms"); });

    /* Primeira tela: já entra "em cena"; a abertura é feita por animação CSS,
       que sempre roda do zero a cada carregamento */
    if (hero) hero.querySelectorAll("[data-mov]").forEach(function (el) { el.classList.add("em-cena"); });

    raiz.classList.add("mov", "mov-pronto");

    function entrar(el) {
      el.classList.add("em-cena");
      if (el.matches(".nota-grande") || el.querySelector(".nota")) contar(el.matches(".nota-grande") ? el.querySelector("strong") : el.querySelector(".nota"));
    }

    /* Quem começa recortado (cortina, círculo, varredura) não "aparece" para o
       navegador; por isso observamos o elemento de fora e acionamos o de dentro */
    var recortados = { cortina: 1, circulo: 1, varre: 1, onda: 1 };
    var alvos = new Map();
    var cena = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        (alvos.get(en.target) || []).forEach(entrar);
        cena.unobserve(en.target); pendentes.delete(en.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });

    document.querySelectorAll("[data-mov]").forEach(function (el) {
      if (hero && hero.contains(el)) return;
      var alvo = recortados[el.getAttribute("data-mov")] && el.matches(".area--destaque, .qualidade__imagem, .citacao, .mapa, .artigo__capa, .onda") ? el.parentElement : el;
      if (!alvos.has(alvo)) { alvos.set(alvo, []); cena.observe(alvo); pendentes.add(alvo); }
      alvos.get(alvo).push(el);
    });

    /* A nota da primeira tela conta junto com a abertura */
    if (hero) {
      var notaHero = hero.querySelector(".nota");
      if (notaHero) setTimeout(function () { contar(notaHero); }, 1150);
    }

    /* O que ficou acima da tela sem ter sido visto (F5 no meio da página, link com #,
       pulo pela barra de rolagem) aparece pronto, sem animar. Conferido a cada rolagem. */
    revelarAcima = function () {
      if (!pendentes.size) return;
      pendentes.forEach(function (alvo) {
        if (alvo.getBoundingClientRect().bottom >= 0) return;
        alvos.get(alvo).forEach(function (el) { el.classList.add("em-cena", "assentado"); });
        cena.unobserve(alvo); pendentes.delete(alvo);
      });
    };
  }

  /* Efeitos presos à rolagem: profundidade na primeira tela, foto do escudo,
     símbolo dos profissionais, capa do artigo e a seção escura que se abre */
  var heroTexto = document.querySelector(".hero__texto");
  var heroFoto = document.querySelector(".hero__imagem img");
  var heroEscudo = document.querySelector(".hero__escudo");
  var fotoQualidade = document.querySelector(".qualidade__imagem img");
  var simbolo = document.querySelector(".profissionais__simbolo");
  var capaArtigo = document.querySelector(".artigo__capa img");
  var escuras = document.querySelectorAll(".secao--escura");
  var agendado = false;
  var ultimoY = window.scrollY, amplitude = 1, ondulando = false;

  /* Ondinhas: depois de desenhadas, deslizam com a rolagem (nos dois sentidos)
     e ficam um pouco mais altas quando a rolagem é rápida, voltando ao normal devagar */
  function ondular() {
    amplitude += (1 - amplitude) * 0.08;
    if (Math.abs(amplitude - 1) > 0.004) requestAnimationFrame(ondular);
    else { amplitude = 1; ondulando = false; }
    var a = amplitude.toFixed(3);
    hospedesOnda.forEach(function (el) { el.style.setProperty("--onda-amp", a); });
  }

  /* Desenho das ondinhas preso à rolagem, nos dois sentidos: começa quando ela
     entra por baixo da tela e só se completa quando chega a 70% do caminho até
     o topo. O valor mostrado persegue o alvo devagar, para o movimento ficar macio. */
  var desenhando = false;
  function alvosOndas(vh, y, maxY) {
    ondas.forEach(function (o) {
      var topoEl = o.el.getBoundingClientRect().top;
      var inicio = vh, fim = Math.max(vh * 0.3, topoEl + (y - maxY)); /* no fim da página, completa onde der */
      o.alvo = Math.min(Math.max((inicio - topoEl) / Math.max(inicio - fim, 1), 0), 1);
    });
    if (!desenhando) { desenhando = true; requestAnimationFrame(desenharOndas); }
  }
  function desenharOndas() {
    var mexeu = false;
    ondas.forEach(function (o) {
      var dif = o.alvo - o.atual;
      if (Math.abs(dif) > 0.001) { o.atual += dif * 0.07; mexeu = true; } else o.atual = o.alvo;
      o.el.style.setProperty("--desenho", o.atual.toFixed(4));
    });
    if (mexeu) requestAnimationFrame(desenharOndas); else desenhando = false;
  }

  function progresso(el, vh) {
    var r = el.getBoundingClientRect();
    return Math.min(Math.max((vh - r.top) / (vh + r.height), 0), 1);
  }

  function aoRolar() {
    agendado = false;
    /* 1) Leituras (todas antes de qualquer escrita, para o navegador não recalcular a página várias vezes) */
    var y = window.scrollY, vh = window.innerHeight;
    var alturaHero = hero ? hero.offsetHeight : 0;
    var maxY = document.documentElement.scrollHeight - vh;
    if (mov) {
      revelarAcima();
      alvosOndas(vh, y, maxY);
      var pQual = fotoQualidade ? progresso(fotoQualidade, vh) : 0;
      var pSimb = simbolo ? progresso(simbolo, vh) : 0;
      var pCapa = capaArtigo ? progresso(capaArtigo, vh) : 0;
      var topoEscuras = Array.prototype.map.call(escuras, function (sec) { return sec.getBoundingClientRect().top; });
    }

    /* 2) Escritas */
    if (topo) topo.classList.toggle("rolou", y > 8);
    if (flutuante) flutuante.classList.toggle("visivel", y > (hero ? alturaHero * 0.7 : 400));
    if (!mov) return;

    var ondaX = (y * -0.09).toFixed(2) + "px";
    hospedesOnda.forEach(function (el) { el.style.setProperty("--onda-x", ondaX); });
    var vel = Math.min(Math.abs(y - ultimoY), 80);
    ultimoY = y;
    amplitude = Math.max(amplitude, 1 + vel / 80 * 0.55);
    if (!ondulando) { ondulando = true; requestAnimationFrame(ondular); }

    if (barra) barra.style.transform = "scaleX(" + (maxY > 0 ? Math.min(y / maxY, 1) : 0).toFixed(4) + ")";

    if (hero && y < alturaHero) {
      if (heroTexto) { heroTexto.style.transform = "translateY(" + (y * 0.18).toFixed(1) + "px)"; heroTexto.style.opacity = (1 - (y / alturaHero) * 0.9).toFixed(3); }
      if (heroFoto) heroFoto.style.transform = "translateY(" + (y * 0.1).toFixed(1) + "px)";
      if (heroEscudo) heroEscudo.style.transform = "translateY(" + (y * 0.22).toFixed(1) + "px)";
    }
    if (fotoQualidade) fotoQualidade.style.transform = "translateY(" + ((0.5 - pQual) * 70).toFixed(1) + "px) rotate(" + ((0.5 - pQual) * 6).toFixed(2) + "deg)";
    if (simbolo) simbolo.style.transform = "rotate(" + ((pSimb - 0.5) * 24).toFixed(2) + "deg)";
    if (capaArtigo) capaArtigo.style.transform = "translateY(" + ((pCapa - 0.5) * 60).toFixed(1) + "px)";
    Array.prototype.forEach.call(escuras, function (sec, k) {
      var q = Math.min(Math.max((vh - topoEscuras[k]) / (vh * 0.75), 0), 1);
      var e = 1 - Math.pow(1 - q, 2);
      sec.style.clipPath = q >= 1 ? "" : "inset(0 " + ((1 - e) * 5).toFixed(2) + "vw round " + ((1 - e) * 48).toFixed(1) + "px)";
    });
  }
  function agendar() {
    if (!agendado) { agendado = true; window.requestAnimationFrame(aoRolar); }
  }
  window.addEventListener("scroll", agendar, { passive: true });
  window.addEventListener("resize", agendar);
  /* Quando o navegador devolve a posição da página depois do F5, recalcula tudo */
  window.addEventListener("load", agendar);
  window.addEventListener("pageshow", agendar);
  aoRolar();

  /* Menu: a ondinha acompanha a seção que está na tela (só na página inicial) */
  var linksSecao = Array.prototype.filter.call(document.querySelectorAll(".menu a[href^='#']"), function (a) {
    return document.getElementById(a.getAttribute("href").slice(1));
  });
  if (linksSecao.length && "IntersectionObserver" in window) {
    var espiao = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        linksSecao.forEach(function (a) { a.classList.toggle("ativo", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (sec) { espiao.observe(sec); });
    if (hero) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) linksSecao.forEach(function (a) { a.classList.remove("ativo"); });
      }, { rootMargin: "-45% 0px -50% 0px" }).observe(hero);
    }
  }

  /* Mapa: só carrega o Google Maps quando a pessoa pede */
  var capaMapa = document.querySelector("[data-mapa]");
  if (capaMapa) {
    capaMapa.addEventListener("click", function () {
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.google.com/maps?q=" + encodeURIComponent("Alameda Itu, 1088 - Jardim Paulista, São Paulo - SP, 01421-002") + "&output=embed";
      iframe.title = "Mapa da Ceres Pharma na Alameda Itu, 1088";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      capaMapa.replaceWith(iframe);
    });
  }

  /* Ano do rodapé */
  var ano = document.querySelector("[data-ano]");
  if (ano) ano.textContent = new Date().getFullYear();
})();
