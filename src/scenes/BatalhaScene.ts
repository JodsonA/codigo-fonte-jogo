import Phaser from 'phaser';
import { Batalha, TEMPO_LIMITE } from '../core/batalha';
import { CAPITULOS, buscarFase, fasesDoCapitulo, type Fase } from '../core/fases';
import { DEVOLUCAO_DERROTA, jogo } from '../core/jogo';
import { Heroi } from '../core/herois';
import type { HeroiBatalha, InimigoBatalha } from '../core/tipos';
import { ALTURA, Barra, Botao, COR, LARGURA, TXT, modal, texto, titulo } from './ui';
import { sprite } from './BootScene';

/** Contorno escuro para textos que ficam sobre o campo verde. */
const CONTORNO = { stroke: '#10240c', strokeThickness: 4 };

/** Tempo que o projétil leva para chegar no alvo (ms). */
const VOO = 170;

interface VisaoHeroi {
  unidade: HeroiBatalha;
  /** Fica parado na posição base. */
  corpo: Phaser.GameObjects.Container;
  /** Filho de corpo: é ele que avança, recua e tomba. */
  ator: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
  caido: boolean;
  vida: Barra;
  vidaTxt: Phaser.GameObjects.Text;
  energia: Barra;
  botao: Botao;
}

interface VisaoInimigo {
  unidade: InimigoBatalha;
  corpo: Phaser.GameObjects.Container;
  ator: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
  vida: Barra;
  marca: Phaser.GameObjects.Text;
  morto: boolean;
}

export class BatalhaScene extends Phaser.Scene {
  private fase!: Fase;
  private batalha!: Batalha;
  private herois: VisaoHeroi[] = [];
  private inimigos: VisaoInimigo[] = [];
  private cabecalho!: Phaser.GameObjects.Text;
  private escudo!: Phaser.GameObjects.Text;
  private velocidade = 1;
  private terminou = false;
  private relogio!: Phaser.GameObjects.Text;

  constructor() { super('Batalha'); }

  init(data: { faseId: string }) {
    this.fase = buscarFase(data.faseId);
    this.herois = [];
    this.inimigos = [];
    this.terminou = false;
  }

  create() {
    this.add.image(0, 0, 'fundo-campo').setOrigin(0).setDisplaySize(LARGURA, ALTURA);
    this.add.rectangle(0, 0, LARGURA, 66, 0x0b0820, 0.6).setOrigin(0);
    this.criarTexturas();

    this.batalha = new Batalha(this.fase, jogo.equipe);

    this.cabecalho = texto(this, 20, 14, '', 20, TXT.normal, { fontStyle: 'bold' });
    texto(this, 20, 42, this.fase.descricao, 13, TXT.suave);
    this.escudo = texto(this, 40, 494, '', 15, TXT.destaque, { fontStyle: 'bold', ...CONTORNO });

    const vel = new Botao(this, LARGURA - 210, 32, 140, 38, 'Velocidade 1x', () => {
      this.velocidade = this.velocidade === 1 ? 2 : 1;
      vel.setRotulo(`Velocidade ${this.velocidade}x`);
    }, COR.cinzaBotao, 14);
    new Botao(this, LARGURA - 70, 32, 110, 38, 'Fugir', () => {
      jogo.devolverEnergia(DEVOLUCAO_DERROTA);
      this.scene.start('Mapa');
    }, COR.perigo, 14);
    this.relogio = texto(this, LARGURA - 300, 24, '', 15, TXT.normal, { fontStyle: 'bold' }).setOrigin(1, 0);

    const n = this.batalha.herois.length;
    this.batalha.herois.forEach((u, i) => (n <= 2 ? this.criarHeroi(u, 120, 170 + i * 150) : this.criarHeroiCompacto(u, 74, 120 + i * 104)));
    this.processarEventos();
  }

