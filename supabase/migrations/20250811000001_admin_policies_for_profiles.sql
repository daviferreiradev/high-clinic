-- Adicionar políticas especiais para o admin gerenciar todos os perfis
-- Permite que o admin (omatheusbertelli@gmail.com) veja todos os perfis

-- Política para permitir que o admin veja todos os perfis
CREATE POLICY "Admin can view all profiles"
    ON public.profiles FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.email = 'omatheusbertelli@gmail.com'
        )
    );

-- Política para permitir que o admin atualize todos os perfis
CREATE POLICY "Admin can update all profiles"
    ON public.profiles FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.email = 'omatheusbertelli@gmail.com'
        )
    );

-- Política para permitir que o admin exclua perfis
CREATE POLICY "Admin can delete all profiles"
    ON public.profiles FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.email = 'omatheusbertelli@gmail.com'
        )
    );

-- Política para permitir que o admin insira novos perfis
CREATE POLICY "Admin can insert all profiles"
    ON public.profiles FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.users.id = auth.uid() 
            AND auth.users.email = 'omatheusbertelli@gmail.com'
        )
    );
