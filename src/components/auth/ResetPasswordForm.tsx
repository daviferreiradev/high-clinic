import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Eye, EyeOff } from "lucide-react";

export const ResetPasswordForm = () => {
    const [loading, setLoading] = useState(false);
    const [initializing, setInitializing] = useState(true);
    const [canReset, setCanReset] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const { toast } = useToast();
    const navigate = useNavigate();

    // Utilitário para extrair parâmetros tanto do hash (#) quanto da query (?).
    const urlParams = useMemo(() => {
        const url = new URL(window.location.href);
        const searchParams = url.searchParams;
        const hash = url.hash.startsWith("#") ? url.hash.substring(1) : url.hash;
        const hashParams = new URLSearchParams(hash);
        const get = (key: string) => searchParams.get(key) || hashParams.get(key);
        return {
            type: get("type"),
            access_token: get("access_token"),
            refresh_token: get("refresh_token"),
            token_hash: get("token_hash"),
            code: get("code"), // compatibilidade futura
        } as Record<string, string | null>;
    }, []);

    // Limpa o URL após processar os parâmetros sensíveis.
    const cleanSensitiveParamsFromUrl = () => {
        try {
            const url = new URL(window.location.href);
            url.hash = ""; // remove fragmento com tokens
            ["access_token", "refresh_token", "token_hash", "type", "code"].forEach((k) => {
                url.searchParams.delete(k);
            });
            window.history.replaceState({}, document.title, url.toString());
        } catch {
            // ignore URL cleanup failures
        }
    };

    // Inicializa a sessão de recuperação de senha de forma resiliente.
    useEffect(() => {
        let unsub: (() => void) | null = null;

        const init = async () => {
            // 1) Se vier token_hash na URL, use verifyOtp para abrir a sessão de recovery.
            if (urlParams.token_hash && (urlParams.type === "recovery" || !urlParams.type)) {
                const { error } = await supabase.auth.verifyOtp({
                    type: "recovery",
                    token_hash: urlParams.token_hash,
                });
                if (error) {
                    toast({
                        title: "Link inválido ou expirado",
                        description: error.message,
                        variant: "destructive",
                    });
                    setInitializing(false);
                    cleanSensitiveParamsFromUrl();
                    return;
                }
                // verifyOtp bem-sucedido cria sessão de recuperação
                setCanReset(true);
                setInitializing(false);
                cleanSensitiveParamsFromUrl();
                return;
            }

            // 2) Caso padrão: links com #access_token&type=recovery.
            //    O supabase-js detecta automaticamente via detectSessionInUrl (padrão: true)
            //    e dispara onAuthStateChange com PASSWORD_RECOVERY.
            const { data: subData } = supabase.auth.onAuthStateChange((event) => {
                if (event === "PASSWORD_RECOVERY") {
                    setCanReset(true);
                    setInitializing(false);
                    cleanSensitiveParamsFromUrl();
                }
            });
            unsub = () => subData.subscription.unsubscribe();

            // 3) Fallback: se já existir sessão ativa, permitimos o reset.
            const { data } = await supabase.auth.getSession();
            if (data.session) {
                setCanReset(true);
                setInitializing(false);
                cleanSensitiveParamsFromUrl();
            } else {
                setInitializing(false);
            }
        };

        init();

        return () => {
            if (typeof unsub === "function") unsub();
        };
    }, [toast, urlParams.token_hash, urlParams.type]);

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            toast({
                title: "Senhas não coincidem",
                description: "As senhas digitadas não são iguais.",
                variant: "destructive",
            });
            return;
        }

        if (password.length < 6) {
            toast({
                title: "Senha muito curta",
                description: "A senha deve ter pelo menos 6 caracteres.",
                variant: "destructive",
            });
            return;
        }

        setLoading(true);

        try {
            // Garante que temos uma sessão válida (recovery ou já logada)
            let { data: sessionData } = await supabase.auth.getSession();
            if (!sessionData.session && urlParams.token_hash) {
                // Tenta novamente verificar o token_hash justo antes do update
                const { error: verifyErr } = await supabase.auth.verifyOtp({
                    type: "recovery",
                    token_hash: urlParams.token_hash,
                });
                if (verifyErr) {
                    toast({
                        title: "Falha ao validar o link",
                        description: verifyErr.message,
                        variant: "destructive",
                    });
                    setLoading(false);
                    return;
                }
                sessionData = (await supabase.auth.getSession()).data;
            }

            if (!sessionData.session) {
                toast({
                    title: "Sessão inválida",
                    description:
                        "Não foi possível validar seu link de recuperação. Abra o link do e-mail novamente e tente de novo.",
                    variant: "destructive",
                });
                setLoading(false);
                return;
            }

            const { error } = await supabase.auth.updateUser({
                password: password,
            });

            if (error) {
                // A validação do token inválido ou expirado acontece aqui,
                // no momento do envio, que é o correto.
                toast({
                    title: "Erro ao redefinir senha",
                    description: error.message,
                    variant: "destructive",
                });
            } else {
                toast({
                    title: "Senha redefinida com sucesso!",
                    description:
                        "Sua senha foi alterada. Você já está logado no sistema.",
                });
                navigate("/");
            }
        } catch (error) {
            console.error("Error updating password:", error);
            toast({
                title: "Erro inesperado",
                description: "Ocorreu um erro inesperado. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center mb-4">
                        <img
                            src="/high-clinic-white.svg"
                            alt="HighClinic Logo"
                            className="h-8 w-8 mr-3"
                        />
                        <h1 className="text-2xl font-bold gradient-text">
                            HighClinic
                        </h1>
                    </div>
                </div>

                <Card className="shadow-elevated">
            <CardHeader className="space-y-1">
                        <CardTitle className="text-2xl text-center">
                            Nova Senha
                        </CardTitle>
                        <CardDescription className="text-center">
                {initializing
                ? "Verificando link de recuperação..."
                : canReset
                ? "Digite sua nova senha para acessar o sistema"
                : "Não foi possível validar o link. Reabra o link do e-mail."}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
            {/* Renderiza o formulário apenas quando a sessão de recovery está pronta */}
                        <form
                            onSubmit={handleResetPassword}
                            className="space-y-4"
                        >
                            <div className="space-y-2">
                                <Label htmlFor="password">Nova Senha</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        placeholder="Digite sua nova senha"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        required
                                        minLength={6}
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="confirmPassword">
                                    Confirmar Nova Senha
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="confirmPassword"
                                        type={
                                            showConfirmPassword
                                                ? "text"
                                                : "password"
                                        }
                                        placeholder="Confirme sua nova senha"
                                        value={confirmPassword}
                                        onChange={(e) =>
                                            setConfirmPassword(e.target.value)
                                        }
                                        required
                                        minLength={6}
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                !showConfirmPassword
                                            )
                                        }
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </div>

                            <div className="flex flex-col space-y-2">
                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={loading || initializing || !canReset}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Redefinindo...
                                        </>
                                    ) : (
                                        "Redefinir Senha"
                                    )}
                                </Button>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => navigate("/")}
                                    className="w-full"
                                >
                                    Cancelar
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
