import { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
    user: User | null;
    session: Session | null;
    loading: boolean;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        // Set up auth state listener FIRST
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log("Auth state change:", event, session);
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false);

            // Handle password recovery
            if (event === "PASSWORD_RECOVERY") {
                // The user is being redirected to reset their password
                console.log("Password recovery event detected");
            }

            // Create default pipeline columns for new users
            if (event === "SIGNED_IN" && session?.user) {
                setTimeout(async () => {
                    try {
                        const { data: existingColumns } = await supabase
                            .from("pipeline_columns")
                            .select("id")
                            .eq("user_id", session.user.id)
                            .limit(1);

                        if (!existingColumns?.length) {
                            await supabase.rpc(
                                "create_default_pipeline_columns",
                                {
                                    user_uuid: session.user.id,
                                }
                            );
                        }
                    } catch (error) {
                        console.error(
                            "Error creating default pipeline columns:",
                            error
                        );
                    }
                }, 100);
            }
        });

        // THEN check for existing session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signOut = async () => {
        try {
            await supabase.auth.signOut();
            toast({
                title: "Logout realizado com sucesso",
                description: "Você foi desconectado do sistema.",
            });
        } catch (error) {
            console.error("Error signing out:", error);
            toast({
                title: "Erro ao fazer logout",
                description:
                    "Ocorreu um erro ao tentar desconectar. Tente novamente.",
                variant: "destructive",
            });
        }
    };

    const value: AuthContextType = {
        user,
        session,
        loading,
        signOut,
    };

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
};
