import { useState, useEffect } from "react";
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
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [validToken, setValidToken] = useState(false);
    const { toast } = useToast();
    const navigate = useNavigate();

    // Verificar se existe um token de recuperação na URL
    useEffect(() => {
        const checkRecoverySession = async () => {
            try {
                // O Supabase já deve ter processado o token de recuperação
                // Vamos verificar se há uma sessão ativa
                const {
                    data: { session },
                    error,
                } = await supabase.auth.getSession();

                if (error) {
                    console.error("Error getting session:", error);
                    toast({
                        title: "Erro de sessão",
                        description:
                            "Não foi possível verificar a sessão de recuperação.",
                        variant: "destructive",
                    });
                    navigate("/");
                    return;
                }

                if (!session) {
                    toast({
                        title: "Sessão inválida",
                        description:
                            "Este link de recuperação é inválido ou expirou.",
                        variant: "destructive",
                    });
                    navigate("/");
                    return;
                }

                setValidToken(true);
            } catch (error) {
                console.error("Error checking recovery session:", error);
                toast({
                    title: "Erro inesperado",
                    description:
                        "Ocorreu um erro ao verificar o link de recuperação.",
                    variant: "destructive",
                });
                navigate("/");
            }
        };

        checkRecoverySession();
    }, [navigate, toast]);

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
            const { error } = await supabase.auth.updateUser({
                password: password,
            });

            if (error) {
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
                            src="/high-clinic-logo.svg"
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
                            Digite sua nova senha para acessar o sistema
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {validToken ? (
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
                                                showPassword
                                                    ? "text"
                                                    : "password"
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
                                                setConfirmPassword(
                                                    e.target.value
                                                )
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
                                        disabled={loading}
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
                        ) : (
                            <div className="flex items-center justify-center py-12">
                                <div className="text-center">
                                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
                                    <p className="text-muted-foreground">
                                        Verificando link de recuperação...
                                    </p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
