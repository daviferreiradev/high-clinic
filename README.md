## API BACKEND
supabase start
supabase stop

## SUPABASE LINK 
npx supabase unlink

### STG
supabase link --project-ref uiiqqlcxrasinmkoimyi

### PRD
supabase link --project-ref apmsbgwnnmbdzphrhmgf

## BANCO DE DADOS
supabase db reset
supabase functions deploy --no-verify-jwt
supabase functions deploy <nome_da_funcao> --no-verify-jwt
supabase db push
supabase db diff (gerar migrations automaticamente)


## EDGE FUNCTIONS
supabase functions serve
supabase functions serve --no-verify-jwt
supabase functions serve --env-file ./supabase/.env.local --no-verify-jwt


## ATUALIZAR SUPABASE
scoop update supabase


## DOCKER
docker network connect supabase_network_apmsbgwnnmbdzphrhmgf evolution_api


## DEPLOY
supabase db push
supabase functions deploy


## FORÇAR REMOÇÃO CONTAINER DOCKER LOCAL
docker ps -a
docker rm -f $(docker ps -a -q --filter "name=apmsbgwnnmbdzphrhmgf")

docker rm -f $(docker ps -a -q --filter "name=high-clinic")