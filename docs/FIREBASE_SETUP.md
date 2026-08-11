# Configurar o Firebase para o EnergyGuard

O sistema funciona **imediatamente em modo offline** (sem esta configuração),
guardando os dados em `localStorage` do browser. Este guia é para quando
quiser ligar um projeto Firebase real (persistência partilhada, várias
contas, dados reais de um dispositivo IoT).

## 1. Criar o projeto

1. Aceda a [console.firebase.google.com](https://console.firebase.google.com) e crie um novo projeto.
2. Em **Build → Authentication**, ative o método **Email/Password**.
3. Em **Build → Firestore Database**, crie a base de dados (modo produção).
4. Em **Configurações do projeto → Geral → Seus apps**, adicione uma app Web e copie o objeto `firebaseConfig`.

## 2. Ligar a app ao projeto

Edite `firebase/firebase-config.js` e substitua o objeto `firebaseConfig`
pelos valores copiados no passo anterior. Quando `apiKey` deixar de ser
`"SUA_API_KEY"`, o sistema deteta automaticamente que deve usar o Firebase
real (`EG_OFFLINE_MODE` passa a `false`) — nenhuma outra alteração é
necessária.

## 3. Publicar as Regras de Segurança

No Firebase Console → Firestore Database → Regras, cole o conteúdo de
`firebase/firestore.rules`, ou publique via CLI:

```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # aponte para o firestore.rules já existente
firebase deploy --only firestore:rules
```

## 4. Criar o primeiro utilizador administrador

Como as regras exigem que qualquer criação de utilizador seja feita por um
administrador já autenticado (ver `firestore.rules`), o **primeiro**
administrador deve ser criado manualmente:

1. Em Authentication → Users, adicione um utilizador com email/password.
2. Em Firestore, crie a coleção `users` e um documento com o **UID** desse
   utilizador (visível na lista de Authentication) contendo:

```json
{
  "email": "admin@suaempresa.mz",
  "nome": "Administrador",
  "role": "administrador"
}
```

3. Faça login normalmente em `index.html` — a partir daqui, pode criar os
   restantes utilizadores (supervisores/técnicos) diretamente em
   **Configurações → Utilizadores**.

## 5. Estrutura de coleções criadas pela aplicação

| Coleção | Descrição |
|---|---|
| `users` | Perfis (email, nome, role) |
| `pts` | Postos de Transformação |
| `leituras` | Leituras de energia (simuladas ou, no futuro, de dispositivos IoT) |
| `alertas` | Alertas gerados pelo motor de análise |
| `historico` | Registo imutável de operações |
| `configuracoes` | Documento único (`geral`) com as definições do sistema |

## 6. Emuladores locais (opcional)

Para desenvolver sem tocar no projeto de produção, descomente as linhas
`connectAuthEmulator` / `connectFirestoreEmulator` em `firebase-config.js`
e corra `firebase emulators:start`.
