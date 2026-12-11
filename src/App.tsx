import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronRight,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  RotateCw,
  ShoppingBag,
  Smartphone,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÃO DO CARDÁPIO (EDITE AQUI PARA PERSONALIZAR PARA QUALQUER CLIENTE)
// ============================================================================
// Troque nomeRestaurante, slogan, whatsapp (somente números com DDI 55 + DDD),
// corDestaque (hexadecimal), marcaRodape e a lista de produtos abaixo.
// Para usar um arquivo .glb próprio em qualquer produto, preencha o campo
// `glbUrl` com o link do seu modelo 3D. Produtos sem `glbUrl` exibem apenas
// a foto, sem o botão "Ver em 3D".
// ============================================================================

export type Categoria = 'Hambúrgueres' | 'Combos' | 'Porções' | 'Bebidas';
export type SeloProduto = 'Novo' | 'Mais pedido';

export interface Produto {
  id: string;
  categoria: Categoria;
  nome: string;
  descricao: string;
  preco: number;
  foto: string;
  glbUrl?: string;
  usdzUrl?: string; // versão para iPhone (Quick Look)
  selo?: SeloProduto;
  pesoOuVolume?: string;
}

export const MENU_CONFIG = {
  // 1. Nome da hamburgueria exibido no cabeçalho e nas mensagens do WhatsApp
  nomeRestaurante: 'Brasa & Ponto',

  // 2. Slogan principal exibido no destaque da página
  slogan: 'Hambúrgueres na brasa em ponto perfeito, agora em 3D na sua mesa.',

  // 3. Subtítulo informativo discreto abaixo do slogan
  detalhesEntrega: 'Entrega 30–45 min · Carne 100% Angus fresca · Aberto hoje até 23h30',

  // 4. Número do WhatsApp para recebimento dos pedidos (SOMENTE NÚMEROS, com DDI 55 + DDD)
  whatsapp: '5511999999999',

  // 5. Cor de destaque do cardápio (padrão laranja #FF6A00 — altere para combinar com a marca)
  corDestaque: '#FF6A00',

  // 6. Taxa de entrega padrão em R$ (coloque 0 para entrega grátis)
  taxaEntrega: 7.9,

  // 7. Nome da sua agência/marca exibido no rodapé discreto
  marcaRodape: '[SUA MARCA]',

  // 8. Lista completa de produtos (preencha `glbUrl` com o link .glb real quando disponível)
  produtos: [
    {
      id: 'brasa-smash-duplo',
      categoria: 'Hambúrgueres',
      nome: 'Brasa Smash Duplo',
      descricao:
        'Dois burgers smash de 90g prensados na chapa quente, cheddar inglês derretido, bacon crocante, cebola caramelizada e molho defumado no brioche selado.',
      preco: 38.9,
      foto: '/src/assets/images/burger_smash_brasa_1796873577877.webp',
      glbUrl: '/models/burger.glb',
      usdzUrl: '/models/burger.usdz',
      selo: 'Mais pedido',
      pesoOuVolume: '280g',
    },
    {
      id: 'ouro-trufado',
      categoria: 'Hambúrgueres',
      nome: 'Ouro Trufado Angus',
      descricao:
        'Burger alto de 180g na brasa, queijo gruyère derretido, cogumelos salteados na manteiga, cebola crispy e aioli de trufas negras no pão australiano.',
      preco: 44.9,
      foto: '/src/assets/images/burger_trufado_ouro_1796873578385.webp',
      glbUrl: '',
      selo: 'Novo',
      pesoOuVolume: '310g',
    },
    {
      id: 'crispy-chicken-chipotle',
      categoria: 'Hambúrgueres',
      nome: 'Crispy Chicken Chipotle',
      descricao:
        'Sobrecoxa empanada na panko super crocante, coleslaw de repolho roxo, picles artesanal agridoce e maionese chipotle defumada no brioche.',
      preco: 34.9,
      foto: '/src/assets/images/burger_frango_crocante_1796873579025.webp',
      glbUrl: '',
      selo: 'Novo',
      pesoOuVolume: '260g',
    },
    {
      id: 'smash-classico',
      categoria: 'Hambúrgueres',
      nome: 'Smash Clássico da Casa',
      descricao:
        'Burger smash 100g com crosta caramelizada, queijo prato duplo, alface americana, tomate caqui e molho especial da casa no pão de batata.',
      preco: 29.9,
      foto: 'svg:smash-classico',
      glbUrl: '',
      pesoOuVolume: '210g',
    },
    {
      id: 'veggie-defumado',
      categoria: 'Hambúrgueres',
      nome: 'Veggie Brasa & Abacate',
      descricao:
        'Hambúrguer artesanal de cogumelos e grão-de-bico grelhado na brasa, creme de abacate temperado, queijo meia-cura e rúcula fresca.',
      preco: 35.9,
      foto: 'svg:veggie-burger',
      glbUrl: '',
      pesoOuVolume: '240g',
    },
    {
      id: 'combo-brasa-completo',
      categoria: 'Combos',
      nome: 'Combo Brasa Completo',
      descricao:
        'Nosso Brasa Smash Duplo acompanhado de porção individual de fritas rústicas com alecrim e refrigerante gelado de 350ml.',
      preco: 52.9,
      foto: '/src/assets/images/combo_brasa_completo_1796873579043.webp',
      glbUrl: '',
      selo: 'Mais pedido',
      pesoOuVolume: 'Serve 1 pessoa',
    },
    {
      id: 'combo-duplo-amigos',
      categoria: 'Combos',
      nome: 'Combo Casal na Brasa',
      descricao:
        '2x Smash Clássicos da Casa + 1 porção grande de fritas com cheddar e bacon + 2 refrigerantes lata 350ml para dividir sem pressa.',
      preco: 84.9,
      foto: 'svg:combo-duplo',
      glbUrl: '',
      pesoOuVolume: 'Serve 2 pessoas',
    },
    {
      id: 'combo-chicken-crunch',
      categoria: 'Combos',
      nome: 'Combo Chicken Crunch',
      descricao:
        'Crispy Chicken Chipotle + anéis de cebola crocantes (6 unidades) com molho barbecue artesanal + limonada suíça 400ml.',
      preco: 49.9,
      foto: 'svg:combo-chicken',
      glbUrl: '',
      pesoOuVolume: 'Serve 1 pessoa',
    },
    {
      id: 'fritas-cheddar-bacon',
      categoria: 'Porções',
      nome: 'Fritas Cheddar & Bacon',
      descricao:
        'Batatas corte palito extra crocantes cobertas com creme de cheddar quente, cubos de bacon defumado na brasa e cebolinha fresca.',
      preco: 28.9,
      foto: '/src/assets/images/porcao_fritas_cheddar_1796873579659.webp',
      glbUrl: '',
      selo: 'Mais pedido',
      pesoOuVolume: '400g',
    },
    {
      id: 'onion-rings-artesanais',
      categoria: 'Porções',
      nome: 'Onion Rings Empanadas',
      descricao:
        'Anéis grandes de cebola doce empanados na massa temperada da casa, dourados na hora. Acompanha potinho de molho ranch.',
      preco: 24.9,
      foto: 'svg:onion-rings',
      glbUrl: '',
      pesoOuVolume: '300g',
    },
    {
      id: 'milkshake-caramelo-salgado',
      categoria: 'Bebidas',
      nome: 'Milkshake Caramelo & Cacau',
      descricao:
        'Sorvete artesanal de creme batido com calda de caramelo salgado, chocolate meio amargo, chantilly fresco e raspas de cacau 70%.',
      preco: 22.9,
      foto: '/src/assets/images/bebida_milkshake_caramelo_1796873578797.webp',
      glbUrl: '',
      selo: 'Novo',
      pesoOuVolume: '400ml',
    },
    {
      id: 'limonada-suica-hortela',
      categoria: 'Bebidas',
      nome: 'Limonada Suíça com Hortelã',
      descricao:
        'Limões tahiti frescos batidos no momento com hortelã orgânica, gelo triturado e toque sutil de açúcar demerara.',
      preco: 14.9,
      foto: 'svg:limonada',
      glbUrl: '',
      pesoOuVolume: '450ml',
    },
  ] as Produto[],
};

