# Supervisório de Linha de Produção Inteligente

**TCC — Engenharia Mecatrônica**

> 🏆 **Nota 10/10** — Trabalho de Conclusão de Curso em Engenharia Mecatrônica (UniCesumar, 2026).

## Resultados do experimento

Simulação por eventos discretos (passo de 100 ms) de uma linha seriada de 6 estações, com buffers finitos, desgaste mecânico, balanço térmico e curva P-F, comparando três estratégias de manutenção em 1 hora de produção simulada:

| Estratégia | OEE | Disponibilidade | MTBF | Custo por peça conforme |
| --- | --- | --- | --- | --- |
| Corretiva | 60,9% | 72,4% | 94,7 s | R$ 13,27 |
| Preventiva | 78,4% | 86,8% | 156,5 s | R$ 8,93 |
| **Preditiva (curva P-F)** | **87,4%** | **94,2%** | **224,3 s** | **R$ 6,90** |

A manutenção preditiva atingiu o patamar de classe mundial de OEE (≥85%) e reduziu o custo operacional total em 31,4% frente à corretiva.

Sistema de supervisão, controle e monitoramento de uma linha de produção simulada, com dashboard em tempo real estilo NOC (Network Operations Center).

## Conceito

Simulação de uma linha de produção de biscoitos com 6 estações automatizadas:

```
⚗️ Mistura → 🔧 Modelagem → 🔥 Forno → ❄️ Resfriamento → 📦 Embalagem → 🤖 Paletização
```

Cada estação possui um robô/atuador específico com parâmetros reais de engenharia (ciclo, temperatura, falhas). O dashboard exibe métricas em tempo real: OEE, Disponibilidade, Performance, Qualidade, Throughput e Takt Time.

## Funcionalidades

- **Simulação 2D** da linha de produção com produtos animados
- **Dashboard NOC** com KPIs em tempo real
- **Gráfico de histórico** (OEE e Throughput nos últimos 60 pontos)
- **Indicador circular de OEE** com classificação (Mundo Classe / Aceitável / Crítico)
- **Painel de estações** com status individual (Operando/Parado/Falha)
- **Injeção de falhas** manual para simular cenários de manutenção
- **Controle de velocidade** da linha (0.25x a 4x)
- **Sistema de alertas** em tempo real com severidade (info/warning/critical)
- **Persistência opcional** no Firebase Firestore

## Stack

| Categoria | Tecnologia |
|-----------|-----------|
| Framework | React 19 + TypeScript |
| Build | Vite 6 |
| Estilo | Tailwind CSS 4 |
| Estado | Zustand 5 |
| Gráficos | Chart.js 4 + react-chartjs-2 |
| 3D (futuro) | Three.js + @react-three/fiber |
| Ícones | Lucide React |
| Backend | Firebase (Firestore + Hosting) |
| Validação | Zod |
| Datas | date-fns |

## Como Rodar

```bash
# Instalar dependências
npm install

# Iniciar dev server
npm run dev

# Build de produção
npm run build
```

## Firebase (Opcional)

Para ativar a persistência, copie `.env.example` para `.env` e preencha com as credenciais do seu projeto Firebase:

```bash
cp .env.example .env
```

Depois faça deploy com:

```bash
firebase deploy
```

## Arquitetura

```
src/
├── simulation/        # Motor de simulação (game loop, classes, lógica)
├── store/             # Estado global (Zustand)
├── components/
│   ├── dashboard/     # Painéis de métricas e monitoramento
│   ├── factory-view/  # Renderização 2D da fábrica
│   ├── controls/      # Painéis de controle e injeção de falhas
│   └── ui/            # Componentes base reutilizáveis
├── services/          # Firebase e serviços externos
├── hooks/             # Hooks personalizados
├── lib/               # Constantes e funções de cálculo
└── types/             # Tipos e interfaces compartilhados
```

## Métricas de Engenharia

| Métrica | Descrição |
|---------|-----------|
| **OEE** | Overall Equipment Effectiveness (Disponibilidade × Performance × Qualidade) |
| **Disponibilidade** | Tempo operacional / Tempo planejado |
| **Performance** | (Ciclo ideal × Produzido) / Tempo operacional |
| **Qualidade** | 1 − (Defeitos / Total produzido) |
| **Takt Time** | Tempo disponível / Demanda |
| **Throughput** | Unidades produzidas por minuto |

## Melhorias Futuras

- [ ] Renderização 3D com Three.js / React Three Fiber
- [ ] Modelos 3D das estações e robôs (Blender + glTF)
- [ ] Autenticação com Firebase Auth
- [ ] Múltiplas receitas/produtos (biscoito, pão, etc.)
- [ ] Relatórios diários com exportação PDF
- [ ] Notificações push para falhas críticas
- [ ] Modo manual com controle individual de cada estação
- [ ] Integração com IoT real (ESP32/ Arduino)
