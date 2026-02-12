-- =====================================================
-- MOZTOK - SCRIPT SQL PARA SUPABASE
-- =====================================================
-- Execute este script no SQL Editor do Supabase
-- Dashboard > SQL Editor > New Query

-- =====================================================
-- 1. CRIAR TABELA DE USUÁRIOS
-- =====================================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    avatar TEXT,
    bio TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso
CREATE POLICY "Usuários podem ver todos os perfis"
    ON public.users FOR SELECT
    USING (true);

CREATE POLICY "Usuários podem atualizar seu próprio perfil"
    ON public.users FOR UPDATE
    USING (auth.uid() = id);

CREATE POLICY "Usuários podem inserir seu próprio perfil"
    ON public.users FOR INSERT
    WITH CHECK (auth.uid() = id);

-- =====================================================
-- 2. CRIAR TABELA DE VÍDEOS
-- =====================================================
CREATE TABLE IF NOT EXISTS public.videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    video_url TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_videos_user_id ON public.videos(user_id);
CREATE INDEX idx_videos_created_at ON public.videos(created_at DESC);

-- Habilitar RLS
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Qualquer um pode ver vídeos"
    ON public.videos FOR SELECT
    USING (true);

CREATE POLICY "Usuários podem inserir seus próprios vídeos"
    ON public.videos FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem deletar seus próprios vídeos"
    ON public.videos FOR DELETE
    USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar seus próprios vídeos"
    ON public.videos FOR UPDATE
    USING (auth.uid() = user_id);

-- =====================================================
-- 3. CRIAR TABELA DE LIKES
-- =====================================================
CREATE TABLE IF NOT EXISTS public.likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, video_id) -- Um usuário só pode curtir uma vez
);

-- Índices
CREATE INDEX idx_likes_video_id ON public.likes(video_id);
CREATE INDEX idx_likes_user_id ON public.likes(user_id);

-- Habilitar RLS
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Qualquer um pode ver likes"
    ON public.likes FOR SELECT
    USING (true);

CREATE POLICY "Usuários podem curtir vídeos"
    ON public.likes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem remover seus likes"
    ON public.likes FOR DELETE
    USING (auth.uid() = user_id);

-- =====================================================
-- 4. CRIAR TABELA DE COMENTÁRIOS
-- =====================================================
CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_comments_video_id ON public.comments(video_id);
CREATE INDEX idx_comments_created_at ON public.comments(created_at DESC);

-- Habilitar RLS
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Qualquer um pode ver comentários"
    ON public.comments FOR SELECT
    USING (true);

CREATE POLICY "Usuários podem comentar"
    ON public.comments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem deletar seus próprios comentários"
    ON public.comments FOR DELETE
    USING (auth.uid() = user_id);

-- =====================================================
-- 5. CRIAR TABELA DE SEGUIDORES
-- =====================================================
CREATE TABLE IF NOT EXISTS public.followers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    follower_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    following_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(follower_id, following_id), -- Não pode seguir duas vezes
    CHECK (follower_id != following_id) -- Não pode seguir a si mesmo
);

-- Índices
CREATE INDEX idx_followers_follower_id ON public.followers(follower_id);
CREATE INDEX idx_followers_following_id ON public.followers(following_id);

-- Habilitar RLS
ALTER TABLE public.followers ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Qualquer um pode ver seguidores"
    ON public.followers FOR SELECT
    USING (true);

CREATE POLICY "Usuários podem seguir outros"
    ON public.followers FOR INSERT
    WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Usuários podem deixar de seguir"
    ON public.followers FOR DELETE
    USING (auth.uid() = follower_id);

-- =====================================================
-- 6. CRIAR FUNÇÕES ÚTEIS
-- =====================================================

-- Função para contar likes de um vídeo
CREATE OR REPLACE FUNCTION get_video_likes_count(video_uuid UUID)
RETURNS INTEGER AS $$
    SELECT COUNT(*)::INTEGER
    FROM public.likes
    WHERE video_id = video_uuid;
$$ LANGUAGE SQL STABLE;

-- Função para verificar se usuário curtiu vídeo
CREATE OR REPLACE FUNCTION user_liked_video(video_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS(
        SELECT 1
        FROM public.likes
        WHERE video_id = video_uuid AND user_id = user_uuid
    );
$$ LANGUAGE SQL STABLE;

-- Função para contar comentários de um vídeo
CREATE OR REPLACE FUNCTION get_video_comments_count(video_uuid UUID)
RETURNS INTEGER AS $$
    SELECT COUNT(*)::INTEGER
    FROM public.comments
    WHERE video_id = video_uuid;
$$ LANGUAGE SQL STABLE;

-- =====================================================
-- 7. CONFIGURAR REALTIME
-- =====================================================

-- Habilitar realtime para todas as tabelas
ALTER PUBLICATION supabase_realtime ADD TABLE public.likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.followers;

-- =====================================================
-- 8. DADOS DE EXEMPLO (OPCIONAL)
-- =====================================================

-- Você pode inserir alguns usuários e vídeos de teste aqui
-- após criar sua primeira conta através da aplicação

-- =====================================================
-- FIM DO SCRIPT
-- =====================================================

-- Para verificar se tudo foi criado corretamente:
-- SELECT tablename FROM pg_tables WHERE schemaname = 'public';