function produtoTemModelo3D(produto: Produto): boolean {
  return Boolean(produto.glbUrl?.trim());
}

// ============================================================================
// TIPAGEM DO COMPONENTE <model-viewer> E DO CARRINHO
// ============================================================================

interface ModelViewerElement extends HTMLElement {
  canActivateAR?: boolean;
  activateAR?: () => Promise<void> | void;
}

declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        'model-viewer': React.DetailedHTMLProps<
          React.HTMLAttributes<HTMLElement> & {
            src?: string;
            alt?: string;
            poster?: string;
            'ios-src'?: string;
            'auto-rotate'?: boolean | string;
            'camera-controls'?: boolean | string;
            'touch-action'?: string;
            'shadow-intensity'?: string;
            exposure?: string;
            'tone-mapping'?: string;
            'environment-image'?: string;
            ar?: boolean | string;
            'ar-modes'?: string;
            'ar-scale'?: string;
            loading?: string;
            ref?: React.Ref<ModelViewerElement>;
          },
          HTMLElement
        >;
      }
    }
  }
}

interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
  observacao: string;
}

type FiltroCategoria = 'Todos' | Categoria;
type FormaPagamento = 'Pix' | 'Cartão na entrega' | 'Dinheiro';

const CATEGORIAS: FiltroCategoria[] = [
  'Todos',
  'Hambúrgueres',
  'Combos',
  'Porções',
  'Bebidas',
];

