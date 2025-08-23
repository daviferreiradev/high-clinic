import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "@/components/auth/AuthProvider";
import { AuthForm } from "@/components/auth/AuthForm";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { DebugEnvironment } from "@/components/debug/DebugEnvironment";
import { Loader2 } from "lucide-react";
import NotFound from "./pages/NotFound";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import WhatsAppSettings from "./pages/WhatsAppSettings";
import AdminPage from "./pages/AdminPage";

const queryClient = new QueryClient();

const AppContent = () => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-background flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
                    <p className="text-muted-foreground">Carregando...</p>
                </div>
            </div>
        );
    }

    return (
        <Routes>
            <Route path="/debug-env" element={<DebugEnvironment />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/reset-password" element={<ResetPasswordForm />} />
            {user ? (
                <>
                    <Route path="/" element={<DashboardLayout />} />
                    <Route
                        path="/whatsapp-settings"
                        element={<WhatsAppSettings />}
                    />
                </>
            ) : (
                <Route path="/" element={<AuthForm />} />
            )}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
};

const App = () => (
    <QueryClientProvider client={queryClient}>
        <TooltipProvider>
            <AuthProvider>
                <BrowserRouter>
                    <AppContent />
                    <Toaster />
                    <Sonner />
                </BrowserRouter>
            </AuthProvider>
        </TooltipProvider>
    </QueryClientProvider>
);

export default App;
