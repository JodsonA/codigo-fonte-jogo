import Phaser from 'phaser';
import { jogo } from '../core/jogo';
import { sprite } from './BootScene';
import { ALTURA, Botao, COR, LARGURA, TXT, botaoVoltar, cartao, estrelas, texto, titulo } from './ui';

interface Ficha {
  chave: string;
  nome: string;
  tipo: string;
  descricao: string;
  altura: number;
  estrelas?: number;
  bloqueado?: boolean;
  /** Só heróis: quem inspirou o personagem e a história real por trás dele. */
  inspiracao?: string;
  historia?: string;
  habilidade?: { nome: string; descricao: string };
}

const INIMIGOS: Ficha[] = [
  { chave: 'inimigo-NullPointer', nome: 'NullPointer', tipo: 'Bug · Capítulo 1', altura: 100, descricao: 'Besouro de casco vazio. Ataca quem tenta usar algo que não existe.' },
  { chave: 'inimigo-Loop Infinito', nome: 'Loop Infinito', tipo: 'Bug · Capítulo 1', altura: 100, descricao: 'Lagarta enrolada em forma de infinito. Ataca rápido e nunca para sozinha.' },
  { chave: 'inimigo-Vazamento', nome: 'Vazamento', tipo: 'Bug · Capítulo 1', altura: 100, descricao: 'Mosquito que suga memória e deixa pingar o que não devolve.' },
  { chave: 'inimigo-O Monolito', nome: 'O Monolito', tipo: 'Chefão · Capítulo 1', altura: 142, descricao: 'Um bloco de código gigante que faz tudo dentro de um único main().' },
  { chave: 'inimigo-Race Condition', nome: 'Race Condition', tipo: 'Bug · Capítulo 2', altura: 100, descricao: 'Besouros gêmeos que disputam o mesmo recurso ao mesmo tempo.' },
  { chave: 'inimigo-Stack Overflow', nome: 'Stack Overflow', tipo: 'Bug · Capítulo 2', altura: 100, descricao: 'Uma pilha de chamadas que cresceu demais e vive tombando.' },
  { chave: 'inimigo-Variável Global', nome: 'Variável Global', tipo: 'Bug · Capítulo 2', altura: 100, descricao: 'Fantasma que entra em qualquer lugar e mexe em tudo. Golpes fortes.' },
  { chave: 'inimigo-O Global Mutável', nome: 'O Global Mutável', tipo: 'Chefão · Capítulo 2', altura: 142, descricao: 'Gosma que qualquer um pode alterar. Roubou as chaves da Cidadela.' },
  { chave: 'inimigo-Classe Frágil', nome: 'Classe Frágil', tipo: 'Bug · Capítulo 3', altura: 100, descricao: 'Ovo rachado. Quando a classe base muda, todos os filhos quebram junto.' },
  { chave: 'inimigo-Diamante', nome: 'Diamante', tipo: 'Bug · Capítulo 3', altura: 100, descricao: 'Aranha em losango: herda o mesmo método por dois caminhos e não sabe qual usar.' },
  { chave: 'inimigo-Copia e Cola', nome: 'Copia e Cola', tipo: 'Bug · Capítulo 3', altura: 100, descricao: 'Dois bugs idênticos. Código repetido em vez de reaproveitado.' },
  { chave: 'inimigo-A Rainha Clone', nome: 'A Rainha Clone', tipo: 'Subchefe · Capítulo 3', altura: 132, descricao: 'Bota ovos que são cópias dela mesma, em vez de herdar de uma classe comum.' },
  { chave: 'inimigo-O Ancestral Corrompido', nome: 'O Ancestral Corrompido', tipo: 'Chefão · Capítulo 3', altura: 142, descricao: 'A classe-mãe da floresta. Todos os descendentes herdam seus bugs.' },
  { chave: 'inimigo-Cast Inválido', nome: 'Cast Inválido', tipo: 'Bug · Capítulo 4', altura: 100, descricao: 'Bloco quadrado que tenta caber num buraco redondo. Força um tipo que não é o seu.' },
  { chave: 'inimigo-Switch Gigante', nome: 'Switch Gigante', tipo: 'Bug · Capítulo 4', altura: 100, descricao: 'Um case para cada tipo. Cresce toda vez que surge um tipo novo.' },
  { chave: 'inimigo-Tipo Fantasma', nome: 'Tipo Fantasma', tipo: 'Bug · Capítulo 4', altura: 100, descricao: 'Diz ser uma coisa e é outra. Quem confia nele recebe undefined.' },
  { chave: 'inimigo-O Instanceof', nome: 'O Instanceof', tipo: 'Subchefe · Capítulo 4', altura: 132, descricao: 'Inspetor que confere o tipo de tudo antes de agir, em vez de deixar cada objeto agir.' },
  { chave: 'inimigo-O Imitador', nome: 'O Imitador', tipo: 'Chefão final · Capítulo 4', altura: 142, descricao: 'Um só nome e mil comportamentos errados. Sobrescreve tudo o que toca.' },
];