function formatarBRL(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

// ============================================================================
// ILUSTRAÇÕES CULINÁRIAS SVG (FALLBACK E ITENS SECUNDÁRIOS)
// ============================================================================

function IlustracaoProdutoSVG({ tipo, nome }: { tipo: string; nome: string }) {
  const accent = MENU_CONFIG.corDestaque;

  if (tipo === 'svg:onion-rings') {
    return (
      <svg
        viewBox="0 0 400 300"
        className="h-full w-full bg-[#16161B]"
        role="img"
        aria-label={nome}
      >
        <defs>
          <radialGradient id="ringBg" cx="50%" cy="55%" r="60%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.16" />
            <stop offset="100%" stopColor="#121216" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill="url(#ringBg)" />
        <ellipse cx="200" cy="222" rx="125" ry="26" fill="#09090B" opacity="0.85" />
        <g stroke="#D97706" strokeWidth="18" fill="none">
          <ellipse cx="170" cy="188" rx="58" ry="26" />
          <ellipse cx="228" cy="182" rx="54" ry="24" stroke="#F59E0B" />
          <ellipse cx="198" cy="154" rx="56" ry="25" stroke="#B45309" />
          <ellipse cx="204" cy="128" rx="48" ry="22" stroke="#FBBF24" />
        </g>
        <circle cx="295" cy="204" r="26" fill="#27272A" stroke="#3F3F46" strokeWidth="2" />
        <circle cx="295" cy="204" r="19" fill="#F4F4F5" opacity="0.92" />
        <circle cx="291" cy="200" r="2" fill="#22C55E" />
        <circle cx="301" cy="207" r="2" fill="#22C55E" />
      </svg>
    );
  }

  if (tipo === 'svg:limonada') {
    return (
      <svg
        viewBox="0 0 400 300"
        className="h-full w-full bg-[#16161B]"
        role="img"
        aria-label={nome}
      >
        <defs>
          <radialGradient id="limBg" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#84CC16" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#121216" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill="url(#limBg)" />
        <ellipse cx="200" cy="248" rx="68" ry="14" fill="#09090B" opacity="0.8" />
        <path
          d="M152 84 L248 84 L234 238 C233 245 167 245 166 238 Z"
          fill="#ECFCCB"
          fillOpacity="0.16"
          stroke="#E4E4E7"
          strokeOpacity="0.35"
          strokeWidth="3"
        />
        <path d="M158 124 L242 124 L233 236 C232 242 168 242 167 236 Z" fill="#BEF264" fillOpacity="0.72" />
        <rect x="176" y="138" width="24" height="24" rx="5" fill="#F7FEE7" fillOpacity="0.65" transform="rotate(-12 188 150)" />
        <rect x="204" y="156" width="22" height="22" rx="5" fill="#F7FEE7" fillOpacity="0.55" transform="rotate(14 215 167)" />
        <circle cx="246" cy="88" r="24" fill="#65A30D" />
        <circle cx="246" cy="88" r="19" fill="#D9F99D" />
        <line x1="214" y1="54" x2="194" y2="215" stroke={accent} strokeWidth="6" strokeLinecap="round" />
      </svg>
    );
  }

  if (tipo === 'svg:combo-duplo' || tipo === 'svg:combo-chicken') {
    const isChicken = tipo === 'svg:combo-chicken';
    return (
      <svg
        viewBox="0 0 400 300"
        className="h-full w-full bg-[#16161B]"
        role="img"
        aria-label={nome}
      >
        <defs>
          <radialGradient id="comboBg" cx="50%" cy="52%" r="60%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.2" />
            <stop offset="100%" stopColor="#121216" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill="url(#comboBg)" />
        <rect x="48" y="218" width="304" height="20" rx="6" fill="#09090B" opacity="0.85" />
        {/* Copo */}
        <path d="M276 98 L328 98 L320 218 L284 218 Z" fill="#27272A" stroke="#52525B" strokeWidth="2" />
        <rect x="272" y="92" width="60" height="10" rx="4" fill="#3F3F46" />
        <line x1="304" y1="62" x2="300" y2="92" stroke={accent} strokeWidth="5" strokeLinecap="round" />
        {/* Porção lateral */}
        <path d="M72 142 L134 142 L126 218 L80 218 Z" fill="#18181B" stroke="#3F3F46" strokeWidth="2" />
        <rect x="82" y="108" width="10" height="44" rx="3" fill="#FBBF24" transform="rotate(-10 87 130)" />
        <rect x="97" y="102" width="10" height="48" rx="3" fill="#F59E0B" />
        <rect x="112" y="110" width="10" height="42" rx="3" fill="#FBBF24" transform="rotate(10 117 131)" />
        {/* Burger central */}
        <path d="M138 156 C138 112 262 112 262 156 Z" fill="#C26D27" />
        <rect x="134" y="158" width="132" height="12" rx="6" fill={isChicken ? '#A855F7' : '#22C55E'} opacity="0.85" />
        <rect x="132" y="170" width="136" height="20" rx="8" fill={isChicken ? '#D97706' : '#572816'} />
        <path d="M144 170 L256 170 L242 184 L220 172 L195 186 L172 172 Z" fill="#FACC15" />
        <path d="M138 192 L262 192 L256 216 C256 220 144 220 144 216 Z" fill="#B45E1E" />
      </svg>
    );
  }

  // Burger clássico ou veggie
  const isVeggie = tipo === 'svg:veggie-burger';
  return (
    <svg
      viewBox="0 0 400 300"
      className="h-full w-full bg-[#16161B]"
      role="img"
      aria-label={nome}
    >
      <defs>
        <radialGradient id="burgerBg" cx="50%" cy="55%" r="60%">
          <stop offset="0%" stopColor={isVeggie ? '#22C55E' : accent} stopOpacity="0.18" />
          <stop offset="100%" stopColor="#121216" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#burgerBg)" />
      <ellipse cx="200" cy="232" rx="118" ry="20" fill="#09090B" opacity="0.85" />
      {/* Pão superior */}
      <path d="M110 138 C110 74 290 74 290 138 Z" fill="#C9732B" />
      <ellipse cx="165" cy="106" rx="4" ry="2.2" fill="#FEF3C7" transform="rotate(-15 165 106)" />
      <ellipse cx="205" cy="96" rx="4" ry="2.2" fill="#FEF3C7" />
      <ellipse cx="240" cy="110" rx="4" ry="2.2" fill="#FEF3C7" transform="rotate(15 240 110)" />
      {/* Folhas */}
      <path d="M104 146 Q132 134 160 146 T216 146 T272 146 L296 146 L292 158 L108 158 Z" fill="#22C55E" />
      {/* Tomate / Abacate */}
      <rect
        x="114"
        y="156"
        width="172"
        height="11"
        rx="5"
        fill={isVeggie ? '#84CC16' : '#EF4444'}
      />
      {/* Queijo derretido */}
      <path d="M112 168 L288 168 L272 188 L234 172 L198 190 L160 172 L126 184 Z" fill="#FACC15" />
      {/* Carne */}
      <rect
        x="108"
        y="174"
        width="184"
        height="24"
        rx="10"
        fill={isVeggie ? '#4D3B2C' : '#5A2715'}
      />
      {/* Pão inferior */}
      <path d="M114 200 L286 200 L278 226 C276 232 124 232 122 226 Z" fill="#B5601E" />
    </svg>
  );
}

// Componente de visual do produto com fallback automático caso imagem falhe
function VisualProduto({
  foto,
  nome,
  className = '',
}: {
  foto: string;
  nome: string;
  className?: string;
}) {
  const [erroImagem, setErroImagem] = useState(false);

  useEffect(() => {
    setErroImagem(false);
  }, [foto]);

  if (!foto || foto.startsWith('svg:') || erroImagem) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <IlustracaoProdutoSVG tipo={foto.startsWith('svg:') ? foto : 'svg:smash-classico'} nome={nome} />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#16161B] ${className}`}>
      <img
        src={foto}
        alt={nome}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setErroImagem(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}

// ============================================================================
// MODAL 3D + REALIDADE AUMENTADA (<model-viewer>)
// ============================================================================

function ModalVisualizador3D({
  produto,
  onFechar,
  onAdicionar,
}: {
  produto: Produto;
  onFechar: () => void;
  onAdicionar: (produto: Produto) => void;
}) {
  const viewerRef = useRef<ModelViewerElement | null>(null);
  const [modeloSrc, setModeloSrc] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [progresso, setProgresso] = useState(0);
  const [erroModelo, setErroModelo] = useState(false);
  const [avisoAR, setAvisoAR] = useState<string | null>(null);

  useEffect(() => {
    setCarregando(true);
    setProgresso(0);
    setAvisoAR(null);

    const urlExterna = produto.glbUrl?.trim();
    if (urlExterna) {
      setModeloSrc(urlExterna);
      setErroModelo(false);
    } else {
      setModeloSrc(null);
      setCarregando(false);
      setErroModelo(true);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [produto, onFechar]);

  useEffect(() => {
    const el = viewerRef.current;
    if (!el || !modeloSrc) return;

    const handleLoad = () => {
      setCarregando(false);
      setErroModelo(false);
    };

    const handleError = () => {
      setCarregando(false);
      setErroModelo(true);
    };

    const handleProgress = (event: Event) => {
      const customEvent = event as CustomEvent<{ totalProgress?: number }>;
      if (typeof customEvent.detail?.totalProgress === 'number') {
        setProgresso(Math.round(customEvent.detail.totalProgress * 100));
      }
    };

    el.addEventListener('load', handleLoad);
    el.addEventListener('error', handleError);
    el.addEventListener('progress', handleProgress);

    return () => {
      el.removeEventListener('load', handleLoad);
      el.removeEventListener('error', handleError);
      el.removeEventListener('progress', handleProgress);
    };
  }, [modeloSrc]);

  const acionarAR = () => {
    const el = viewerRef.current;
    if (el && typeof el.activateAR === 'function' && el.canActivateAR) {
      setAvisoAR(null);
      el.activateAR();
    } else {
      const noCelular = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      setAvisoAR(
        noCelular
          ? 'Não deu para abrir a Realidade Aumentada aqui. Se você abriu pelo WhatsApp ou Instagram, toque no menu e escolha abrir no Safari ou no Chrome. Alguns aparelhos não têm esse recurso.'
          : 'Para ver o prato na sua mesa, abra este cardápio no celular.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#08080A]/98 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-3d"
    >
      {/* Cabeçalho do modal */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>{produto.categoria}</span>
            {produto.pesoOuVolume && (
              <>
                <span aria-hidden="true">·</span>
                <span>{produto.pesoOuVolume}</span>
              </>
            )}
          </div>
          <h2
            id="titulo-modal-3d"
            className="truncate font-display text-lg font-bold text-zinc-100 sm:text-xl"
          >
            {produto.nome}
          </h2>
        </div>

        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar visualização 3D"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Palco 3D em tela cheia */}
      <div className="relative flex-1 overflow-hidden bg-[radial-gradient(circle_at_center,#1F1F27_0%,#0B0B0E_72%)]">
        {!erroModelo ? (
          modeloSrc && (
            <model-viewer
              ref={viewerRef}
              src={modeloSrc}
              ios-src={produto.usdzUrl}
              poster={produto.foto.startsWith('svg:') ? undefined : produto.foto}
              alt={`Modelo 3D de ${produto.nome}`}
              auto-rotate
              camera-controls
              touch-action="pan-y"
              environment-image="neutral"
              shadow-intensity="1"
              exposure="1"
              tone-mapping="neutral"
              ar
              ar-modes="scene-viewer webxr quick-look"
              ar-scale="fixed"
              loading="eager"
            >
              {/* Botão nativo de AR gerenciado pelo <model-viewer> em dispositivos compatíveis */}
              <button
                slot="ar-button"
                type="button"
                className="hidden"
                aria-hidden="true"
              >
                Ver na minha mesa
              </button>
            </model-viewer>
          )
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#141418] shadow-2xl">
              <VisualProduto
                foto={produto.foto}
                nome={produto.nome}
                className="aspect-[4/3] w-full"
              />
              <div className="border-t border-white/10 px-4 py-3 text-center text-xs text-zinc-400">
                Não foi possível carregar o modelo 3D agora. Exibindo a foto oficial do prato.
              </div>
            </div>
          </div>
        )}

        {/* Indicador de carregamento do modelo .glb */}
        {carregando && !erroModelo && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end gap-2 bg-gradient-to-t from-[#0B0B0E]/90 to-transparent px-4 pb-6 text-center">
            <Loader2
              className="h-9 w-9 animate-spin"
              style={{ color: 'var(--accent)' }}
            />
            <div className="space-y-1">
              <p className="text-sm font-medium text-zinc-100">
                Carregando prato em 3D...
              </p>
              <p className="font-mono text-xs tabular-nums text-zinc-400">
                {progresso > 0 ? `${progresso}%` : 'Preparando iluminação e texturas'}
              </p>
            </div>
          </div>
        )}

        {/* Dica discreta de interação por toque */}
        {!carregando && !erroModelo && (
          <div className="pointer-events-none absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-white/10 bg-[#0B0B0D]/80 px-3 py-1.5 text-xs text-zinc-300 backdrop-blur-md whitespace-nowrap">
            <RotateCw className="h-3.5 w-3.5 text-zinc-400" />
            <span>Arraste para girar · Faça pinça para aproximar</span>
          </div>
        )}

        {/* Aviso informativo caso o navegador desktop não suporte AR nativo */}
        {avisoAR && (
          <div className="absolute right-4 bottom-4 left-4 mx-auto max-w-lg rounded-xl border border-white/15 bg-[#141418]/95 px-4 py-3 text-xs leading-relaxed text-zinc-200 shadow-xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-3">
              <span>{avisoAR}</span>
              <button
                type="button"
                onClick={() => setAvisoAR(null)}
                aria-label="Fechar aviso"
                className="shrink-0 text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Barra inferior de ações (Realidade Aumentada + Adicionar ao pedido) */}
      <div className="border-t border-white/10 bg-[#0E0E12] px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-4 sm:justify-start">
            <div>
              <p className="text-xs text-zinc-400">Valor unitário</p>
              <p className="text-xl font-bold tabular-nums text-zinc-100">
                {formatarBRL(produto.preco)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={acionarAR}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0"
            >
              <Smartphone className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <span>Ver na minha mesa</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onAdicionar(produto);
                onFechar();
              }}
              style={{ backgroundColor: 'var(--accent)' }}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-lg transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Adicionar ao pedido</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// APLICAÇÃO PRINCIPAL (CARDÁPIO DIGITAL 3D + CARRINHO WHATSAPP)
// ============================================================================

export default function App() {
  const [categoriaAtiva, setCategoriaAtiva] = useState<FiltroCategoria>('Todos');
  const [produto3D, setProduto3D] = useState<Produto | null>(null);
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([]);

  // Dados do cliente para o checkout via WhatsApp
  const [nomeCliente, setNomeCliente] = useState('');
  const [enderecoCliente, setEnderecoCliente] = useState('');
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('Pix');
  const [trocoPara, setTrocoPara] = useState('');
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);
  const [ultimoLinkWhatsApp, setUltimoLinkWhatsApp] = useState<string | null>(null);

  // Sincroniza a cor de destaque configurável no CSS (:root)
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', MENU_CONFIG.corDestaque);
  }, []);

  const produtosFiltrados = useMemo(() => {
    if (categoriaAtiva === 'Todos') return MENU_CONFIG.produtos;
    return MENU_CONFIG.produtos.filter((item) => item.categoria === categoriaAtiva);
  }, [categoriaAtiva]);

  const totalItens = useMemo(
    () => carrinho.reduce((acc, item) => acc + item.quantidade, 0),
    [carrinho]
  );

  const subtotal = useMemo(
    () => carrinho.reduce((acc, item) => acc + item.produto.preco * item.quantidade, 0),
    [carrinho]
  );

  const totalFinal = useMemo(
    () => (carrinho.length > 0 ? subtotal + MENU_CONFIG.taxaEntrega : 0),
    [carrinho.length, subtotal]
  );

  const adicionarAoCarrinho = (produto: Produto) => {
    setCarrinho((prev) => {
      const existente = prev.find((item) => item.produto.id === produto.id);
      if (existente) {
        return prev.map((item) =>
          item.produto.id === produto.id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        );
      }
      return [...prev, { produto, quantidade: 1, observacao: '' }];
    });
    setUltimoLinkWhatsApp(null);
  };

  const alterarQuantidade = (id: string, delta: number) => {
    setCarrinho((prev) =>
      prev
        .map((item) =>
          item.produto.id === id
            ? { ...item, quantidade: item.quantidade + delta }
            : item
        )
        .filter((item) => item.quantidade > 0)
    );
    setUltimoLinkWhatsApp(null);
  };

  const removerItem = (id: string) => {
    setCarrinho((prev) => prev.filter((item) => item.produto.id !== id));
    setUltimoLinkWhatsApp(null);
  };

  const atualizarObservacao = (id: string, observacao: string) => {
    setCarrinho((prev) =>
      prev.map((item) => (item.produto.id === id ? { ...item, observacao } : item))
    );
  };

  const getQuantidadeNoCarrinho = (id: string) => {
    return carrinho.find((item) => item.produto.id === id)?.quantidade ?? 0;
  };

  const linkWhatsAppDireto = useMemo(() => {
    const texto = encodeURIComponent(
      `Olá, ${MENU_CONFIG.nomeRestaurante}! Gostaria de fazer um pedido pelo cardápio digital.`
    );
    return `https://wa.me/${MENU_CONFIG.whatsapp}?text=${texto}`;
  }, []);

  const finalizarPedidoWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    setErroFormulario(null);

    if (carrinho.length === 0) {
      setErroFormulario('Adicione pelo menos um item à sacola antes de finalizar.');
      return;
    }

    if (!nomeCliente.trim()) {
      setErroFormulario('Informe seu nome para identificarmos o pedido.');
      return;
    }

    if (!enderecoCliente.trim()) {
      setErroFormulario('Informe o endereço completo para entrega.');
      return;
    }

    const linhasItens = carrinho
      .map((item) => {
        const valorItem = formatarBRL(item.produto.preco * item.quantidade);
        const obs = item.observacao.trim()
          ? `\n   Obs: ${item.observacao.trim()}`
          : '';
        return `• ${item.quantidade}x ${item.produto.nome} (${valorItem})${obs}`;
      })
      .join('\n');

    const detalhesPagamento =
      formaPagamento === 'Dinheiro' && trocoPara.trim()
        ? `Dinheiro (troco para ${trocoPara.trim()})`
        : formaPagamento;

    const linhasMensagem = [
      `*NOVO PEDIDO — ${MENU_CONFIG.nomeRestaurante}*`,
      '--------------------------------',
      '*Itens do pedido:*',
      linhasItens,
      '--------------------------------',
      `Subtotal: ${formatarBRL(subtotal)}`,
      `Entrega: ${
        MENU_CONFIG.taxaEntrega > 0 ? formatarBRL(MENU_CONFIG.taxaEntrega) : 'Grátis'
      }`,
      `*Total: ${formatarBRL(totalFinal)}*`,
      '--------------------------------',
      '*Dados para entrega:*',
      `Cliente: ${nomeCliente.trim()}`,
      `Endereço: ${enderecoCliente.trim()}`,
      `Pagamento: ${detalhesPagamento}`,
    ];

    const mensagemCodificada = encodeURIComponent(linhasMensagem.join('\n'));
    const urlWhatsApp = `https://wa.me/${MENU_CONFIG.whatsapp}?text=${mensagemCodificada}`;
    setUltimoLinkWhatsApp(urlWhatsApp);

    const anchor = document.createElement('a');
    anchor.href = urlWhatsApp;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const produtoDestaque3D = MENU_CONFIG.produtos.find(produtoTemModelo3D) ?? null;
  const produtoDestaque = produtoDestaque3D ?? MENU_CONFIG.produtos[0];

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 flex flex-col">
      {/* ====================================================================
          CABEÇALHO FIXO (Nome do restaurante + Sacola + Pedir no WhatsApp)
         ==================================================================== */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0B0D]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
          {/* Zona 1: Marca em linha única */}
          <a
            href="#topo"
            className="font-display text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 sm:text-xl"
          >
            {MENU_CONFIG.nomeRestaurante}
          </a>

          {/* Zona 2: Links de navegação rápida em telas médias/grandes */}
          <nav
            aria-label="Categorias do cardápio"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400"
          >
            {(['Hambúrgueres', 'Combos', 'Porções', 'Bebidas'] as Categoria[]).map(
              (cat) => (
                <a
                  key={cat}
                  href="#cardapio"
                  onClick={() => setCategoriaAtiva(cat)}
                  className="transition-colors hover:text-zinc-100 whitespace-nowrap shrink-0"
                >
                  {cat}
                </a>
              )
            )}
          </nav>

          {/* Zona 3: Ação principal fixa "Pedir no WhatsApp" + Botão da Sacola */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCarrinhoAberto(true)}
              aria-label={`Abrir sacola com ${totalItens} itens`}
              className="relative flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#141418] px-3 text-sm font-medium text-zinc-100 transition-colors hover:bg-[#1C1C22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Sacola</span>
              <span
                style={
                  totalItens > 0
                    ? { backgroundColor: 'var(--accent)', color: '#FFFFFF' }
                    : undefined
                }
                className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded px-1.5 font-mono text-xs font-semibold tabular-nums ${
                  totalItens === 0 ? 'bg-zinc-800 text-zinc-300' : ''
                }`}
              >
                {totalItens}
              </span>
            </button>

            <a
              href={linkWhatsAppDireto}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: 'var(--accent)' }}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Pedir no WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      <main id="topo" className="flex-1">
        {/* ==================================================================
            DESTAQUE INICIAL (SLOGAN + PRATO EM 3D ACIMA DA DOBRA)
           ================================================================== */}
        <section className="border-b border-white/[0.08] bg-[radial-gradient(ellipse_at_top_right,rgba(255,106,0,0.12),transparent_52%)]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-center space-y-5 lg:col-span-7">
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-wide text-zinc-400">
                  Cardápio digital interativo · Realidade Aumentada no celular
                </p>
                <h1
                  style={{ textWrap: 'balance' }}
                  className="font-display text-3xl font-bold leading-[1.12] tracking-tight text-zinc-100 sm:text-4xl lg:text-[2.85rem]"
                >
                  {MENU_CONFIG.slogan}
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                  {MENU_CONFIG.detalhesEntrega}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#cardapio"
                  style={{ backgroundColor: 'var(--accent)' }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
                >
                  <span>Explorar cardápio</span>
                  <ChevronRight className="h-4 w-4" />
                </a>

                {produtoDestaque3D && (
                  <button
                    type="button"
                    onClick={() => setProduto3D(produtoDestaque3D)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#141418] px-5 py-2.5 text-sm font-semibold text-zinc-100 transition-colors hover:bg-[#1C1C22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0"
                  >
                    <Box className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                    <span>Ver destaque em 3D</span>
                  </button>
                )}
              </div>
            </div>

            {produtoDestaque && (
              <div className="lg:col-span-5">
                <div className="group relative h-full min-h-[240px] overflow-hidden rounded-2xl border border-white/10 bg-[#141418]">
                  <VisualProduto
                    foto={produtoDestaque.foto}
                    nome={produtoDestaque.nome}
                    className="aspect-[4/3] h-full w-full"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute right-0 bottom-0 left-0 flex items-end justify-between gap-4 p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-300">
                        Mais pedido da casa
                      </p>
                      <p className="truncate font-display text-lg font-bold text-white">
                        {produtoDestaque.nome}
                      </p>
                      <p className="text-sm font-semibold tabular-nums text-zinc-200">
                        {formatarBRL(produtoDestaque.preco)}
                      </p>
                    </div>
                    {produtoTemModelo3D(produtoDestaque) && (
                      <button
                        type="button"
                        onClick={() => setProduto3D(produtoDestaque)}
                        className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap"
                      >
                        <Box className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                        <span>Ver em 3D</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ==================================================================
            BARRA DE CATEGORIAS COM ROLAGEM HORIZONTAL + GRADE DO CARDÁPIO
           ================================================================== */}
        <section id="cardapio" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-100">
                Cardápio
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Toque em &ldquo;Ver em 3D&rdquo; para girar o prato ou projetar na sua mesa.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filtrar por categoria"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
            >
              {CATEGORIAS.map((categoria) => {
                const ativa = categoriaAtiva === categoria;
                return (
                  <button
                    key={categoria}
                    role="tab"
                    type="button"
                    aria-selected={ativa}
                    onClick={() => setCategoriaAtiva(categoria)}
                    style={
                      ativa
                        ? { backgroundColor: 'var(--accent)', color: '#FFFFFF' }
                        : undefined
                    }
                    className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap shrink-0 ${
                      ativa
                        ? 'shadow-sm'
                        : 'border border-white/10 bg-[#141418] text-zinc-300 hover:bg-[#1C1C22] hover:text-zinc-100'
                    }`}
                  >
                    {categoria}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lista de produtos */}
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {produtosFiltrados.map((produto) => {
              const qtdNoCarrinho = getQuantidadeNoCarrinho(produto.id);
              const tem3D = produtoTemModelo3D(produto);
              return (
                <article
                  key={produto.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141418] transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-white/[0.16]"
                >
                  {/* Imagem do produto com selo opcional */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#18181D]">
                    <VisualProduto
                      foto={produto.foto}
                      nome={produto.nome}
                      className="h-full w-full"
                    />
                    {produto.selo && (
                      <span
                        className="absolute top-3 left-3 rounded-md border border-white/15 bg-[#0B0B0D]/85 px-2.5 py-1 text-xs font-semibold tracking-wide text-zinc-100 backdrop-blur-sm"
                        style={
                          produto.selo === 'Novo'
                            ? { color: 'var(--accent)' }
                            : undefined
                        }
                      >
                        {produto.selo}
                      </span>
                    )}
                  </div>

                  {/* Conteúdo do card */}
                  <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                        <span>{produto.categoria}</span>
                        {produto.pesoOuVolume && (
                          <span className="tabular-nums">{produto.pesoOuVolume}</span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold leading-snug text-zinc-100">
                        {produto.nome}
                      </h3>

                      <p className="line-clamp-2 text-sm leading-relaxed text-zinc-400">
                        {produto.descricao}
                      </p>
                    </div>

                    <div className="space-y-3 pt-1">
                      <div className="flex items-baseline justify-between border-t border-white/[0.06] pt-3">
                        <span className="text-xs text-zinc-400">Preço</span>
                        <span className="text-lg font-bold tabular-nums text-zinc-100">
                          {formatarBRL(produto.preco)}
                        </span>
                      </div>

                      <div className={tem3D ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-1'}>
                        {tem3D && (
                          <button
                            type="button"
                            onClick={() => setProduto3D(produto)}
                            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#1C1C22] px-3 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:bg-[#24242C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] whitespace-nowrap"
                          >
                            <Box
                              className="h-4 w-4 shrink-0"
                              style={{ color: 'var(--accent)' }}
                            />
                            <span>Ver em 3D</span>
                          </button>
                        )}

                        {qtdNoCarrinho === 0 ? (
                          <button
                            type="button"
                            onClick={() => adicionarAoCarrinho(produto)}
                            style={{ backgroundColor: 'var(--accent)' }}
                            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
                          >
                            <Plus className="h-4 w-4 shrink-0" />
                            <span>Adicionar</span>
                          </button>
                        ) : (
                          <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/15 bg-[#1C1C22] px-1.5">
                            <button
                              type="button"
                              onClick={() => alterarQuantidade(produto.id, -1)}
                              aria-label={`Diminuir quantidade de ${produto.nome}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-200 transition-colors hover:bg-zinc-800"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="font-mono text-sm font-semibold tabular-nums text-zinc-100">
                              {qtdNoCarrinho}
                            </span>
                            <button
                              type="button"
                              onClick={() => alterarQuantidade(produto.id, 1)}
                              aria-label={`Aumentar quantidade de ${produto.nome}`}
                              style={{ color: 'var(--accent)' }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-zinc-800"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* ====================================================================
          RODAPÉ DISCRETO
         ==================================================================== */}
      <footer className="border-t border-white/[0.08] bg-[#0B0B0D] px-4 py-6 text-center sm:px-6">
        <div className="space-y-1.5 text-xs text-zinc-500">
          <p>
            Cardápio digital 3D desenvolvido por{' '}
            <span className="font-medium text-zinc-300">{MENU_CONFIG.marcaRodape}</span>
          </p>
          <p>
            <a
              href="https://sketchfab.com/3d-models/burger-kings-avocado-whopper-e10435383cff495e822c706a40217b1f"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-zinc-300"
            >
              Modelo 3D &ldquo;Burger King&rsquo;s Avocado Whopper&rdquo; por seirogan, licença CC BY 4.0 (comprimido)
            </a>
          </p>
        </div>
      </footer>

      {/* ====================================================================
          MODAL DE VISUALIZAÇÃO 3D E REALIDADE AUMENTADA
         ==================================================================== */}
      {produto3D && (
        <ModalVisualizador3D
          produto={produto3D}
          onFechar={() => setProduto3D(null)}
          onAdicionar={adicionarAoCarrinho}
        />
      )}

      {/* ====================================================================
          GAVETA LATERAL DO CARRINHO + CHECKOUT WHATSAPP
         ==================================================================== */}
      {carrinhoAberto && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-sacola"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCarrinhoAberto(false);
          }}
        >
          <aside className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#111115] shadow-2xl">
            {/* Cabeçalho da sacola */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2
                  id="titulo-sacola"
                  className="font-display text-lg font-bold text-zinc-100"
                >
                  Sua sacola
                </h2>
                <p className="text-xs text-zinc-400 tabular-nums">
                  {totalItens === 0
                    ? 'Nenhum item adicionado ainda'
                    : `${totalItens} ${totalItens === 1 ? 'item' : 'itens'} selecionados`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCarrinhoAberto(false)}
                aria-label="Fechar sacola"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-200 transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Corpo rolável da sacola */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {carrinho.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#18181D] text-zinc-400">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <p className="font-display text-base font-semibold text-zinc-200">
                    Sua sacola está vazia
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-zinc-400">
                    Escolha seus hambúrgueres, combos ou porções favoritas no cardápio para enviar seu pedido pelo WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCarrinhoAberto(false)}
                    style={{ backgroundColor: 'var(--accent)' }}
                    className="mt-5 min-h-[44px] rounded-xl px-5 py-2.5 text-sm font-bold text-white"
                  >
                    Ver cardápio
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Lista de itens */}
                  <ul className="space-y-4">
                    {carrinho.map((item) => (
                      <li
                        key={item.produto.id}
                        className="rounded-xl border border-white/[0.08] bg-[#16161B] p-3.5"
                      >
                        <div className="flex gap-3">
                          <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10">
                            <VisualProduto
                              foto={item.produto.foto}
                              nome={item.produto.nome}
                              className="h-full w-full"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="truncate font-display text-sm font-bold text-zinc-100">
                                {item.produto.nome}
                              </h3>
                              <button
                                type="button"
                                onClick={() => removerItem(item.produto.id)}
                                aria-label={`Remover ${item.produto.nome}`}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-sm font-semibold tabular-nums text-zinc-200">
                                {formatarBRL(item.produto.preco * item.quantidade)}
                              </span>

                              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111115] p-0.5">
                                <button
                                  type="button"
                                  onClick={() => alterarQuantidade(item.produto.id, -1)}
                                  aria-label={`Diminuir ${item.produto.nome}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-200 hover:bg-zinc-800"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="min-w-[24px] text-center font-mono text-xs font-semibold tabular-nums text-zinc-100">
                                  {item.quantidade}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => alterarQuantidade(item.produto.id, 1)}
                                  aria-label={`Aumentar ${item.produto.nome}`}
                                  style={{ color: 'var(--accent)' }}
                                  className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-zinc-800"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Campo de observação por item */}
                        <div className="mt-3">
                          <label
                            htmlFor={`obs-${item.produto.id}`}
                            className="sr-only"
                          >
                            Observação para {item.produto.nome}
                          </label>
                          <input
                            id={`obs-${item.produto.id}`}
                            type="text"
                            value={item.observacao}
                            onChange={(e) =>
                              atualizarObservacao(item.produto.id, e.target.value)
                            }
                            placeholder="Observação (ex: sem cebola, ponto bem passado)"
                            className="w-full rounded-lg border border-white/10 bg-[#111115] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[var(--accent)] focus:outline-none"
                          />
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Formulário de entrega e pagamento */}
                  <form
                    id="form-checkout-whatsapp"
                    onSubmit={finalizarPedidoWhatsApp}
                    className="space-y-4 border-t border-white/10 pt-5"
                  >
                    <h3 className="font-display text-sm font-bold text-zinc-100">
                      Dados para entrega
                    </h3>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="cliente-nome"
                        className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                      >
                        <User className="h-3.5 w-3.5 text-zinc-400" />
                        <span>Seu nome *</span>
                      </label>
                      <input
                        id="cliente-nome"
                        type="text"
                        required
                        value={nomeCliente}
                        onChange={(e) => setNomeCliente(e.target.value)}
                        placeholder="Ex: Mariana Souza"
                        className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#16161B] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="cliente-endereco"
                        className="flex items-center gap-1.5 text-xs font-medium text-zinc-300"
                      >
                        <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                        <span>Endereço completo *</span>
                      </label>
                      <textarea
                        id="cliente-endereco"
                        required
                        rows={2}
                        value={enderecoCliente}
                        onChange={(e) => setEnderecoCliente(e.target.value)}
                        placeholder="Rua, número, complemento e bairro"
                        className="w-full rounded-xl border border-white/10 bg-[#16161B] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                        <Wallet className="h-3.5 w-3.5 text-zinc-400" />
                        <span>Forma de pagamento</span>
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(['Pix', 'Cartão na entrega', 'Dinheiro'] as FormaPagamento[]).map(
                          (metodo) => {
                            const selecionado = formaPagamento === metodo;
                            return (
                              <button
                                key={metodo}
                                type="button"
                                onClick={() => setFormaPagamento(metodo)}
                                style={
                                  selecionado
                                    ? {
                                        borderColor: 'var(--accent)',
                                        backgroundColor: 'rgba(255,106,0,0.12)',
                                      }
                                    : undefined
                                }
                                className={`min-h-[44px] rounded-xl border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                                  selecionado
                                    ? 'text-zinc-100'
                                    : 'border-white/10 bg-[#16161B] text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                {metodo === 'Cartão na entrega' ? 'Cartão' : metodo}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {formaPagamento === 'Dinheiro' && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="cliente-troco"
                          className="text-xs font-medium text-zinc-300"
                        >
                          Troco para quanto? (opcional)
                        </label>
                        <input
                          id="cliente-troco"
                          type="text"
                          value={trocoPara}
                          onChange={(e) => setTrocoPara(e.target.value)}
                          placeholder="Ex: R$ 100,00"
                          className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#16161B] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    )}

                    {erroFormulario && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
                      >
                        {erroFormulario}
                      </div>
                    )}

                    {ultimoLinkWhatsApp && (
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-200">
                        <div className="flex items-center gap-2 font-semibold">
                          <Check className="h-4 w-4 text-emerald-400" />
                          <span>Pedido pronto para enviar!</span>
                        </div>
                        <a
                          href={ultimoLinkWhatsApp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 font-semibold text-white underline underline-offset-4"
                        >
                          <span>Abrir no WhatsApp</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </form>
                </div>
              )}
            </div>

            {/* Rodapé fixo da sacola com resumo e botão Finalizar pedido */}
            {carrinho.length > 0 && (
              <div className="border-t border-white/10 bg-[#0D0D11] px-5 py-4">
                <div className="mb-3 space-y-1.5 text-sm">
                  <div className="flex justify-between text-zinc-400">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatarBRL(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Taxa de entrega</span>
                    <span className="tabular-nums">
                      {MENU_CONFIG.taxaEntrega > 0
                        ? formatarBRL(MENU_CONFIG.taxaEntrega)
                        : 'Grátis'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-white/[0.08] pt-2 text-base font-bold text-zinc-100">
                    <span>Total</span>
                    <span className="tabular-nums">{formatarBRL(totalFinal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="form-checkout-whatsapp"
                  style={{ backgroundColor: 'var(--accent)' }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Finalizar pedido</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
