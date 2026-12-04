# BancaTCC

Sistema de Agendamento de Banca de TCC e Postagem do PDF.

O aluno cadastra o TCC e envia o PDF. O orientador aprova a versão que vai para a banca. O aluno solicita a banca escolhendo os membros, a data, o horário e a sala. O coordenador confirma, reagenda ou cancela. No dia da defesa, cada membro registra a nota e o parecer, e o sistema calcula a nota final e o resultado.

## Integrantes

- Lavínia Maria Moreira Silva

## Tecnologias

React (Vite), TypeScript em modo `strict`, React Router, Bootstrap 5 e JSON Server 0.17.4.

## Como executar

Requisito: Node.js 20 ou superior.

```bash
npm install
npm run api
npm run dev
```

Use dois terminais: `npm run api` sobe a API em `http://localhost:3001` e `npm run dev` sobe a aplicação em `http://localhost:5173`.

Para conferir a compilação: `npm run build`.

## Usuários de teste

A senha de todos é `123`.

| Perfil      | Nome            | E-mail                  | Situação nos dados de teste                     |
|-------------|-----------------|-------------------------|-------------------------------------------------|
| Aluno       | Ana Souza       | ana@univ.edu.br         | TCC agendado, com banca confirmada              |
| Aluno       | Bruno Alves     | bruno@univ.edu.br       | TCC apto para banca, com banca solicitada       |
| Aluno       | Gabriela Nunes  | gabriela@univ.edu.br    | TCC cadastrado, para testar o envio do PDF      |
| Professor   | Carlos Lima     | carlos@univ.edu.br      | Orientador da Ana e da Gabriela                 |
| Professor   | Daniela Rocha   | daniela@univ.edu.br     | Avaliadora na banca da Ana                      |
| Professor   | Eduardo Martins | eduardo@univ.edu.br     | Orientador do Bruno                             |
| Professor   | Fernanda Dias   | fernanda@externo.com.br | Membro externo, avaliadora na banca da Ana      |
| Coordenador | Helena Costa    | helena@univ.edu.br      | Coordenadora do curso                           |

## Funcionalidades por perfil

**Aluno**
- Meu TCC: cadastra título, resumo, palavras-chave, orientador, coorientador e período.
- Enviar PDF: envia uma nova versão do PDF e acompanha o histórico de versões.
- Solicitar banca: escolhe os membros, a data, o horário, a modalidade e a sala ou o link, e acompanha o resultado.

**Professor**
- Orientações: vê os TCCs que orienta e aprova ou rejeita as versões enviadas.
- Avaliar bancas: registra a nota, o parecer e se exige correções nas bancas confirmadas de que participa.

**Coordenador**
- Agenda de bancas: lista as bancas com filtro por status e confirma, reagenda ou cancela.
- Salas, Períodos e Professores: cadastro completo (incluir, editar e excluir).

## Roteiro de demonstração

1. Entre como **Gabriela**, abra "Enviar PDF" e envie um PDF.
2. Entre como **Carlos**, abra "Orientações" e aprove a versão. O TCC passa para `APTO_BANCA`.
3. Entre como **Gabriela**, abra "Solicitar banca" e preencha o formulário. Para ver o conflito de sala, escolha a Sala 101 em 08/12/2026 às 10:30.
4. Entre como **Helena**, abra "Agenda de bancas" e confirme a banca.
5. Entre com cada membro titular (presidente e avaliadores), abra "Avaliar bancas" e registre a avaliação. Depois da última, o sistema calcula a nota final e o resultado.
6. Entre como **Gabriela** e veja o resultado em "Solicitar banca" e em "Meu TCC".

A banca da Ana já está confirmada: basta entrar como Carlos, Daniela e Fernanda para avaliá-la.

## Requisitos implementados

- [x] RF01 - Login
- [x] RF02 - Manter salas
- [x] RF03 - Manter períodos letivos
- [x] RF04 - Manter professores
- [x] RF05 - Cadastrar TCC
- [x] RF06 - Enviar PDF
- [x] RF07 - Validar arquivo
- [x] RF08 - Histórico de versões
- [x] RF09 - Aprovar ou rejeitar PDF
- [x] RF10 - Solicitar banca
- [x] RF11 - Verificar conflito de sala
- [x] RF12 - Agenda de bancas
- [x] RF13 - Registrar avaliação
- [x] RF14 - Calcular resultado
- [ ] RF15 - Disponibilidade do professor (bônus)
- [ ] RF16 - Gerar ata (bônus)
- [ ] RF17 - Notificações (bônus)
- [ ] RF18 - Painel inicial (bônus)

## Regras de negócio

- **Arquivo:** aceita apenas PDF de até 20 MB.
- **Aprovação:** aprovar uma versão de pré-banca muda o TCC para `APTO_BANCA`, e só um TCC nesse status pode solicitar banca.
- **Conflito de sala:** a mesma sala não pode ter duas bancas com horários sobrepostos. Bancas canceladas não contam.
- **Ciclo da banca:** confirmar muda o TCC para `AGENDADO`. Cancelar devolve o TCC para `APTO_BANCA`, e o aluno pode solicitar outra banca. Uma banca reagendada precisa ser confirmada de novo antes da avaliação.
- **Resultado:** a nota final é a média dos membros titulares (presidente e avaliadores); o suplente não avalia.
  - `REPROVADO` se a média for menor que 6,0.
  - `APROVADO_COM_RESSALVAS` se a média for 6,0 ou mais e algum titular exigir correções. Nesse caso, o prazo de correções é de 30 dias após a banca.
  - `APROVADO` nos demais casos.
- **Fim da banca:** quando o último titular avalia, a banca passa para `REALIZADA` e o TCC recebe o resultado.

## Estrutura do projeto

```
src/
├── components/   componentes visuais reutilizáveis, sem acesso à API
├── models/       interfaces, tipos de união e regras puras (regrasBanca.ts)
├── pages/        telas, que usam os services e controlam o estado
├── services/     funções tipadas de acesso ao JSON Server
├── App.tsx       rotas protegidas por perfil
└── main.tsx
```

## Observações

- **PDF:** o JSON Server não armazena arquivos. Cada versão guarda os metadados do PDF (nome, tamanho, tipo, versão, data e hash SHA-256 calculado no navegador).
- **Banca remota:** é gravada sem o campo `salaId`, porque no JSON Server 0.17 um `salaId: null` faz qualquer exclusão retornar erro 500. Pelo mesmo motivo, a aplicação não usa `_expand=sala` e busca as salas separadamente.
- **Exclusões:** o JSON Server apaga em cascata os registros que apontam para o item excluído. Por isso, as telas impedem excluir sala, período ou professor que esteja em uso.
- **Pedido de correções:** a avaliação tem o campo `exigeCorrecoes`, que não está no MER. Ele é necessário para o RF14 decidir entre `APROVADO` e `APROVADO_COM_RESSALVAS`.
