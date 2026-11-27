# Funcionamento, problemática e coleta de dados

## 1. Visão geral

O projeto **Supervisório de Linha de Produção Inteligente** é um ambiente de simulação de uma linha de fabricação de biscoitos. Ele reproduz o fluxo de seis estações, acompanha o comportamento dos equipamentos e calcula indicadores de produção, eficiência, qualidade, manutenção e custos.

**Importante:** a versão atual é uma simulação computacional. Os valores de temperatura, desgaste, consumo, falhas e produção são gerados pelo motor de simulação; não são leituras de sensores físicos nem dados coletados diretamente de uma fábrica real.

## 2. Problemática

Em uma linha de produção, acompanhar apenas a quantidade final produzida não é suficiente para avaliar o desempenho do processo. Paradas, falhas, gargalos entre estações, variações de temperatura, desgaste dos equipamentos e descarte de peças podem reduzir a produtividade e elevar os custos.

Sem uma visão integrada dessas ocorrências, torna-se mais difícil identificar onde estão as perdas, entender suas causas e comparar estratégias de manutenção.

O projeto propõe um supervisório que centraliza o acompanhamento da linha simulada e permite observar como eventos operacionais afetam os indicadores. A simulação também permite reproduzir cenários de falha e manutenção sem interferir em equipamentos reais.

### Objetivo

Monitorar o fluxo produtivo e transformar os estados simulados das estações em informações úteis para análise, por meio de indicadores como OEE, disponibilidade, performance, qualidade, throughput, takt time, consumo de energia, desgaste, MTBF, MTTR e custos.

## 3. Etapas da linha de produção

O fluxo produtivo é composto por seis estações:

1. **Mistura:** prepara e homogeneíza os ingredientes.
2. **Modelagem:** dá forma à massa.
3. **Forno:** realiza o cozimento, com acompanhamento de temperatura.
4. **Resfriamento:** reduz a temperatura do produto após o forno.
5. **Embalagem:** realiza a etapa de acondicionamento.
6. **Paletização:** representa a etapa final e contabiliza os produtos bons concluídos.

Entre as estações existem buffers intermediários com capacidade máxima de três produtos. Quando a próxima estação está parada, em falha ou com o buffer cheio, a estação anterior pode ficar bloqueada. Esse mecanismo representa a propagação de gargalos ao longo da linha.

## 4. Fluxograma geral do funcionamento

```mermaid
flowchart TD
    A([Início]) --> B[Inicializar estado da simulação e seis estações]
    B --> C[Operador configura velocidade, parâmetros e manutenção]
    C --> D[Iniciar simulação]
    D --> E[Loop de atualização por requestAnimationFrame]
    E --> F[Motor tickSimulation atualiza o estado]
    F --> G[Gerar produtos na entrada da linha]
    G --> H[Mistura]
    H --> I[Modelagem]
    I --> J[Forno]
    J --> K[Resfriamento]
    K --> L[Embalagem]
    L --> M[Paletização]
    M --> N[Atualizar produção, rejeições, desgaste, energia e tempos]
    N --> O[Calcular indicadores e atualizar histórico]
    O --> P[Detectar falhas, bloqueios e necessidade de manutenção]
    P --> Q[Atualizar alertas, eventos e dashboard]
    Q --> R{Simulação continua?}
    R -- Sim --> E
    R -- Não --> S([Simulação pausada ou encerrada])
```

## 5. Fluxo de processamento de cada produto

O motor cria produtos em intervalos de simulação e os insere no buffer da primeira estação, respeitando a capacidade disponível. Cada estação retira um produto do buffer, executa seu ciclo e avalia a qualidade ao final do processamento.

```mermaid
flowchart TD
    A[Temporizador de geração atinge o intervalo] --> B{Entrada disponível?}
    B -- Não --> C[Aguardar próximo ciclo]
    B -- Sim --> D[Criar produto e inserir no buffer da Mistura]
    D --> E[Estação retira produto e executa o ciclo]
    E --> F[Atualizar temperatura, desgaste e estado]
    F --> G{Ocorreu falha ou manutenção?}
    G -- Sim --> H[Interromper processamento e contabilizar parada]
    H --> I[Recuperar equipamento]
    I --> E
    G -- Não --> J[Avaliar qualidade da peça]
    J --> K{Peça aprovada?}
    K -- Não --> L[Registrar rejeição e retirar peça da linha]
    K -- Sim --> M{É a última estação?}
    M -- Não --> N{Próxima estação pode receber?}
    N -- Sim --> O[Transferir produto para o buffer seguinte]
    N -- Não --> P[Manter produto e sinalizar bloqueio]
    P --> N
    O --> E
    M -- Sim --> Q[Contabilizar produto bom concluído]
    L --> R([Atualizar indicadores])
    Q --> R
    C --> A
```

## 6. Como os dados são gerados e coletados

A coleta, nesta versão, ocorre dentro do próprio motor de simulação. Não há aquisição por CLP, Arduino, ESP32, sensores ou dispositivos industriais conectados.

### 6.1 Geração e atualização dos dados