const POR_PAGINA = 6;

/** Codex de personagens: fichas de heróis e bugs. Toque numa ficha para ler a história completa. */
export class GaleriaScene extends Phaser.Scene {
  private pagina = 0;
  private conteudo?: Phaser.GameObjects.Container;
  private fichas: Ficha[] = [];
  private abrir?: string;
  private voltar = 'Home';

  constructor() { super('Galeria'); }

  init(data: { abrir?: string; voltar?: string }) {
    this.abrir = data?.abrir;
    this.voltar = data?.voltar ?? 'Home';
  }

  create() {
    this.add.image(0, 0, 'fundo-home').setOrigin(0).setDisplaySize(LARGURA, ALTURA);
    this.add.rectangle(0, 0, LARGURA, ALTURA, 0x0b0820, 0.5).setOrigin(0);
    botaoVoltar(this, this.voltar === 'Herois' ? 'Heróis' : 'Início', this.voltar);
    titulo(this, LARGURA / 2, 12, 'Codex de personagens', 24).setOrigin(0.5, 0);

    const herois: Ficha[] = jogo.todos.map((h) => {
      const tem = jogo.colecao.has(h.id);
      return {
        chave: `heroi-${h.id}`,
        nome: tem ? h.nome : '???',
        tipo: `${h.raridade > 3 ? 'Herói do Instanciar' : 'Herói inicial'} · ${h.papel}`,
        descricao: tem
          ? `Inspirado em ${h.inspiracao}. Toque para ler a história.`
          : 'Ainda não está na sua coleção. Consiga no Instanciar ou compre na Loja.',
        altura: 128,
        estrelas: h.raridade > 3 ? h.raridade : undefined,
        bloqueado: !tem,
        inspiracao: h.inspiracao,
        historia: h.fato,
        habilidade: h.habilidade,
      };
    });
    this.fichas = [...herois, ...INIMIGOS];
    const paginas = Math.ceil(this.fichas.length / POR_PAGINA);
    this.pagina = Math.min(this.pagina, paginas - 1);

    const anterior = new Botao(this, LARGURA - 170, 32, 46, 38, '‹', () => this.irPara(this.pagina - 1), COR.cinzaBotao, 24);
    const proxima = new Botao(this, LARGURA - 50, 32, 46, 38, '›', () => this.irPara(this.pagina + 1), COR.cinzaBotao, 24);
    const rotulo = texto(this, LARGURA - 110, 32, '', 14, TXT.normal, { fontStyle: 'bold' }).setOrigin(0.5);
    this.irPara = (p: number) => {
      this.pagina = Phaser.Math.Clamp(p, 0, paginas - 1);
      rotulo.setText(`${this.pagina + 1}/${paginas}`);
      anterior.setHabilitado(this.pagina > 0);
      proxima.setHabilitado(this.pagina < paginas - 1);
      this.montar();
    };
    const alvo = this.fichas.findIndex((f) => f.chave === this.abrir);
    if (alvo >= 0) this.pagina = Math.floor(alvo / POR_PAGINA);
    this.irPara(this.pagina);
    if (alvo >= 0 && !this.fichas[alvo].bloqueado) this.detalhe(this.fichas[alvo]);
  }

  private irPara: (p: number) => void = () => {};

