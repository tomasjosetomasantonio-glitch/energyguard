# Integração futura com um dispositivo IoT real

O EnergyGuard já está preparado para receber dados reais de um dispositivo
eletrónico (ESP32, Arduino + módulo de rede, Raspberry Pi, etc.) instalado
no Posto de Transformação, **sem alterar nenhuma página, componente ou
serviço além do `DataService`**.

## Contrato de dados

Qualquer fonte de dados — simulada (hoje) ou um dispositivo físico
(no futuro) — deve produzir leituras com este formato, definido em
`services/dataService.js#criarLeituraVazia`:

```json
{
  "ptId": "id_do_pt",
  "timestamp": "2026-08-02T10:15:00.000Z",
  "energiaDistribuida": 128.4,
  "energiaContabilizada": 119.7,
  "perdasTecnicas": 2.5,
  "perdasNaoTecnicas": 6.2,
  "eventos": {
    "falhaContador": false,
    "avariaRede": false,
    "sobrecarga": false,
    "interrupcao": false
  }
}
```

## Como ligar um dispositivo real

A forma recomendada é **não** dar ao dispositivo acesso direto ao Firestore.
Em vez disso:

1. Criar uma **Cloud Function HTTP** (ou outro pequeno serviço de backend)
   que recebe o payload do dispositivo (via HTTPS/MQTT-bridge), valida-o, e
   chama a mesma lógica que hoje está em `dataService.submeterLeitura()`
   (adaptada para Node.js, reaproveitando `analysisEngine.js`, que é JS
   puro e portável).
2. O dispositivo autentica-se com uma chave de API ou um token de curta
   duração — nunca com as credenciais de um utilizador humano.
3. A função grava a leitura na coleção `leituras` exatamente com o mesmo
   formato acima. A partir desse momento, o dashboard, os gráficos, os
   alertas e os relatórios passam a refletir os dados reais **sem qualquer
   alteração de código no frontend**, porque todos consomem
   `dataService.listarLeituras()` / `dataService.subscreverLeituras()`.

## Alterações a evitar

- Não aceder à coleção `leituras` diretamente das páginas — usar sempre
  `services/dataService.js`.
- Não duplicar a lógica de classificação (`normal`/`atencao`/
  `irregularidade`/`critica`) fora de `services/analysisEngine.js`.
- Manter os nomes dos campos do contrato de dados exatamente como acima,
  para que os relatórios e gráficos continuem a funcionar sem alterações.

## Sugestão de hardware (referência)

| Componente | Função |
|---|---|
| ESP32 / Raspberry Pi | Leitura dos sensores de corrente/tensão no PT |
| Módulo de comunicação (Wi-Fi/GSM) | Envio periódico dos dados para a Cloud Function |
| Sensor de corrente (ex.: transformador de corrente) | Medição da energia distribuída no PT |

Esta secção é apenas indicativa — a escolha final de hardware está fora do
âmbito desta aplicação web.
