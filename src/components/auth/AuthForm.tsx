import { useState } from "react";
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
import { MessageSquare, Users, TrendingUp, Loader2 } from "lucide-react";

export const AuthForm = () => {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [resetLoading, setResetLoading] = useState(false);
    const { toast } = useToast();

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                if (error.message.includes("Invalid login credentials")) {
                    toast({
                        title: "Credenciais inválidas",
                        description:
                            "Email ou senha incorretos. Verifique seus dados e tente novamente.",
                        variant: "destructive",
                    });
                } else {
                    toast({
                        title: "Erro ao fazer login",
                        description: error.message,
                        variant: "destructive",
                    });
                }
            } else {
                toast({
                    title: "Login realizado com sucesso!",
                    description: "Bem-vindo ao HighClinic.",
                });
            }
        } catch (error) {
            console.error("Error signing in:", error);
            toast({
                title: "Erro inesperado",
                description: "Ocorreu um erro inesperado. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            toast({
                title: "Email obrigatório",
                description:
                    "Por favor, digite seu email para recuperar a senha.",
                variant: "destructive",
            });
            return;
        }

        setResetLoading(true);

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/reset-password`,
            });

            if (error) {
                toast({
                    title: "Erro ao enviar email",
                    description: error.message,
                    variant: "destructive",
                });
            } else {
                toast({
                    title: "Email enviado!",
                    description:
                        "Verifique sua caixa de entrada e siga as instruções para redefinir sua senha.",
                });
                setShowForgotPassword(false);
            }
        } catch (error) {
            console.error("Error sending reset email:", error);
            toast({
                title: "Erro inesperado",
                description: "Ocorreu um erro inesperado. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setResetLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
            <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                {/* Hero Section */}
                <div className="space-y-6 text-center lg:text-left">
                    <div className="space-y-4">
                        <h1 className="text-4xl lg:text-5xl font-bold">
                            <span className="gradient-text">HighClinic</span>
                        </h1>
                        <p className="text-xl text-muted-foreground">
                            A plataforma completa para clínicas e consultórios
                            de profissionais da área da saúde.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
                        <div className="flex flex-col items-center space-y-2 p-4 bg-card rounded-lg shadow-card text-center">
                            <MessageSquare className="w-8 h-8 text-primary" />
                            <span className="font-medium">WhatsApp</span>
                            <span className="text-sm text-muted-foreground">
                                Integração completa
                            </span>
                        </div>
                        <div className="flex flex-col items-center space-y-2 p-4 bg-card rounded-lg shadow-card text-center">
                            <Users className="w-8 h-8 text-primary" />
                            <span className="font-medium">Leads</span>
                            <span className="text-sm text-muted-foreground">
                                Gestão inteligente
                            </span>
                        </div>
                        <div className="flex flex-col items-center space-y-2 p-4 bg-card rounded-lg shadow-card text-center">
                            <TrendingUp className="w-8 h-8 text-primary" />
                            <span className="font-medium">Vendas</span>
                            <span className="text-sm text-muted-foreground">
                                Aumento de faturamento
                            </span>
                        </div>
                    </div>
                </div>

                {/* Auth Form */}
                <Card className="w-full max-w-md mx-auto shadow-elevated">
                    <CardHeader className="space-y-1">
                        <CardTitle className="text-2xl text-center">
                            {showForgotPassword
                                ? "Recuperar Senha"
                                : "Acesse sua conta"}
                        </CardTitle>
                        <CardDescription className="text-center">
                            {showForgotPassword
                                ? "Digite seu email para receber as instruções de recuperação"
                                : "Faça login para acessar o sistema"}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {showForgotPassword ? (
                            <form
                                onSubmit={handleForgotPassword}
                                className="space-y-4"
                            >
                                <div className="space-y-2">
                                    <Label htmlFor="reset-email">Email</Label>
                                    <Input
                                        id="reset-email"
                                        type="email"
                                        placeholder="seu@email.com"
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        required
                                    />
                                </div>
                                <div className="flex flex-col space-y-2">
                                    <Button
                                        type="submit"
                                        className="w-full"
                                        disabled={resetLoading}
                                    >
                                        {resetLoading ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Enviando...
                                            </>
                                        ) : (
                                            "Enviar email de recuperação"
                                        )}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() =>
                                            setShowForgotPassword(false)
                                        }
                                        className="w-full"
                                    >
                                        Voltar ao login
                                    </Button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleSignIn} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="seu@email.com"
                                        value={email}
                                        onChange={(e) =>
                                            setEmail(e.target.value)
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="password">Senha</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="Sua senha"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowForgotPassword(true)
                                        }
                                        className="text-sm text-primary hover:text-primary/80 hover:underline self-start"
                                    >
                                        Esqueci a senha
                                    </button>
                                </div>
                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Entrando...
                                        </>
                                    ) : (
                                        "Entrar"
                                    )}
                                </Button>
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