  private criarHeroi(u: HeroiBatalha, x: number, y: number) {
    const { corpo, ator, img } = this.montarHeroi(u, x - 14, y - 4, 130);
    titulo(this, x + 50, y - 40, `${u.heroi.nomeCurto} · nv ${u.heroi.nivel}`, 15);
    const vida = new Barra(this, x + 50, y - 8, 190, 12, COR.ok);
    const vidaTxt = texto(this, x + 245, y - 16, '', 12, TXT.normal, CONTORNO);
    const energia = new Barra(this, x + 50, y + 12, 190, 7, COR.ouro);
    const h = u.heroi;
    const botao = new Botao(
      this, x + 145, y + 46, 190, 32,
      h.habilidadeDesbloqueada ? h.habilidade.nome : `${h.habilidade.nome} (nível ${Heroi.NIVEL_HABILIDADE})`,
      () => this.batalha.usarHabilidade(u) && this.processarEventos(), COR.ouro, 13,
    );
    this.herois.push({ unidade: u, corpo, ator, img, caido: false, vida, vidaTxt, energia, botao });
  }

  /** Sombra no chão + sprite que respira, dentro de um "ator" que pode se mover. */
  private montarHeroi(u: HeroiBatalha, x: number, y: number, altura: number) {
    const corpo = this.add.container(x, y);
    const sombra = this.add.ellipse(0, altura * 0.46, altura * 0.62, altura * 0.14, 0x10240c, 0.35);
    const ator = this.add.container(0, 0);
    const img = sprite(this, 0, 0, `heroi-${u.heroi.id}`, altura);
    ator.add(img);
    corpo.add([sombra, ator]);
    this.tweens.add({ targets: img, scaleY: img.scaleY * 1.03, duration: 800 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // Pequeno pulo de prontidão, fora de sincronia entre os heróis.
    this.tweens.add({ targets: ator, y: -5, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: Math.random() * 600 });
    return { corpo, ator, img };
  }

  /** Layout para equipes de 3 ou 4 heróis. */
  private criarHeroiCompacto(u: HeroiBatalha, x: number, y: number) {
    const { corpo, ator, img } = this.montarHeroi(u, x, y, 96);
    titulo(this, x + 48, y - 36, `${u.heroi.nomeCurto} · nv ${u.heroi.nivel}`, 14);
    const vida = new Barra(this, x + 48, y - 10, 170, 11, COR.ok);
    const vidaTxt = texto(this, x + 222, y - 17, '', 11, TXT.normal, CONTORNO);
    const energia = new Barra(this, x + 48, y + 6, 170, 6, COR.ouro);
    const h = u.heroi;
    const botao = new Botao(
      this, x + 133, y + 32, 170, 28,
      h.habilidadeDesbloqueada ? h.habilidade.nome : `${h.habilidade.nome} (nv ${Heroi.NIVEL_HABILIDADE})`,
      () => this.batalha.usarHabilidade(u) && this.processarEventos(), COR.ouro, 12,
    );
    this.herois.push({ unidade: u, corpo, ator, img, caido: false, vida, vidaTxt, energia, botao });
  }

  private criarInimigos() {
    for (const v of this.inimigos) v.corpo.destroy();
    this.inimigos = [];
    const lista = this.batalha.inimigos;
    const ys = lista.length === 1 ? [270] : lista.length === 2 ? [200, 340] : [140, 265, 390];
    lista.forEach((u, i) => {
      const tam = u.subchefe ? 200 : u.chefe ? 230 : 90;
      const x = u.chefe ? 740 : 700 + (i % 2) * 90;
      const y = ys[i] ?? 270;
      const corpo = this.add.container(x + 300, y);
      const sombra = this.add.ellipse(0, tam * 0.44, tam * 0.75, tam * 0.16, 0x10240c, 0.35);
      const ator = this.add.container(0, 0);
      const forma = sprite(this, 0, 0, `inimigo-${u.nome}`, tam).setFlipX(u.nome === 'Loop Infinito');
      ator.add(forma);
      const nome = titulo(this, 0, -tam / 2 - 12, u.nome, 13).setOrigin(0.5);
      const vida = new Barra(this, -45, tam / 2 + 8, 90, 8, COR.perigo);
      const marca = texto(this, 0, tam / 2 + 22, '', 11, TXT.ouro, CONTORNO).setOrigin(0.5);
      corpo.add([sombra, ator, nome, ...vida.objetos(), marca]);
      this.tweens.add({ targets: corpo, x, duration: 450, ease: 'Back.Out', delay: i * 90 });
      this.tweens.add({ targets: forma, scaleY: forma.scaleY * 0.94, duration: 600 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.inimigos.push({ unidade: u, corpo, ator, img: forma, vida, marca, morto: false });
    });
  }

  update(_t: number, dt: number) {
    this.batalha.atualizar(Math.min(dt, 100) * this.velocidade);
    const resta = Math.max(0, Math.ceil((TEMPO_LIMITE - this.batalha.tempo) / 1000));
    this.relogio.setText(`${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`).setColor(resta <= 20 ? TXT.perigo : TXT.normal);
    this.processarEventos();
    this.atualizarBarras();
    if (!this.terminou && this.batalha.estado !== 'lutando') {
      this.terminou = true;
      this.time.delayedCall(600, () => this.finalizar());
    }
  }

  private posicao(uid: number) {
    const h = this.herois.find((v) => v.unidade.uid === uid);
    if (h) return { obj: h.corpo, ator: h.ator, img: h.img, heroi: true };
    const i = this.inimigos.find((v) => v.unidade.uid === uid);
    if (i) return { obj: i.corpo, ator: i.ator, img: i.img, heroi: false };
    return undefined;
  }

  private processarEventos() {
    // Golpe em andamento: os danos que vêm logo depois de um ataque esperam o projétil chegar.
    let golpe: { origem: number; alvo: number; lancado: boolean } | undefined;
    let danoEmArea = 0;
    for (const ev of this.batalha.eventos.splice(0)) {
      if (ev.tipo !== 'dano' && ev.tipo !== 'ataque' && ev.tipo !== 'cura' && ev.tipo !== 'bloqueio') golpe = undefined;
      switch (ev.tipo) {
        case 'onda':
          this.criarInimigos();
          this.cabecalho.setText(`Fase ${this.fase.id} · ${this.fase.nome}   Onda ${ev.onda + 1}/${this.batalha.totalOndas}`);
          this.anuncio(this.batalha.inimigos.some((i) => i.subchefe) ? 'Subchefe!' : this.batalha.inimigos.some((i) => i.chefe) ? 'Chefão!' : `Onda ${ev.onda + 1}`);
          break;
        case 'ataque': {
          golpe = { origem: ev.origem, alvo: ev.alvo, lancado: false };
          const o = this.posicao(ev.origem);
          const a = this.posicao(ev.alvo);
          if (o && a) this.investida(o, a.obj.x - o.obj.x);
          break;
        }
        case 'dano': {
          const a = this.posicao(ev.alvo);
          if (!a) break;
          let atraso = 0;
          if (golpe) {
            atraso = VOO;
            if (!golpe.lancado) {
              golpe.lancado = true;
              this.projetil(golpe.origem, golpe.alvo);
            }
          } else if (a.heroi) {
            danoEmArea++;
          }
          const critico = !!ev.critico;
          const valor = ev.valor;
          this.time.delayedCall(atraso, () => {
            if (!a.obj.active) return;
            this.impacto(a, critico);
            const cor = a.heroi ? TXT.perigo : critico ? TXT.ouro : '#ffffff';
            this.numero(a.obj.x, a.obj.y - 15, `${critico ? 'Fraqueza! ' : ''}-${valor}`, cor, critico ? 24 : 19);
          });
          break;
        }
        case 'cura': {
          const a = this.posicao(ev.alvo);
          if (!a) break;
          this.numero(a.obj.x, a.obj.y - 15, `+${ev.valor}`, TXT.ok, 18);
          this.explosao(a.obj.x, a.obj.y, 0x7ee07e, 10, -1);
          break;
        }
        case 'bloqueio': {
          const a = this.posicao(ev.alvo);
          if (!a) break;
          this.numero(a.obj.x, a.obj.y - 15, 'Previsto pela Nota G!', TXT.destaque, 15);
          const anel = this.add.circle(a.obj.x, a.obj.y, 40).setStrokeStyle(4, 0x7fd6ff, 0.9).setDepth(400);
          this.tweens.add({ targets: anel, scale: 1.5, alpha: 0, duration: 380, onComplete: () => anel.destroy() });
          break;
        }
        case 'habilidade': {
          const a = this.posicao(ev.origem);
          if (a) {
            this.tweens.add({ targets: a.ator, scale: 1.25, duration: 160, yoyo: true, ease: 'Quad.Out' });
            for (let k = 0; k < 2; k++) {
              const anel = this.add.circle(a.obj.x, a.obj.y, 50).setStrokeStyle(6, 0xf5c542, 1).setDepth(400);
              this.tweens.add({ targets: anel, scale: 2.4, alpha: 0, duration: 520, delay: k * 140, ease: 'Quad.Out', onComplete: () => anel.destroy() });
            }
            this.explosao(a.obj.x, a.obj.y, 0xf5c542, 18);
          }
          this.anuncio(`${ev.nome}!`);
          this.cameras.main.flash(150, 255, 220, 120);
          this.cameras.main.zoomTo(1.05, 140, 'Quad.Out', true, (_c, p) => { if (p === 1) this.cameras.main.zoomTo(1, 260, 'Quad.InOut', true); });
          break;
        }
        case 'texto':
          this.anuncio(ev.msg);
          break;
      }
    }
    // Golpe em área de chefão: a tela inteira treme.
    if (danoEmArea > 1) this.cameras.main.shake(260, 0.012);
  }

  /** Texturas simples geradas na hora para faíscas e projéteis. */
  private criarTexturas() {
    if (this.textures.exists('faisca')) return;
    const g = this.make.graphics({}, false);
    g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
    g.generateTexture('faisca', 16, 16);
    g.clear();
    g.fillStyle(0xffffff, 1).fillTriangle(0, 6, 16, 0, 16, 12);
    g.generateTexture('estilhaco', 16, 12);
    g.destroy();
  }

  /** Quem ataca avança na direção do alvo e volta. */
  private investida(o: NonNullable<ReturnType<BatalhaScene['posicao']>>, distancia: number) {
    if (!o.obj.active) return;
    const dx = Phaser.Math.Clamp(distancia * 0.12, -70, 70) || (o.heroi ? 50 : -50);
    this.tweens.killTweensOf(o.ator);
    o.ator.setPosition(0, 0).setAngle(0);
    this.tweens.add({ targets: o.ator, x: dx * -0.15, angle: o.heroi ? -6 : 6, duration: 70, ease: 'Quad.Out' });
    this.tweens.add({
      targets: o.ator, x: dx, y: -12, angle: o.heroi ? 8 : -8, duration: 110, delay: 70, ease: 'Quad.In',
      onComplete: () => this.tweens.add({ targets: o.ator, x: 0, y: 0, angle: 0, duration: 220, ease: 'Back.Out' }),
    });
  }

  /** Esfera com rastro que voa de quem atacou até o alvo. */
  private projetil(origem: number, alvo: number) {
    const o = this.posicao(origem);
    const a = this.posicao(alvo);
    if (!o || !a) return;
    const h = this.herois.find((v) => v.unidade.uid === origem);
    const cor = h ? h.unidade.heroi.cor : 0xe05561;
    const x0 = o.obj.x + (o.heroi ? 40 : -40);
    const y0 = o.obj.y - 10;
    const bola = this.add.image(x0, y0, 'faisca').setTint(cor).setScale(1.1).setDepth(450);
    const brilho = this.add.image(x0, y0, 'faisca').setScale(0.55).setDepth(451);
    const rastro = this.add.particles(0, 0, 'faisca', {
      follow: bola, lifespan: 220, scale: { start: 0.7, end: 0 }, alpha: { start: 0.8, end: 0 }, tint: cor, frequency: 16, blendMode: 'ADD',
    }).setDepth(449);
    this.tweens.add({
      targets: [bola, brilho], x: a.obj.x, y: a.obj.y - 10, duration: VOO, ease: 'Quad.In',
      onComplete: () => {
        bola.destroy();
        brilho.destroy();
        rastro.stop();
        this.time.delayedCall(260, () => rastro.destroy());
      },
    });
  }

  /** Quem apanha pisca em branco, é empurrado para trás e solta faíscas. */
  private impacto(a: NonNullable<ReturnType<BatalhaScene['posicao']>>, critico: boolean) {
    a.img.setTintFill(0xffffff);
    this.time.delayedCall(70, () => {
      if (!a.img.active) return;
      if (a.heroi) {
        a.img.setTint(0xff8a8a);
        this.time.delayedCall(90, () => a.img.active && a.img.clearTint());
      } else {
        a.img.clearTint();
      }
    });
    const recuo = a.heroi ? -14 : 14;
    this.tweens.killTweensOf(a.ator);
    a.ator.setPosition(0, 0).setAngle(0);
    this.tweens.add({ targets: a.ator, x: recuo * (critico ? 1.8 : 1), angle: recuo * 0.4, duration: 60, yoyo: true, ease: 'Quad.Out' });
    this.explosao(a.obj.x - recuo, a.obj.y - 10, critico ? 0xf5c542 : 0xffffff, critico ? 16 : 8);
    if (critico) this.cameras.main.shake(140, 0.007);
  }

  /** Estouro de faíscas. direcao = -1 faz as partículas subirem (cura). */
  private explosao(x: number, y: number, cor: number, quantidade: number, direcao = 0) {
    const p = this.add.particles(x, y, direcao < 0 ? 'faisca' : 'estilhaco', {
      speed: direcao < 0 ? { min: 30, max: 80 } : { min: 120, max: 260 },
      angle: direcao < 0 ? { min: 240, max: 300 } : { min: 0, max: 360 },
      rotate: { min: 0, max: 360 },
      lifespan: direcao < 0 ? 700 : 320,
      scale: { start: direcao < 0 ? 0.6 : 0.9, end: 0 },
      tint: cor,
      blendMode: 'ADD',
      emitting: false,
    }).setDepth(460);
    p.explode(quantidade);
    this.time.delayedCall(800, () => p.destroy());
  }

  private atualizarBarras() {
    for (const v of this.herois) {
      const u = v.unidade;
      v.vida.set(u.hp / u.hpMax);
      v.vidaTxt.setText(`${u.hp}/${u.hpMax}`);
      v.energia.set(u.energia / 100);
      v.botao.setHabilitado(this.batalha.podeUsarHabilidade(u));
      if (u.hp <= 0 && !v.caido) {
        v.caido = true;
        this.tweens.killTweensOf(v.ator);
        this.tweens.add({ targets: v.ator, angle: -80, x: -10, y: 20, duration: 380, delay: VOO, ease: 'Bounce.Out' });
        this.tweens.add({ targets: v.corpo, alpha: 0.45, duration: 380, delay: VOO });
      }
    }
    for (const v of this.inimigos) {
      const u = v.unidade;
      v.vida.set(u.hp / u.hpMax);
      v.marca.setText(u.marcado > 0 ? `fraqueza revelada (${u.marcado})` : '');
      if (u.hp <= 0 && !v.morto) {
        v.morto = true;
        const corpo = v.corpo;
        this.time.delayedCall(VOO + 60, () => {
          if (!corpo.active) return;
          this.explosao(corpo.x, corpo.y, v.unidade.chefe || v.unidade.subchefe ? 0xf5c542 : 0xb6ff9e, v.unidade.chefe ? 40 : 18);
          if (v.unidade.chefe || v.unidade.subchefe) this.cameras.main.shake(300, 0.015);
          this.tweens.add({ targets: corpo, alpha: 0, scale: 0.4, angle: 25, y: corpo.y - 30, duration: 380, ease: 'Back.In' });
        });
      }
    }
    this.escudo.setText(this.batalha.escudo > 0 ? `Nota G: ${this.batalha.escudo} ataque(s) previsto(s)` : '');
  }

  /** Número de dano que "salta" do alvo em arco e some. */
  private numero(x: number, y: number, msg: string, cor: string, tamanho: number) {
    const desvio = Phaser.Math.Between(-28, 28);
    const t = texto(this, x + desvio * 0.3, y, msg, tamanho, cor, { fontStyle: 'bold', stroke: '#1a1240', strokeThickness: 5 }).setOrigin(0.5).setDepth(500).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1.15, duration: 120, ease: 'Back.Out', onComplete: () => this.tweens.add({ targets: t, scale: 1, duration: 100 }) });
    this.tweens.add({ targets: t, x: x + desvio, duration: 900, ease: 'Linear' });
    this.tweens.add({ targets: t, y: y - 46, duration: 900, ease: 'Quad.Out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 550, duration: 350, onComplete: () => t.destroy() });
  }

  private anuncio(msg: string) {
    const t = texto(this, LARGURA / 2, ALTURA / 2 - 40, msg, 34, TXT.ouro, { fontStyle: 'bold', stroke: '#000000', strokeThickness: 5 }).setOrigin(0.5).setDepth(600).setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 700, duration: 400, onComplete: () => t.destroy() });
  }

  private finalizar() {
    if (this.batalha.estado === 'vitoria') {
      const equipe = jogo.equipe;
      const antes = equipe.map((h) => h.habilidadeDesbloqueada);
      const r = jogo.registrarVitoria(this.fase);
      const linhas = [`+${r.xp} XP para cada herói`, `+${r.bytes} Bytes`];
      if (r.commits > 0) linhas.push(`+${r.commits} Commits`);
      if (!r.primeira) linhas.push('(repetição: recompensa pela metade)');
      linhas.push('');
      for (const n of r.niveis) if (n.subiu > 0) linhas.push(`${n.nome} subiu para o nível ${equipe.find((h) => h.nomeCurto === n.nome)!.nivel}!`);
      equipe.forEach((h, i) => {
        if (!antes[i] && h.habilidadeDesbloqueada) linhas.push(`Nova habilidade: ${h.habilidade.nome}! Use quando a barra dourada encher.`);
      });
      let titulo = 'Vitória!';
      const cap = CAPITULOS.find((c) => c.numero === this.fase.capitulo);
      const doCap = fasesDoCapitulo(this.fase.capitulo);
      if (cap && r.primeira && doCap[doCap.length - 1] === this.fase) {
        titulo = cap.vitoriaTitulo;
        linhas.push(cap.vitoriaTexto);
      }
      modal(this, titulo, linhas.join('\n').trim(), 'Voltar ao mapa', () => this.scene.start('Mapa'));
    } else {
      jogo.devolverEnergia(DEVOLUCAO_DERROTA);
      jogo.registrarDerrota();
      const esgotou = this.batalha.tempo >= TEMPO_LIMITE;
      modal(
        this,
        esgotou ? 'O tempo acabou!' : 'Os bugs venceram desta vez',
        `Metade da energia (${DEVOLUCAO_DERROTA}) foi devolvida. ` +
          (this.fase.ondas.some((o) => o.some((m) => m.chefe)) && !jogo.equipe.every((h) => h.habilidadeDesbloqueada)
            ? `Chefões são fortes demais só com atacar(). Leve os heróis ao nível ${Heroi.NIVEL_HABILIDADE} para desbloquear as habilidades. `
            : '') +
          'Monte uma equipe de até 4 heróis (Instanciar e Loja trazem novos). ' +
          'Treine com Bytes ou repita fases para ganhar XP.',
        'Voltar ao mapa',
        () => this.scene.start('Mapa'),
      );
    }
  }
}
