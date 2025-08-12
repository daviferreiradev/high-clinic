-- Corrigir políticas RLS do admin para usar auth.jwt() em vez de auth.users
-- Esta migração corrige o problema de "permission denied for table users"

-- Remover as políticas antigas que causam problemas
DROP POLICY IF EXISTS "Admin can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admin can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admin can delete all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admin can insert all profiles" ON public.profiles;

-- Criar novas políticas usando auth.jwt() que é mais seguro
-- Política para permitir que o admin veja todos os perfis
CREATE POLICY "Admin can view all profiles v2"
    ON public.profiles FOR SELECT
    USING (
        (auth.jwt() ->> 'email')::text = 'omatheusbertelli@gmail.com'
    );

-- Política para permitir que o admin atualize todos os perfis  
CREATE POLICY "Admin can update all profiles v2"
    ON public.profiles FOR UPDATE
    USING (
        (auth.jwt() ->> 'email')::text = 'omatheusbertelli@gmail.com'
    );

-- Política para permitir que o admin exclua perfis
CREATE POLICY "Admin can delete all profiles v2"
    ON public.profiles FOR DELETE
    USING (
        (auth.jwt() ->> 'email')::text = 'omatheusbertelli@gmail.com'
    );

-- Política para permitir que o admin insira novos perfis
CREATE POLICY "Admin can insert all profiles v2"
    ON public.profiles FOR INSERT
    WITH CHECK (
        (auth.jwt() ->> 'email')::text = 'omatheusbertelli@gmail.com'
    );
