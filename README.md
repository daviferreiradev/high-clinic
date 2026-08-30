## AMBIENTE

Projeto unico: **producao** `apmsbgwnnmbdzphrhmgf` (nao usamos mais Supabase local nem staging).

Link inicial (uma vez):

```
npx supabase unlink
supabase link --project-ref apmsbgwnnmbdzphrhmgf
```

## BANCO DE DADOS

```
supabase db push                     # aplica migrations no remoto
supabase db diff                     # gera migrations automaticamente
```

## EDGE FUNCTIONS

```
supabase functions deploy                          # deploya todas
supabase functions deploy <nome_da_funcao> --no-verify-jwt
supabase functions serve --env-file ./supabase/.env.local --no-verify-jwt   # teste local contra o remoto
```

Secrets das functions em producao:

```
supabase secrets list
supabase secrets set EVOLUTION_API_URL=... EVOLUTION_API_KEY=... EVOLUTION_WEBHOOK_SECRET=...
```

## DEPLOY

```
supabase db push
supabase functions deploy
```

## ATUALIZAR SUPABASE CLI

```
scoop update supabase
```

## DOCKER (Evolution API)

```
docker network connect supabase_network_apmsbgwnnmbdzphrhmgf evolution_api
```
