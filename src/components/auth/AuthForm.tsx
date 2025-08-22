import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export const AuthForm = () => {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [resetLoading, setResetLoading] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);
    const { toast } = useToast();

    // Dados dos slides do carrossel
    const slides = [
        {
            title: "Gestão Inteligente de Clínicas",
            subtitle: "CRM Completo para Profissionais da Saúde",
            description:
                "Organize pacientes, agendamentos e finanças em uma plataforma única e intuitiva.",
        },
        {
            title: "Automação com IA",
            subtitle: "Agentes Inteligentes para Atendimento",
            description:
                "Chatbots avançados que respondem dúvidas, agendam consultas e qualificam leads automaticamente.",
        },
        {
            title: "WhatsApp Business Integrado",
            subtitle: "Comunicação Direta com Pacientes",
            description:
                "Envie lembretes, confirmações e orientações direto pelo WhatsApp de forma automatizada.",
        },
    ];

    // Auto-avançar slides a cada 5 segundos
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [slides.length]);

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
        <div className="min-h-screen flex">
            {/* Left Side - Dark Gradient Background */}
            <div
                className="hidden lg:flex lg:w-1/2 items-center justify-center p-12 relative"
                style={{
                    background: `radial-gradient(circle at top right, #42361E 0%, #09070A 70%)`,
                }}
            >
                <div className="text-center space-y-8 flex flex-col items-center">
                    {/* Logo */}
                    <div className="w-16 h-16 bg-[#252A32] rounded-2xl flex items-center justify-center shadow-lg">
                        <img
                            src="/high-clinic-white.svg"
                            width={32}
                            height={32}
                            alt=""
                        />
                    </div>

                    {/* Carrossel de Conteúdo */}
                    <div className="space-y-4 text-center max-w-lg transition-all duration-500">
                        <h1 className="text-3xl font-semibold text-white text-center">
                            {slides[currentSlide].title}
                            <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#AD875C] to-[#D4A574]">
                                {slides[currentSlide].subtitle
                                    .split(" ")
                                    .slice(-2)
                                    .join(" ")}
                            </span>
                        </h1>
                        <p className="text-gray-400 text-lg text-center mx-auto">
                            {slides[currentSlide].description}
                        </p>
                    </div>

                    {/* Dots indicator - Clicáveis */}
                    <div className="flex space-x-2 justify-center">
                        {slides.map((_, index) => (
                            <button
                                key={index}
                                onClick={() => setCurrentSlide(index)}
                                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                                    index === currentSlide
                                        ? "bg-[#AD875C] w-8"
                                        : "bg-gray-500 hover:bg-gray-400"
                                }`}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="w-full lg:w-1/2 bg-white flex items-center justify-center p-8">
                <div className="w-full max-w-md space-y-8 text-center">
                    {/* Welcome Message */}
                    <div className="space-y-2 text-center">
                        <h2 className="text-3xl font-semibold text-gray-900 text-center">
                            {showForgotPassword
                                ? "Recuperar Senha"
                                : "Bem-vindo de volta ao HighClinic!"}
                        </h2>
                        <p className="text-gray-600 text-center">
                            {showForgotPassword
                                ? "Digite seu email para receber as instruções de recuperação"
                                : "Por favor, insira seus dados para entrar na sua conta"}
                        </p>
                    </div>

                    {/* Form */}
                    {showForgotPassword ? (
                        <form
                            onSubmit={handleForgotPassword}
                            className="space-y-6"
                        >
                            <div>
                                <label
                                    htmlFor="reset-email"
                                    className="block text-sm font-medium text-gray-700 mb-2 text-left"
                                >
                                    Email
                                </label>
                                <Input
                                    id="reset-email"
                                    type="email"
                                    placeholder="seuemail@mail.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                    required
                                />
                            </div>

                            <div className="space-y-4">
                                <Button
                                    type="submit"
                                    disabled={resetLoading}
                                    className="w-full bg-[#AD875C] hover:bg-[#AD875C]/90 text-white py-3 px-4 rounded-lg font-medium transition-all duration-200 transform hover:scale-[1.02]"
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

                                <button
                                    type="button"
                                    onClick={() => setShowForgotPassword(false)}
                                    className="w-full text-gray-600 py-2 hover:text-gray-800 transition-colors duration-200"
                                >
                                    Voltar ao login
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleSignIn} className="space-y-6">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-sm font-medium text-gray-700 mb-2 text-left"
                                >
                                    Email
                                </label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="seuemail@mail.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                    required
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="block text-sm font-medium text-gray-700 mb-2 text-left"
                                >
                                    Senha
                                </label>
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="Mínimo de 6 caracteres"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                    required
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={() => setShowForgotPassword(true)}
                                    className="text-sm text-[#AD875C] hover:text-[#7F6140] hover:underline transition-colors duration-200"
                                >
                                    Esqueceu a senha?
                                </button>
                            </div>

                            <Button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#AD875C] hover:bg-[#AD875C]/90 text-white py-3 px-4 rounded-lg font-medium transition-all duration-200 transform hover:scale-[1.02]"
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

                    {/* Footer */}
                    <div className="text-left">
                        <p className="text-sm text-gray-500">
                            © 2025 HighClinic
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