  private montar() {
    this.conteudo?.destroy(true);
    const c = this.add.container(0, 0);
    this.conteudo = c;
    const w = 300;
    const h = 238;
    this.fichas.slice(this.pagina * POR_PAGINA, (this.pagina + 1) * POR_PAGINA).forEach((f, i) => {
      const x = 20 + (i % 3) * (w + 10);
      const y = 58 + Math.floor(i / 3) * (h + 4);
      c.add(cartao(this, x, y, w, h - 2, 0x1d1747, 0.9));
      const img = sprite(this, x + w / 2, y + 80, f.chave, f.altura);
      if (f.bloqueado) img.setTintFill(0x0b0820).setAlpha(0.8);
      c.add(img);
      this.tweens.add({ targets: img, scaleY: img.scaleY * 1.04, duration: 900 + i * 80, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      c.add(texto(this, x + 14, y + 150, f.nome, 15, TXT.normal, { fontStyle: 'bold' }));
      c.add(texto(this, x + 14, y + 170, f.tipo, 11, f.tipo.startsWith('Chef') || f.tipo.startsWith('Sub') ? TXT.perigo : TXT.ouro));
      if (f.estrelas) c.add(estrelas(this, x + 22, y + 18, f.estrelas, 16));
      c.add(texto(this, x + 14, y + 188, f.descricao, 12, TXT.suave, { wordWrap: { width: w - 28 }, lineSpacing: 2 }));
      if (!f.bloqueado) {
        const zona = this.add.zone(x, y, w, h - 2).setOrigin(0).setInteractive({ useHandCursor: true });
        zona.on('pointerdown', () => this.detalhe(f));
        c.add(zona);
      }
    });
  }

  /** Ficha aberta: arte grande à esquerda, história e habilidade à direita. */
  private detalhe(f: Ficha) {
    const c = this.add.container(0, 0).setDepth(1000);
    const veu = this.add.rectangle(0, 0, LARGURA, ALTURA, 0x000000, 0.65).setOrigin(0).setInteractive();
    const w = 760;
    const h = 440;
    const x0 = (LARGURA - w) / 2;
    const y0 = (ALTURA - h) / 2 + 10;
    c.add([veu, cartao(this, x0, y0, w, h, 0x231a5c, 0.97, 0x9be3ff, 18)]);

    // Arte
    const palco = this.add.graphics();
    palco.fillStyle(0x0e0a2a, 0.6).fillRoundedRect(x0 + 18, y0 + 18, 250, h - 36, 14);
    const alturaArte = Math.min(300, f.altura * 2.1);
    palco.fillStyle(0x000000, 0.3).fillEllipse(x0 + 143, y0 + h / 2 - 10 + alturaArte / 2 - 6, alturaArte * 0.6, 26);
    c.add(palco);
    const img = sprite(this, x0 + 143, y0 + h / 2 - 10, f.chave, alturaArte);
    c.add(img);
    this.tweens.add({ targets: img, scaleY: img.scaleY * 1.03, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    if (f.estrelas) c.add(estrelas(this, x0 + 40, y0 + 40, f.estrelas, 18));

    // Texto
    const tx = x0 + 292;
    const larg = w - 292 - 26;
    let y = y0 + 22;
    c.add(titulo(this, tx, y, f.nome, 24, TXT.ouro));
    y += 36;
    c.add(texto(this, tx, y, f.tipo, 13, f.tipo.startsWith('Chef') || f.tipo.startsWith('Sub') ? TXT.perigo : TXT.destaque, { fontStyle: 'bold' }));
    y += 30;
    const secao = (rotulo: string, corpo: string, cor: string = TXT.normal) => {
      c.add(texto(this, tx, y, rotulo, 12, TXT.suave, { fontStyle: 'bold' }));
      y += 18;
      const t = texto(this, tx, y, corpo, 14, cor, { wordWrap: { width: larg }, lineSpacing: 4 });
      c.add(t);
      y += t.height + 16;
    };
    if (f.historia) {
      secao('INSPIRAÇÃO', `${f.inspiracao} (o personagem é uma homenagem, não um retrato).`);
      secao('HISTÓRIA', f.historia);
      if (f.habilidade) secao(`HABILIDADE · ${f.habilidade.nome.toUpperCase()}`, f.habilidade.descricao, TXT.ok);
    } else {
      secao('DESCRIÇÃO', f.descricao);
    }

    c.add(new Botao(this, x0 + 292 + larg / 2, y0 + h - 38, 200, 42, 'Fechar', () => c.destroy(), COR.ok, 16));
  }
}