1. O hook `useSimulation` inicia um loop com `requestAnimationFrame` enquanto a simulação está em execução.
2. A diferença de tempo entre quadros (`deltaMs)) é enviada à ação `tick` da store Zustand.
3. A store chama `tickSimulation(state, deltaMs)`, que retorna um novo estado da simulação.
4. O motor atualiza o estado de cada estação, os produtos em processamento e nos buffers, os ciclos, temperaturas, desgaste, falhas, paradas, manutenção, energia e custos.
5. Ao concluir o ciclo de uma estação, a função `rollQuality` sorteia a aprovação da peça com base na taxa de defeito da estação, desgaste e condições de temperatura.
6. Os produtos aprovados seguem para a próxima estação. Os reprovados são contabilizados como rejeição e deixam o fluxo.

O tempo aplicado ao motor considera o multiplicador de velocidade configurado na interface. Portanto, os tempos apresentados pertencem ao relógio da simulação, não necessariamente ao tempo real decorrido.

### 6.2 Variáveis acompanhadas

| Grupo | Dados acompanhados | Origem |
|---|---|---|
| Produção | Produtos processados, peças boas e rejeitadas | Contadores atualizados durante os ciclos |
| Estado operacional | Operando, ociosa, parada, em falha, manutenção e bloqueio | Máquina de estados de cada estação |
| Processo | Temperatura, tempo de ciclo e progresso do ciclo | Regras simuladas por tipo de estação |
| Manutenção | Desgaste, falhas, manutenções e tempos de reparo | Regras de desgaste, falha e manutenção |
| Energia | Potência instantânea e consumo acumulado | Potência configurada por estação e tempo simulado |
| Custos | Energia, manutenção, descarte e inatividade | Cálculos do motor com valores parametrizados |
| Rastreabilidade | Histórico de passagem e aprovação por estação | Histórico associado a cada produto |

### 6.3 Falhas, desgaste e manutenção

- O desgaste aumenta ao final dos ciclos de processamento.
- A probabilidade de falha considera a chance-base, o desgaste e o atraso de manutenção.
- As falhas são selecionadas entre ocorrências plausíveis para cada tipo de estação.
- A manutenção pode ser acionada manualmente ou pelas regras automáticas/programadas configuradas.
- A manutenção preventiva reduz o desgaste; falhas geram tempo de reparo e custo corretivo.
- Quando uma estação fica indisponível ou seu buffer seguinte está cheio, o bloqueio pode se propagar para as estações anteriores.

Esses eventos são registrados no histórico da estação e podem gerar alertas no supervisório.

## 7. Cálculo dos indicadores

Os indicadores globais são calculados a partir dos estados das seis estações pela função `calculateMetrics`.

- **Disponibilidade:** média da proporção de tempo não contabilizado como parada em cada estação.
- **Performance:** média da relação entre ciclos ideais executados e tempo decorrido de cada estação, limitada a 100% por estação.
- **Qualidade:** peças boas concluídas na paletização divididas pela soma de peças boas e rejeitadas contabilizadas.
- **OEE:** produto entre disponibilidade, performance e qualidade.
- **Throughput:** quantidade de produtos bons concluídos por minuto de tempo simulado.
- **Takt time:** tempo equivalente por unidade, calculado a partir do throughput (`60 / throughput`).

As fórmulas e regras implementadas devem ser consideradas ao interpretar os resultados: por exemplo, disponibilidade e performance são médias entre estações, enquanto a produção boa é contabilizada na paletização.

## 8. Armazenamento e persistência

O estado operacional e os indicadores são mantidos em stores Zustand durante a execução da aplicação. O histórico de OEE e throughput mantém até 60 pontos, adicionando um ponto quando o total produzido muda. O histórico de produtos concluídos é limitado às últimas 100 peças.

O repositório também contém arquivos JSON na pasta `Resultados/`, com registros de cenários e resultados de simulação. Esses arquivos são resultados armazenados no próprio repositório, não uma coleta automática contínua.

Embora existam configuração e inicialização do Firebase/Firestore e um hook chamado `useFirebaseSync`, o hook atualmente não executa gravação no Firestore. Assim, não se deve afirmar que os dados estão sendo persistidos automaticamente na nuvem na versão atual.

## 9. Limitações e possibilidade de evolução

A simulação permite comparar cenários e estudar relações entre falhas, manutenção, qualidade e produtividade, mas não substitui medições reais. As probabilidades, temperaturas, tempos, potências e custos são parâmetros do modelo e precisam ser calibrados com dados de processo para representar uma instalação específica.

Uma evolução possível é integrar sensores e controladores industriais, definir um protocolo de comunicação, validar e registrar as leituras com data/hora, identificar a origem de cada medição e armazenar os dados em uma base histórica. Essa integração não faz parte da coleta implementada atualmente.

## 10. Principais arquivos do projeto

| Arquivo | Responsabilidade |
|---|---|
| `src/simulation/engine.ts` | Motor da simulação, processamento, falhas, manutenção e custos |
| `src/simulation/types.ts` | Estruturas de dados da simulação |
| `src/hooks/useSimulation.ts` | Loop de execução, atualização de métricas e detecção de eventos |
| `src/store/factory-store.ts` | Estado global e comandos de controle da fábrica |
| `src/store/metrics-store.ts` | Atualização dos indicadores e histórico |
| `src/lib/calculations.ts` | Fórmulas dos indicadores globais |
| `src/store/alert-store.ts` | Alertas operacionais |
| `src/store/station-history-store.ts` | Linha do tempo de eventos por estação |
| `Resultados/` | Arquivos JSON com resultados de cenários simulados |

## 11. Síntese

O sistema simula a transformação de matéria-prima em produtos acabados por seis etapas sequenciais. Durante essa execução, o motor gera e atualiza variáveis de processo, produção e manutenção. Essas informações são consolidadas em indicadores e apresentadas em um dashboard de supervisão, permitindo analisar perdas, gargalos e efeitos de diferentes condições operacionais.

A coleta atual é **sintética e baseada em simulação**. Essa distinção é essencial para apresentar corretamente a metodologia e não confundir resultados computacionais com medições de uma linha industrial real.
